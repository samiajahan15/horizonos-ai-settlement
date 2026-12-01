create table public.profiles (
 id uuid primary key default gen_random_uuid(), owner_id uuid references auth.users(id) on delete cascade,
 country text not null check (country in ('CA','GB','DE','Other')), preferences jsonb not null default '{}',
 is_demo boolean not null default false, check (is_demo or owner_id is not null)
);
create table public.settlement_tasks (
 id uuid primary key default gen_random_uuid(), profile_id uuid not null references public.profiles on delete cascade,
 title text not null, jurisdiction text not null, stage smallint not null check (stage between 0 and 2),
 status text not null check (status in ('locked','available','in_progress','completed','needs_review','archived')),
 effort_days integer not null check (effort_days > 0), deadline date, is_demo boolean not null default false
);
create table public.task_dependencies (
 task_id uuid references public.settlement_tasks on delete cascade, prerequisite_id uuid references public.settlement_tasks on delete cascade,
 is_demo boolean not null default false, primary key (task_id,prerequisite_id), check (task_id<>prerequisite_id)
);
create index on public.task_dependencies (prerequisite_id);
create function public.reject_dependency_cycle() returns trigger language plpgsql set search_path=public,pg_temp as $$
declare graph_id uuid; dependency_graph uuid; loop_ids uuid[];
begin
 select profile_id into graph_id from settlement_tasks where id=new.task_id;
 select profile_id into dependency_graph from settlement_tasks where id=new.prerequisite_id;
 if graph_id is distinct from dependency_graph then raise exception 'Cross-profile dependency'; end if;
 perform pg_advisory_xact_lock(hashtextextended(graph_id::text,0));
 with recursive walk(id,path) as (
  select new.prerequisite_id,array[new.prerequisite_id]
  union all select d.prerequisite_id,w.path||d.prerequisite_id from walk w join task_dependencies d on d.task_id=w.id
   where not d.prerequisite_id=any(w.path) and (tg_op<>'UPDATE' or (d.task_id,d.prerequisite_id)<>(old.task_id,old.prerequisite_id))
 ) select array[new.task_id]||path into loop_ids from walk where id=new.task_id limit 1;
 if loop_ids is not null then raise exception 'Dependency cycle: %',array_to_string(loop_ids,' -> '); end if;
 return new;
end $$;
create trigger task_dependency_cycle before insert or update on public.task_dependencies for each row execute function public.reject_dependency_cycle();
create table public.roadmap_versions (id uuid primary key default gen_random_uuid(),profile_id uuid not null references public.profiles on delete cascade, snapshot jsonb not null, scenario_assumptions jsonb not null default '{}', created_at timestamptz not null default now(),is_demo boolean not null default false);
create table public.knowledge_sources (
 id text primary key, title text not null, jurisdiction text not null, topic text not null, summary text not null, url text not null,
 verification_status text not null check (verification_status in ('reference','verified','stale')), last_verified date,limitations text not null,is_demo boolean not null default false,
 search_document tsvector generated always as (to_tsvector('simple',title||' '||topic||' '||summary)) stored
);
create index on public.knowledge_sources using gin (search_document);
create index on public.knowledge_sources (jurisdiction,topic);
create table public.agent_runs (id uuid primary key default gen_random_uuid(),profile_id uuid not null references public.profiles on delete cascade,record jsonb not null,created_at timestamptz not null default now(),is_demo boolean not null default false);
create table public.providers (id uuid primary key default gen_random_uuid(),user_id uuid references auth.users on delete set null,title text not null,role text not null check (role in ('attorney','nonprofit','recruiter')),is_demo boolean not null default false);
create table public.referrals (id uuid primary key default gen_random_uuid(),profile_id uuid not null references public.profiles on delete cascade,provider_id uuid not null references public.providers,status text not null check (status in ('draft','consent_required','submitted','accepted','scheduled','in_progress','completed','follow_up')),purpose text not null,summary jsonb not null default '{}',is_demo boolean not null default false);
create table public.consents (id uuid primary key default gen_random_uuid(),referral_id uuid not null references public.referrals on delete cascade,fields text[] not null,expires_at timestamptz not null,withdrawn_at timestamptz,is_demo boolean not null default false);
create table public.review_items (id uuid primary key default gen_random_uuid(),profile_id uuid not null references public.profiles on delete cascade,agent_run_id uuid references public.agent_runs on delete set null,status text not null check (status in ('pending','approved','revise','rejected')),decision jsonb not null default '{}',is_demo boolean not null default false);
create table public.audit_events (id uuid primary key default gen_random_uuid(),profile_id uuid references public.profiles on delete cascade,action text not null,details jsonb not null default '{}',created_at timestamptz not null default now(),is_demo boolean not null default false);
create table public.eval_results (id uuid primary key default gen_random_uuid(),name text not null,status text not null check (status in ('passed','failed','not_executed')),result jsonb not null,created_at timestamptz not null default now(),is_demo boolean not null default false);
create index on public.profiles (owner_id);
create index on public.referrals (provider_id,status);
create index on public.consents (referral_id,expires_at) where withdrawn_at is null;
create index on public.audit_events (profile_id,created_at);
do $$ declare relation text; begin
 foreach relation in array array['profiles','settlement_tasks','task_dependencies','roadmap_versions','knowledge_sources','agent_runs','providers','referrals','consents','review_items','audit_events','eval_results'] loop
 execute format('alter table public.%I enable row level security',relation);
 execute format('revoke insert,update,delete,truncate on public.%I from anon, authenticated',relation);
 execute format('create policy read_demo on public.%I for select to anon,authenticated using (is_demo)',relation);
 end loop;
 foreach relation in array array['settlement_tasks','roadmap_versions','agent_runs','referrals','review_items','audit_events'] loop
 execute format('create policy read_owner on public.%I for select to authenticated using (exists (select 1 from public.profiles p where p.id=profile_id and p.owner_id=auth.uid()))',relation);
 execute format('create index on public.%I (profile_id)',relation);
 end loop;
end $$;
create policy read_own_profile on public.profiles for select to authenticated using (owner_id=auth.uid());
create policy read_own_dependencies on public.task_dependencies for select to authenticated using (exists(select 1 from public.settlement_tasks t join public.profiles p on p.id=t.profile_id where t.id=task_id and p.owner_id=auth.uid()));
create policy read_own_consents on public.consents for select to authenticated using (exists(select 1 from public.referrals r join public.profiles p on p.id=r.profile_id where r.id=referral_id and p.owner_id=auth.uid()));
-- Professionals receive a field-projected summary through an authorized Edge function.
-- Direct table reads expose demo rows and owners' own rows only.
create table public.ai_rate_limits (user_id uuid references auth.users on delete cascade, bucket timestamptz not null, hits integer not null, primary key(user_id,bucket));
alter table public.ai_rate_limits enable row level security;
revoke all on public.ai_rate_limits from anon,authenticated;
create function public.consume_ai_rate_limit(account uuid) returns boolean language sql set search_path=public,pg_temp as $$
 insert into public.ai_rate_limits(user_id,bucket,hits) values (account,date_trunc('minute',now()),1)
 on conflict (user_id,bucket) do update set hits=ai_rate_limits.hits+1
 returning hits<=20;
$$;
revoke all on function public.consume_ai_rate_limit(uuid) from public,anon,authenticated;
grant execute on function public.consume_ai_rate_limit(uuid) to service_role;

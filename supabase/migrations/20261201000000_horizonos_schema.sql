-- HorizonOS AI schema. Status: NOT VERIFIED (not applied to a live project from this build).
-- Owners see own rows; professionals only consented cases; recruiters only opted-in summaries;
-- anon reads is_demo rows; writes go through Edge Functions (service role).

create extension if not exists pgcrypto;

-- ── Profiles (no name, no email) ───────────────────────────────────────────
create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete cascade,
  country text not null check (country in ('canada','uk','germany')),
  city text,
  stage text not null check (stage in ('before','after','long_term')),
  education text, occupation text,
  regulated boolean not null default false,
  local_experience boolean not null default false,
  language_level text check (language_level in ('beginner','intermediate','advanced')),
  budget text check (budget in ('low','medium','high')),
  household text check (household in ('single','family')),
  skills text[] not null default '{}',
  goals text[] not null default '{}',
  recruiter_opt_in boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.profiles(owner_id);

-- ── Plan ──────────────────────────────────────────────────────────────────
create table public.settlement_tasks (
  id text not null,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  title text not null, description text, why text,
  category text not null check (category in ('case','jobs','credentials','esl','housing','benefits','translation','interview','community')),
  jurisdiction text not null,
  stage text not null check (stage in ('before','after','long_term')),
  priority text not null check (priority in ('high','medium','low')),
  status text not null check (status in ('locked','available','in_progress','completed','needs_review','archived')),
  effort_days int not null check (effort_days >= 0),
  deadline date,
  source_ids text[] not null default '{}',
  stakeholder text,
  requires_review boolean not null default false,
  suggested boolean not null default false,
  is_demo boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (profile_id, id)
);
create index on public.settlement_tasks(profile_id, status);

create table public.task_dependencies (
  profile_id uuid not null,
  task_id text not null,
  prerequisite_id text not null,
  primary key (profile_id, task_id, prerequisite_id),
  foreign key (profile_id, task_id) references public.settlement_tasks(profile_id, id) on delete cascade,
  foreign key (profile_id, prerequisite_id) references public.settlement_tasks(profile_id, id) on delete cascade,
  check (task_id <> prerequisite_id)
);

-- Reject any dependency that would create a loop, and name it.
create or replace function public.reject_dependency_cycle() returns trigger language plpgsql as $$
declare loop_path text;
begin
  with recursive walk(node, path) as (
    select new.prerequisite_id, array[new.task_id, new.prerequisite_id]
    union all
    select d.prerequisite_id, w.path || d.prerequisite_id
    from public.task_dependencies d join walk w on d.task_id = w.node and d.profile_id = new.profile_id
    where not d.prerequisite_id = any(w.path[2:])
  )
  select array_to_string(path, ' → ') into loop_path from walk where node = new.task_id limit 1;
  if loop_path is not null then
    raise exception 'Plan has a loop: %', loop_path using errcode = 'check_violation';
  end if;
  return new;
end $$;
create trigger task_dependencies_no_cycles before insert or update on public.task_dependencies
  for each row execute function public.reject_dependency_cycle();

create table public.roadmap_versions (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  number int not null,
  reason text not null,
  snapshot jsonb not null,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  unique (profile_id, number)
);

-- ── Knowledge ─────────────────────────────────────────────────────────────
create table public.knowledge_sources (
  id text primary key check (id ~ '^kb-[a-z]{2}-\d{2}$'),
  title text not null,
  country text not null check (country in ('canada','uk','germany')),
  jurisdiction text not null,
  topic text not null,
  summary text not null,
  url text not null check (url in (
    'https://www.canada.ca/en/services/immigration-citizenship.html',
    'https://www.ontario.ca/',
    'https://www.jobbank.gc.ca/',
    'https://www.gov.uk/browse/visas-immigration',
    'https://www.make-it-in-germany.com/en')),
  verification text not null default 'reference_entry_point' check (verification in ('reference_entry_point','stale')),
  limitations text not null,
  search tsvector generated always as (to_tsvector('english', title || ' ' || summary || ' ' || topic)) stored,
  is_demo boolean not null default true
);
create index on public.knowledge_sources using gin(search);
create index on public.knowledge_sources(country, topic);

-- ── Agents, providers, referrals, consents, reviews ───────────────────────
create table public.agent_runs (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.profiles(id) on delete set null,
  agent text not null check (agent in ('settlement','career','documents','compliance')),
  intent text not null,
  masked_input text not null,
  source_ids text[] not null default '{}',
  schema_valid boolean not null,
  confidence text not null check (confidence in ('high','medium','low')),
  latency_ms int,
  compliance text not null check (compliance in ('pass','revise','human_review')),
  reviewer_decision text check (reviewer_decision in ('pending','approved','revised','rejected','not needed')),
  mode text not null check (mode in ('live','simulated')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.agent_runs(created_at desc);

create table public.providers (
  id text primary key,
  name text not null,
  kind text not null,
  country text not null check (country in ('canada','uk','germany')),
  city text,
  areas text[] not null,
  is_demo boolean not null default true
);

create table public.consents (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id text not null,
  purpose text not null,
  fields text[] not null check (array_length(fields, 1) > 0),
  granted_at timestamptz not null default now(),
  expires_at timestamptz not null,
  withdrawn_at timestamptz,
  is_demo boolean not null default false,
  check (expires_at > granted_at)
);
create index on public.consents(recipient_id) where withdrawn_at is null;

create table public.referrals (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  provider_id text not null references public.providers(id),
  consent_id uuid references public.consents(id),
  area text not null,
  purpose text not null,
  status text not null check (status in ('draft','consent_required','submitted','accepted','scheduled','in_progress','completed','follow_up')),
  appointment timestamptz,
  outcome text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  check (status in ('draft','consent_required') or consent_id is not null)
);
create index on public.referrals(provider_id, status);

create table public.review_items (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('legal','sharing','recruiter_intro','low_confidence')),
  queue text not null check (queue in ('attorney','admin')),
  title text not null,
  summary text not null,
  status text not null default 'pending' check (status in ('pending','approved','revised','rejected')),
  note text,
  decided_by uuid references auth.users(id),
  decided_at timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.audit_events (
  id bigserial primary key,
  actor text not null,
  action text not null,
  detail text not null,
  profile_id uuid references public.profiles(id) on delete set null,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.audit_events(created_at desc);

create table public.eval_results (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  expected text not null,
  observed text not null,
  status text not null check (status in ('passed','failed','not executed')),
  kind text not null check (kind in ('automated','illustrative')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

-- ── Roles (granted by admins only; never by the demo switcher) ────────────
create table public.staff_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('attorney','nonprofit','recruiter','admin','auditor')),
  provider_id text references public.providers(id)
);
create or replace function public.has_role(r text) returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.staff_roles where user_id = auth.uid() and role = r)
$$;

-- ── Row-level security ────────────────────────────────────────────────────
alter table public.profiles enable row level security;
alter table public.settlement_tasks enable row level security;
alter table public.task_dependencies enable row level security;
alter table public.roadmap_versions enable row level security;
alter table public.knowledge_sources enable row level security;
alter table public.agent_runs enable row level security;
alter table public.providers enable row level security;
alter table public.consents enable row level security;
alter table public.referrals enable row level security;
alter table public.review_items enable row level security;
alter table public.audit_events enable row level security;
alter table public.eval_results enable row level security;
alter table public.staff_roles enable row level security;

create policy own_profile on public.profiles for select using (owner_id = auth.uid() or is_demo);
create policy own_profile_update on public.profiles for update using (owner_id = auth.uid());
create policy recruiter_opted_in on public.profiles for select using (public.has_role('recruiter') and recruiter_opt_in);

create policy own_tasks on public.settlement_tasks for select using (
  is_demo or exists(select 1 from public.profiles p where p.id = profile_id and p.owner_id = auth.uid()));
create policy own_deps on public.task_dependencies for select using (
  exists(select 1 from public.profiles p where p.id = profile_id and (p.owner_id = auth.uid() or p.is_demo)));
create policy own_versions on public.roadmap_versions for select using (
  is_demo or exists(select 1 from public.profiles p where p.id = profile_id and p.owner_id = auth.uid()));

create policy kb_public on public.knowledge_sources for select using (true);
create policy kb_admin on public.knowledge_sources for update using (public.has_role('admin'));

create policy runs_admin on public.agent_runs for select using (public.has_role('admin') or is_demo);
create policy providers_public on public.providers for select using (is_demo or public.has_role('admin'));

create policy own_consents on public.consents for select using (
  is_demo or exists(select 1 from public.profiles p where p.id = profile_id and p.owner_id = auth.uid()));
create policy withdraw_consent on public.consents for update using (
  exists(select 1 from public.profiles p where p.id = profile_id and p.owner_id = auth.uid()));
create policy recipient_consents on public.consents for select using (
  withdrawn_at is null and expires_at > now() and exists(select 1 from public.staff_roles s where s.user_id = auth.uid() and s.provider_id = recipient_id));

create policy own_referrals on public.referrals for select using (
  is_demo or exists(select 1 from public.profiles p where p.id = profile_id and p.owner_id = auth.uid()));
create policy provider_consented_referrals on public.referrals for select using (
  exists(select 1 from public.staff_roles s join public.consents c on c.id = consent_id
         where s.user_id = auth.uid() and s.provider_id = provider_id
           and c.withdrawn_at is null and c.expires_at > now()));

create policy review_queue on public.review_items for select using (
  is_demo or (queue = 'attorney' and public.has_role('attorney')) or (queue = 'admin' and public.has_role('admin')));
create policy review_decide on public.review_items for update using (
  (queue = 'attorney' and public.has_role('attorney')) or (queue = 'admin' and public.has_role('admin')));

create policy audit_read on public.audit_events for select using (is_demo or public.has_role('admin') or public.has_role('auditor'));
create policy evals_read on public.eval_results for select using (is_demo or public.has_role('admin'));
create policy staff_self on public.staff_roles for select using (user_id = auth.uid());
-- No insert/delete policies for anon/authenticated on most tables: writes go through Edge Functions (service role).

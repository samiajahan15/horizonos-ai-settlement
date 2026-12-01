import { useState } from 'react';
import { Bot, ExternalLink, ShieldCheck, ShieldAlert, UserCheck, Info } from 'lucide-react';
import { KB_BY_ID } from '@/seed/knowledge';
import type { OrchestratorResult, AgentRun } from '@/lib/ai/orchestrator';
import { AGENT_NAMES } from '@/lib/ai/schema';
import { Badge, EmptyState } from './ui';
import { cn } from '@/lib/cn';
import { useStore } from '@/store';

export function SourceLink({ id }: { id: string }) {
  const s = KB_BY_ID.get(id);
  const stale = useStore((st) => st.staleSources.includes(id));
  if (!s) return null;
  return (
    <a href={s.url} target="_blank" rel="noopener noreferrer" className="group flex items-start gap-2 rounded-xl p-2 text-sm hover:bg-slate-50">
      <ExternalLink className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" aria-hidden />
      <span>
        <span className="font-medium text-navy-800 group-hover:underline">{s.title}</span>
        <span className="block text-xs text-slate-500">
          {stale ? 'Marked for re-check by admin — ' : ''}Reference entry point — verify at source
        </span>
      </span>
    </a>
  );
}

const CONF = { high: { label: 'High confidence', tone: 'emerald' }, medium: { label: 'Medium confidence', tone: 'blue' }, low: { label: 'Low confidence', tone: 'amber' } } as const;

export function ConfidenceBadge({ c }: { c: 'high' | 'medium' | 'low' }) {
  return <Badge tone={CONF[c].tone}>{CONF[c].label}</Badge>;
}

export function AIAnswer({ r }: { r: OrchestratorResult }) {
  const [why, setWhy] = useState(false);
  const a = r.answer;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="violet"><Bot className="h-3 w-3" aria-hidden /> AI-generated</Badge>
        {r.mode === 'practice' && <Badge tone="amber">Practice mode</Badge>}
        <ConfidenceBadge c={a.confidence} />
        {a.review_required && <Badge tone="rose"><UserCheck className="h-3 w-3" aria-hidden /> Sent for human review</Badge>}
        <span className="text-xs text-slate-500">via {r.agentsUsed.map((x) => AGENT_NAMES[x]).join(' + ')} → Trust & Compliance</span>
      </div>
      <p className="whitespace-pre-line leading-relaxed text-slate-800">{a.summary}</p>
      {a.actions.length > 0 && (
        <div>
          <div className="mb-1 text-sm font-semibold text-navy-800">What you can do</div>
          <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">{a.actions.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
      )}
      {r.sources.length > 0 && (
        <div>
          <div className="mb-1 text-sm font-semibold text-navy-800">Sources</div>
          <div className="grid gap-1 sm:grid-cols-2">{r.sources.map((s) => <SourceLink key={s.id} id={s.id} />)}</div>
        </div>
      )}
      <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
        <Info className="mr-1 inline h-3.5 w-3.5" aria-hidden />
        <strong>Limits:</strong> {a.limitations}
      </div>
      {r.compliance.issues.length > 0 && (
        <div className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
          <ShieldAlert className="mr-1 inline h-3.5 w-3.5" aria-hidden />
          <strong>Safety checks changed this answer:</strong> {r.compliance.issues.map((i) => i.message).join(' ')}
        </div>
      )}
      <button onClick={() => setWhy((w) => !w)} className="text-sm font-medium text-teal-700 hover:underline" aria-expanded={why}>
        {why ? 'Hide' : 'Why this?'}
      </button>
      {why && (
        <div className="rounded-xl bg-teal-50 p-3 text-sm text-teal-900">
          <div className="mb-1 font-semibold">Profile facts used (nothing else was shared):</div>
          <ul className="list-disc pl-5">{r.whyThis.map((w) => <li key={w}>{w}</li>)}</ul>
        </div>
      )}
    </div>
  );
}

const VERDICT = {
  pass: { label: 'Passed', tone: 'emerald', icon: ShieldCheck },
  revise: { label: 'Revised', tone: 'amber', icon: ShieldAlert },
  human_review: { label: 'Human review', tone: 'rose', icon: UserCheck },
} as const;

export function AgentTimeline({ runs, limit = 8, compact }: { runs: AgentRun[]; limit?: number; compact?: boolean }) {
  if (!runs.length) return <EmptyState title="No agent activity yet" text="Ask a question or generate a plan to see which agents worked on it." />;
  return (
    <ol className="relative space-y-3 border-l-2 border-slate-200 pl-6" data-story="agent-timeline">
      {runs.slice(0, limit).map((r) => {
        const v = VERDICT[r.compliance];
        return (
          <li key={r.id} className="relative">
            <span className={cn('absolute -left-[33px] top-1 flex h-4 w-4 items-center justify-center rounded-full ring-4 ring-paper', r.agent === 'compliance' ? 'bg-emerald-500' : 'bg-violet-500')} aria-hidden />
            <div className="card p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-navy-800">{r.agentName}</span>
                <Badge tone={r.mode === 'live' ? 'teal' : 'slate'}>{r.mode === 'live' ? 'Live' : 'Simulated'}</Badge>
                <Badge tone={v.tone}><v.icon className="h-3 w-3" aria-hidden /> {v.label}</Badge>
                <span className="ml-auto text-xs text-slate-500">{new Date(r.at).toLocaleString('en-CA', { dateStyle: 'medium', timeStyle: 'short' })}</span>
              </div>
              {!compact && (
                <dl className="mt-2 grid gap-x-4 gap-y-1 text-xs text-slate-600 sm:grid-cols-2">
                  <div><dt className="inline font-medium">Topic: </dt><dd className="inline">{r.intent.replace('_', ' ')}</dd></div>
                  <div><dt className="inline font-medium">Question (masked): </dt><dd className="inline">“{r.maskedInput}”</dd></div>
                  <div><dt className="inline font-medium">Sources: </dt><dd className="inline">{r.sourceIds.length ? r.sourceIds.map((id) => KB_BY_ID.get(id)?.title ?? id).join('; ') : 'none'}</dd></div>
                  <div><dt className="inline font-medium">Format check: </dt><dd className="inline">{r.schemaValid ? 'valid' : 'rejected'}</dd></div>
                  <div><dt className="inline font-medium">Confidence: </dt><dd className="inline">{r.confidence}</dd></div>
                  <div><dt className="inline font-medium">Time: </dt><dd className="inline">{r.latencyMs} ms</dd></div>
                  <div><dt className="inline font-medium">Reviewer: </dt><dd className="inline">{r.reviewerDecision}</dd></div>
                </dl>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

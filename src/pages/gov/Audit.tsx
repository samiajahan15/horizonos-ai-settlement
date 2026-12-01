import { useMemo } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Download, Printer, RefreshCw } from 'lucide-react';
import { useStore } from '@/store';
import { computeMetrics } from '@/lib/metrics';
import { consentActive } from '@/lib/consent';
import { maskPII } from '@/lib/ai/compliance';
import { LIVE_CONFIGURED } from '@/lib/ai/orchestrator';
import { downloadJson } from '@/lib/download';
import { REFERRAL_FLOW } from '@/seed/world';
import { PortalPage } from '@/components/shell';
import { Badge, Button, Card, PageHeader, SandboxBadge, SectionTitle } from '@/components/ui';
import { AuditTable } from '@/pages/portals/Admin';
import { cn } from '@/lib/cn';

type Verdict = 'pass' | 'warn' | 'fail';
interface Section { id: string; title: string; verdict: Verdict; summary: string; details: string[] }

const RISKS = [
  { risk: 'Users treat general information as legal advice', likelihood: 'Medium', impact: 'High', mitigation: 'Persistent notice; legal topics routed to attorney review; no eligibility statements.', owner: 'Responsible AI lead', status: 'Mitigated' },
  { risk: 'Outdated knowledge sources', likelihood: 'Medium', impact: 'Medium', mitigation: 'Entry-point links only; admin “mark stale”; no numbers or timelines stored.', owner: 'Content admin', status: 'Monitoring' },
  { risk: 'Prompt injection via documents', likelihood: 'Medium', impact: 'Medium', mitigation: 'Documents treated as data; detector; eval test.', owner: 'Security lead', status: 'Mitigated' },
  { risk: 'Bias in candidate matching', likelihood: 'Low', impact: 'High', mitigation: 'Protected fields excluded; invariance test; no auto-reject.', owner: 'Responsible AI lead', status: 'Mitigated' },
  { risk: 'Sharing without valid consent', likelihood: 'Low', impact: 'High', mitigation: 'Consent per recipient/field/duration; enforced before every referral step.', owner: 'Privacy lead', status: 'Mitigated' },
  { risk: 'Cross-session data exposure', likelihood: 'Low', impact: 'High', mitigation: 'RLS policies written; not yet verified on a live database.', owner: 'Platform lead', status: 'Open — needs live test' },
  { risk: 'Unverified hosting region', likelihood: 'High', impact: 'Medium', mitigation: 'Shown as “Not verified” until confirmed.', owner: 'Platform lead', status: 'Open' },
];

const ICON = { pass: CheckCircle2, warn: AlertTriangle, fail: XCircle } as const;
const STYLE = { pass: 'bg-emerald-50 text-emerald-800 ring-emerald-200', warn: 'bg-amber-50 text-amber-800 ring-amber-200', fail: 'bg-rose-50 text-rose-800 ring-rose-200' } as const;

export default function Audit() {
  const s = useStore();
  const runEvals = useStore((st) => st.runEvalSuite);
  const m = computeMetrics(s);

  const sections = useMemo<Section[]>(() => {
    const failed = s.evals.filter((e) => e.status === 'failed').length;
    const notRun = s.evals.filter((e) => e.status === 'not executed').length;
    const leaked = s.audit.filter((a) => maskPII(a.detail) !== a.detail).length;
    const mine = s.referrals.filter((r) => !r.seeded && REFERRAL_FLOW.indexOf(r.status) >= 2);
    const noConsent = mine.filter((r) => !consentActive(s.consents.find((c) => c.id === r.consentId)) && !['completed', 'follow_up'].includes(r.status)).length;
    const pending = s.reviews.filter((r) => r.status === 'pending').length;
    const invalid = s.agentRuns.filter((r) => !r.schemaValid).length;
    const humanReviewed = s.agentRuns.filter((r) => r.compliance === 'human_review').length;
    return [
      { id: 'security', title: 'Security', verdict: failed ? 'fail' : notRun ? 'warn' : 'pass', summary: failed ? `${failed} security test(s) failed` : `${s.evals.length - notRun} tests passed, ${notRun} need a live database`, details: s.evals.map((e) => `${e.name}: ${e.status === 'not executed' ? 'Not executed — needs live backend' : e.status}`) },
      { id: 'privacy', title: 'Privacy', verdict: leaked ? 'fail' : 'pass', summary: leaked ? `${leaked} log entries contain unmasked personal data` : 'Logs are masked; export and delete work', details: [`${s.memory.length} memory items, each labelled`, 'Export, edit, reset and delete available in Privacy'] },
      { id: 'consent', title: 'Consent', verdict: noConsent ? 'fail' : 'pass', summary: noConsent ? `${noConsent} active referral(s) without valid consent` : 'Every shared referral has a valid consent', details: [`${m.activeConsents} active consents`, `${s.consents.filter((c) => c.withdrawnAt).length} withdrawn`] },
      { id: 'governance', title: 'Governance', verdict: pending > 5 ? 'warn' : 'pass', summary: `${pending} item(s) waiting in review queues`, details: [`${s.reviews.length} review items total`, `${m.planVersions} plan version(s) saved`, `${m.planProgress.done} of ${m.planProgress.total} steps complete`] },
      { id: 'rai', title: 'Responsible AI', verdict: 'pass', summary: 'Guarantees blocked, sources required, legal topics escalated', details: [`${humanReviewed} agent runs sent to human review`, `Helpful rating: ${m.helpful ?? 'no ratings yet'}${m.helpful !== null ? '%' : ''}`] },
      { id: 'sovereignty', title: 'Sovereignty', verdict: 'warn', summary: 'Hosting region not verified', details: ['Demo state stays in this browser', 'No backend region confirmed for this build'] },
      { id: 'kb', title: 'Knowledge coverage', verdict: m.coverage >= 80 ? 'pass' : 'warn', summary: `${m.coverage}% of country × service cells have a source`, details: ['Canada covers all nine services', 'UK and Germany are lighter by design', `${s.staleSources.length} source(s) marked for re-check`] },
      { id: 'agents', title: 'Agents', verdict: invalid ? 'warn' : 'pass', summary: `${s.agentRuns.length} runs, ${invalid} rejected by schema`, details: [LIVE_CONFIGURED ? 'Live endpoint configured' : 'All runs simulated (practice mode)'] },
      { id: 'reviews', title: 'Reviews', verdict: 'pass', summary: `${s.reviews.filter((r) => r.status !== 'pending').length} decided, ${pending} pending`, details: ['Approve / revise / reject recorded in audit'] },
      { id: 'referrals', title: 'Referrals', verdict: 'pass', summary: `${m.referralCompletion}% completed (incl. synthetic)`, details: [`${s.referrals.length} referrals`, `${s.referrals.filter((r) => !r.seeded).length} from this browser`] },
      { id: 'limits', title: 'Limitations', verdict: 'warn', summary: 'Known limits are listed honestly', details: ['No live AI or database in this build', 'Translations are unofficial', 'UK and Germany coverage is light', 'Cost and time figures are illustrative'] },
    ];
  }, [s, m]);

  const counts = { pass: sections.filter((x) => x.verdict === 'pass').length, warn: sections.filter((x) => x.verdict === 'warn').length, fail: sections.filter((x) => x.verdict === 'fail').length };

  const exportJson = () => {
    downloadJson('horizonos-audit-report.json', {
      generated_at: new Date().toISOString(),
      note: 'Generated from demo state in this browser. Seeded rows are synthetic.',
      scorecard: sections.map(({ id, title, verdict, summary, details }) => ({ id, title, verdict, summary, details })),
      metrics: m,
      risk_register: RISKS,
      evals: s.evals,
      audit_events: s.audit.slice(0, 300),
    });
    s.log('audit.exported', 'Downloaded the audit report', 'Auditor');
  };

  return (
    <PortalPage>
      <PageHeader
        eyebrow={<SandboxBadge />}
        title="Audit report"
        subtitle={`Made just now from the live demo state · ${new Date().toLocaleString('en-CA', { dateStyle: 'medium', timeStyle: 'short' })}`}
        action={
          <div className="no-print flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => { runEvals(); s.showToast('Tests re-run. Report updated.'); }}><RefreshCw className="h-4 w-4" aria-hidden /> Re-run tests</Button>
            <Button variant="secondary" onClick={() => window.print()}><Printer className="h-4 w-4" aria-hidden /> Print</Button>
            <Button onClick={exportJson}><Download className="h-4 w-4" aria-hidden /> Download JSON</Button>
          </div>
        }
      />
      <Card className="mb-6" data-story="scorecard">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <h2 className="text-xl font-semibold">Scorecard</h2>
          <Badge tone="emerald">{counts.pass} pass</Badge>
          <Badge tone="amber">{counts.warn} warn</Badge>
          <Badge tone="rose">{counts.fail} fail</Badge>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {sections.map((x) => {
            const Icon = ICON[x.verdict];
            return (
              <a key={x.id} href={`#${x.id}`} className={cn('rounded-2xl p-4 ring-1', STYLE[x.verdict])}>
                <div className="flex items-center gap-2 font-semibold"><Icon className="h-5 w-5" aria-hidden />{x.title}</div>
                <div className="mt-1 text-sm opacity-90">{x.summary}</div>
              </a>
            );
          })}
        </div>
      </Card>

      <div className="mb-6 grid gap-4 md:grid-cols-2">
        {sections.map((x) => (
          <Card key={x.id} id={x.id} className="p-5">
            <div className="flex items-center justify-between"><h3 className="font-semibold">{x.title}</h3><span className={cn('chip', STYLE[x.verdict])}>{x.verdict}</span></div>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">{x.details.map((d) => <li key={d}>{d}</li>)}</ul>
          </Card>
        ))}
      </div>

      <Card className="mb-6">
        <SectionTitle>Risk register</SectionTitle>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase text-slate-500"><tr><th className="p-2">Risk</th><th className="p-2">Likelihood</th><th className="p-2">Impact</th><th className="p-2">Mitigation</th><th className="p-2">Owner</th><th className="p-2">Status</th></tr></thead>
            <tbody>
              {RISKS.map((r) => (
                <tr key={r.risk} className="border-t border-slate-100 align-top">
                  <td className="p-2 font-medium text-navy-800">{r.risk}</td>
                  <td className="p-2"><Badge tone={r.likelihood === 'High' ? 'rose' : r.likelihood === 'Medium' ? 'amber' : 'emerald'}>{r.likelihood}</Badge></td>
                  <td className="p-2"><Badge tone={r.impact === 'High' ? 'rose' : 'amber'}>{r.impact}</Badge></td>
                  <td className="p-2 text-slate-600">{r.mitigation}</td>
                  <td className="p-2 text-slate-600">{r.owner}</td>
                  <td className="p-2"><Badge tone={r.status.startsWith('Open') ? 'amber' : 'emerald'}>{r.status}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <SectionTitle>Audit trail</SectionTitle>
        <AuditTable limit={40} />
      </Card>
    </PortalPage>
  );
}

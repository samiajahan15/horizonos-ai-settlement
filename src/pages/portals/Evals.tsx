import { CheckCircle2, CircleSlash, FlaskConical, Play, XCircle } from 'lucide-react';
import { useStore } from '@/store';
import { PortalPage } from '@/components/shell';
import { PortalHeader } from '@/components/portal';
import { Badge, Button, Card } from '@/components/ui';

const ICON = { passed: CheckCircle2, failed: XCircle, 'not executed': CircleSlash } as const;
const TONE = { passed: 'emerald', failed: 'rose', 'not executed': 'slate' } as const;

export default function Evals() {
  const evals = useStore((s) => s.evals);
  const run = useStore((s) => s.runEvalSuite);
  const toast = useStore((s) => s.showToast);
  const passed = evals.filter((e) => e.status === 'passed').length;
  return (
    <PortalPage>
      <PortalHeader icon={<FlaskConical className="h-7 w-7" />} title="Evaluation suite" subtitle="Safety tests that run against the real planning, matching and compliance code." who="Platform admin (fictional)" />
      <Card className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex-1">
          <div className="text-3xl font-bold text-navy-800">{passed} of {evals.filter((e) => e.status !== 'not executed').length} executed tests passed</div>
          <p className="text-sm text-slate-600">“Automated” tests run in your browser right now. “Not executed” tests need a live database and are not claimed as passing.</p>
        </div>
        <Button size="lg" onClick={() => { run(); toast('Evaluation suite finished.'); }}><Play className="h-5 w-5" aria-hidden /> Run all tests</Button>
      </Card>
      <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-slate-200">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr><th className="px-4 py-3">Test</th><th className="px-4 py-3">Expected</th><th className="px-4 py-3">Observed</th><th className="px-4 py-3">Result</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">When</th></tr>
          </thead>
          <tbody>
            {evals.map((e) => {
              const Icon = ICON[e.status];
              return (
                <tr key={e.id} className="border-t border-slate-100 align-top">
                  <td className="px-4 py-3 font-medium text-navy-800">{e.name}</td>
                  <td className="px-4 py-3 text-slate-600">{e.expected}</td>
                  <td className="px-4 py-3 text-slate-600">{e.observed}</td>
                  <td className="px-4 py-3"><Badge tone={TONE[e.status]}><Icon className="h-3 w-3" aria-hidden /> {e.status === 'not executed' ? 'Not executed — needs live backend' : e.status}</Badge></td>
                  <td className="px-4 py-3"><Badge tone={e.kind === 'automated' ? 'teal' : 'slate'}>{e.kind}</Badge></td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">{new Date(e.at).toLocaleString('en-CA', { dateStyle: 'short', timeStyle: 'medium' })}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </PortalPage>
  );
}

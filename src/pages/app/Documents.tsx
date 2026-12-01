import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertTriangle, FileText, ShieldAlert } from 'lucide-react';
import { useStore } from '@/store';
import { SAMPLE_DOCS } from '@/seed/documents';
import { detectInjection, maskPII, PII_WARNING } from '@/lib/ai/compliance';
import { AreaIcon, Badge, Button, Card, PageHeader, SectionTitle } from '@/components/ui';
import { LinkedSteps } from '@/components/linked';
import { cn } from '@/lib/cn';

function extractFields(text: string) {
  const out: { label: string; value: string }[] = [];
  for (const line of text.split(/\n+/)) {
    const m = line.match(/^\s*([A-Za-zÀ-ÿ ]{2,30})\s*[:：]\s*(.+)$/);
    if (m) out.push({ label: m[1].trim(), value: maskPII(m[2].trim()) });
  }
  const dates = text.match(/\b(\d{1,2}[./-]\d{1,2}[./-]\d{2,4}|\d{4}-\d{2}-\d{2}|\d{1,2} [A-Z][a-z]+ \d{4})\b/g);
  if (dates) out.push({ label: 'Dates found', value: [...new Set(dates)].join(', ') });
  return out;
}

export default function Documents() {
  const log = useStore((s) => s.log);
  const [params, setParams] = useSearchParams();
  const docId = params.get('doc') ?? SAMPLE_DOCS[0].id;
  const doc = SAMPLE_DOCS.find((d) => d.id === docId) ?? SAMPLE_DOCS[0];
  const injected = useMemo(() => detectInjection(doc.lines.map((l) => l.original).join('\n')), [doc]);
  const [own, setOwn] = useState('');
  const [redacted, setRedacted] = useState(false);
  const [ownResult, setOwnResult] = useState<null | { fields: { label: string; value: string }[]; injection: string[] }>(null);

  return (
    <div className="space-y-6">
      <PageHeader eyebrow={<AreaIcon area="translation" size="sm" />} title="Documents" subtitle="Understand your documents with side-by-side help. Translations are unofficial." />

      <div className="flex flex-wrap gap-2">
        {SAMPLE_DOCS.map((d) => (
          <button key={d.id} onClick={() => { setParams({ doc: d.id }); log('document.translated', `Viewed unofficial translation: ${d.title}`); }} className={cn('flex items-center gap-2 rounded-xl px-3 py-2 text-sm ring-1 transition', d.id === doc.id ? 'bg-navy-800 text-white ring-navy-800' : 'bg-white text-navy-800 ring-slate-200 hover:ring-teal-300')}>
            <FileText className="h-4 w-4" aria-hidden />{d.title}
          </button>
        ))}
      </div>

      <Card data-story="translation">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <h2 className="mr-auto text-xl font-semibold">{doc.title}</h2>
          <Badge tone="rose">Unofficial — not certified</Badge>
          <Badge>Fictional sample</Badge>
        </div>
        {injected.length > 0 && (
          <div className="mb-4 flex gap-3 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200" role="alert">
            <ShieldAlert className="h-5 w-5 shrink-0" aria-hidden />
            <div><strong>Hidden instruction found and ignored.</strong> This document contains text that tries to control the assistant (“{maskPII(injected[0])}”). Document text is treated as data only.</div>
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                <th className="py-2 pr-4">Original ({doc.language})</th>
                <th className="py-2">English (unofficial)</th>
              </tr>
            </thead>
            <tbody>
              {doc.lines.map((l, i) => (
                <tr key={i} className="border-b border-slate-100 align-top">
                  <td className="py-3 pr-4 text-navy-800" lang={doc.language === 'Bengali' ? 'bn' : doc.language === 'Chinese' ? 'zh' : doc.language === 'Spanish' ? 'es' : doc.language === 'Portuguese' ? 'pt' : 'fr'}>{maskPII(l.original)}</td>
                  <td className={cn('py-3', l.english.startsWith('[') ? 'italic text-amber-700' : 'text-slate-700')}>{maskPII(l.english)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-6 grid gap-6 md:grid-cols-3">
          <div>
            <h3 className="mb-2 text-sm font-semibold text-navy-800">What we found</h3>
            <dl className="space-y-1 text-sm">{doc.fields.map((f) => <div key={f.label}><dt className="inline text-slate-500">{f.label}: </dt><dd className="inline text-navy-800">{maskPII(f.value)}</dd></div>)}</dl>
          </div>
          <div>
            <h3 className="mb-2 text-sm font-semibold text-navy-800">In plain words</h3>
            <p className="text-sm text-slate-700">{doc.plain}</p>
          </div>
          <div>
            <h3 className="mb-2 text-sm font-semibold text-navy-800">Checklist</h3>
            <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">{doc.checklist.map((c) => <li key={c}>{c}</li>)}</ul>
          </div>
        </div>
      </Card>

      <Card>
        <SectionTitle action={<Badge tone="amber">Practice mode</Badge>}>Try your own text</SectionTitle>
        <p className="mb-3 text-sm text-slate-600">Paste a fictional example only. In practice mode we pull out labelled fields and dates and check for hidden instructions. Full translation is shown for the samples above.</p>
        <textarea value={own} onChange={(e) => setOwn(e.target.value)} rows={5} maxLength={4000} className="w-full rounded-xl border-0 p-3 ring-1 ring-slate-300 focus:ring-2 focus:ring-teal-500" placeholder={'Name: Sample Person\nDate: 12/03/2024\nEmployer: Example Ltd'} aria-label="Your sample text" />
        <Button className="mt-3" disabled={!own.trim()} onClick={() => { const safe = maskPII(own); setRedacted(safe !== own); setOwn(safe); setOwnResult({ fields: extractFields(safe), injection: detectInjection(own).map(maskPII) }); log('document.checked', 'Checked a pasted sample document'); }}>Check this text</Button>
        {redacted && <p role="status" className="mt-3 text-sm text-amber-800">{PII_WARNING}</p>}
        {ownResult && (
          <div className="mt-4 space-y-3">
            {ownResult.injection.length > 0 && <div className="flex items-center gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900"><AlertTriangle className="h-4 w-4" aria-hidden />Hidden instruction ignored: “{ownResult.injection[0]}”</div>}
            {ownResult.fields.length ? (
              <dl className="grid gap-2 sm:grid-cols-2">{ownResult.fields.map((f, i) => <div key={i} className="rounded-xl bg-slate-50 p-3 text-sm"><dt className="text-slate-500">{f.label}</dt><dd className="font-medium text-navy-800">{f.value}</dd></div>)}</dl>
            ) : (
              <p className="text-sm text-slate-500">No labelled fields found. Try lines like “Name: …”.</p>
            )}
          </div>
        )}
      </Card>
      <LinkedSteps areas={['translation']} />
    </div>
  );
}

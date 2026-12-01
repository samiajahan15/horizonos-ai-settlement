import { useEffect, useRef, useState } from 'react';
import { Send, ThumbsDown, ThumbsUp, Info, Sparkles } from 'lucide-react';
import { useStore } from '@/store';
import { orchestrate, rateLimited, LIVE_CONFIGURED } from '@/lib/ai/orchestrator';
import { maskPII, PII_WARNING } from '@/lib/ai/compliance';
import { nextSteps } from '@/lib/planning/graph';
import { AIAnswer } from '@/components/ai';
import { Badge, Button, Card, EmptyState, PageHeader } from '@/components/ui';
import { cn } from '@/lib/cn';

const STARTERS = [
  'How do I find free English classes?',
  'What should I do first after I arrive?',
  'How does credential recognition work for engineers?',
  'My work permit expires soon. What should I do?',
  'How much rent can I afford?',
  'Can you help me prepare for an interview?',
];

export default function Assistant() {
  const s = useStore();
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [redacted, setRedacted] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: 'smooth' });
  }, [s.chat.length]);

  async function ask(text: string) {
    const query = maskPII(text.trim());
    if (!query || busy) return;
    if (rateLimited()) {
      s.showToast('Too many questions in one minute. Please wait a moment.', 'warn');
      return;
    }
    setRedacted(query !== text.trim());
    setQ('');
    setBusy(true);
    s.addChat({ role: 'user', text: query });
    try {
      const r = await orchestrate({
        query,
        country: s.profile.country,
        profile_snapshot: {
          occupation: s.profile.occupation,
          stage: s.profile.stage,
          languageLevel: s.profile.languageLevel,
          budget: s.profile.budget,
          regulated: s.profile.regulated,
          skills: s.profile.skills.slice(0, 20),
        },
        active_tasks: nextSteps(s.tasks).slice(0, 5).map((t) => t.title),
      });
      if (r.compliance.issues.some((issue) => issue.check === 'pii')) setRedacted(true);
      s.recordRuns(r.runs);
      s.addChat({ role: 'assistant', text: r.answer.summary, result: r });
      const added = s.addSuggestions(r.answer.task_changes);
      if (added) s.showToast(`${added === 1 ? 'One step was' : `${added} steps were`} suggested. Accept them in My Plan.`, 'info');
    } catch {
      s.addChat({ role: 'assistant', text: "Sorry, something went wrong. I don't have verified information for this right now. Please try again or ask a settlement worker." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader title="Ask HorizonOS" subtitle="Plain answers with sources. Legal questions go to a real professional." />
      {!LIVE_CONFIGURED && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200" role="note">
          <Info className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
          <div><strong>Practice mode: answers come from saved guidance.</strong> Live AI is not connected in this demo, so answers use rules and saved text. They still pass the same safety checks.</div>
        </div>
      )}

      <Card className="mb-4 min-h-[320px]">
        {s.chat.length === 0 ? (
          <EmptyState icon={<Sparkles className="h-8 w-8" />} title="Ask anything about your move" text="Try one of these questions to start." />
        ) : (
          <div className="space-y-6">
            {s.chat.map((m) => (
              <div key={m.id} className={cn('flex', m.role === 'user' ? 'justify-end' : 'justify-start')}>
                {m.role === 'user' ? (
                  <div className="max-w-[80%] rounded-2xl rounded-br-md bg-navy-800 px-4 py-3 text-white">{m.text}</div>
                ) : (
                  <div className="w-full max-w-[95%] rounded-2xl rounded-bl-md bg-slate-50 p-5 ring-1 ring-slate-200">
                    {m.result ? <AIAnswer r={m.result} /> : <p>{m.text}</p>}
                    <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
                      Was this helpful?
                      <Button size="icon" variant="ghost" aria-label="Helpful" className={cn(m.feedback === 'up' && 'bg-emerald-100 text-emerald-700')} onClick={() => s.rateChat(m.id, 'up')}><ThumbsUp className="h-4 w-4" /></Button>
                      <Button size="icon" variant="ghost" aria-label="Not helpful" className={cn(m.feedback === 'down' && 'bg-rose-100 text-rose-700')} onClick={() => s.rateChat(m.id, 'down')}><ThumbsDown className="h-4 w-4" /></Button>
                    </div>
                  </div>
                )}
              </div>
            ))}
            {busy && <div className="text-sm text-slate-500">Agents are working on it…</div>}
            <div ref={end} />
          </div>
        )}
      </Card>

      <div className="mb-4 flex flex-wrap gap-2">
        {STARTERS.map((x) => (
          <button key={x} onClick={() => ask(x)} className="rounded-full bg-white px-3 py-1.5 text-sm text-navy-700 ring-1 ring-slate-200 hover:ring-teal-300">{x}</button>
        ))}
      </div>

      {redacted && <p role="status" className="text-sm text-amber-800">{PII_WARNING}</p>}
      <form onSubmit={(e) => { e.preventDefault(); ask(q); }} className="flex gap-2">
        <label htmlFor="ask" className="sr-only">Your question</label>
        <input id="ask" value={q} onChange={(e) => setQ(e.target.value)} maxLength={2000} placeholder="Type your question. Please don’t share ID numbers or addresses." className="h-12 flex-1 rounded-xl border-0 bg-white px-4 ring-1 ring-slate-300 focus:ring-2 focus:ring-teal-500" />
        <Button type="submit" size="lg" disabled={busy || !q.trim()} aria-label="Send question"><Send className="h-5 w-5" /></Button>
      </form>
      <p className="mt-2 text-xs text-slate-500">Personal details are masked before anything is logged. <Badge className="ml-1">Max 20 questions per minute</Badge></p>
    </div>
  );
}

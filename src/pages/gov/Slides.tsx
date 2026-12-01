import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Puzzle, GitBranch, RefreshCw, Bot, ShieldCheck, Users, Rocket, Map, HandCoins, Swords, Sprout, Target, Clock, Handshake, Lightbulb, Globe2 } from 'lucide-react';
import { Button } from '@/components/ui';
import { cn } from '@/lib/cn';

interface Slide { title: string; body: string; icon: ReactNode; visual?: ReactNode }

const Chain = () => (
  <div className="flex items-center justify-center gap-2">
    {['Documents', 'Work number', 'Job search'].map((x, i) => (
      <div key={x} className="flex items-center gap-2">
        <span className={cn('rounded-xl px-3 py-2 text-sm font-semibold ring-2', i === 0 ? 'bg-emerald-50 text-emerald-800 ring-emerald-400' : i === 1 ? 'bg-blue-50 text-blue-800 ring-blue-400' : 'bg-slate-50 text-slate-600 ring-slate-300')}>{x}</span>
        {i < 2 && <ChevronRight className="h-5 w-5 text-slate-400" aria-hidden />}
      </div>
    ))}
  </div>
);

const I = (C: typeof Puzzle) => <C className="h-16 w-16 text-teal-300" aria-hidden />;

const PRESENTATION: Slide[] = [
  { title: 'HorizonOS AI', body: 'Beyond Borders. Beyond Arrival. One adaptive plan for every step of an immigrant’s journey.', icon: I(Globe2) },
  { title: 'Settling is fragmented', body: 'Nine services, many websites, no clear order. People lose time doing steps in the wrong sequence.', icon: I(Puzzle) },
  { title: 'A plan that knows the order', body: 'A dependency graph shows what is ready now and what each step unlocks.', icon: I(GitBranch), visual: <Chain /> },
  { title: 'Life changes. The plan adapts.', body: 'Budget, job, city or family changes produce a clear before-and-after, with a reason for every change.', icon: I(RefreshCw) },
  { title: 'AI that shows its work', body: 'Orchestrated agents answer with sources and limits. A compliance check runs last, every time.', icon: I(Bot) },
  { title: 'People stay in charge', body: 'Lawyers, nonprofits and recruiters see only what you consent to share.', icon: I(Users) },
  { title: 'Trust by design', body: 'No guarantees. Masked logs. Exportable memory. Tested against injection, bias and over-sharing.', icon: I(ShieldCheck) },
  { title: 'Try it in 60 seconds', body: 'Play the story: Nadia’s move to Toronto, from first plan to audit report.', icon: I(Rocket) },
];

const PITCH: Slide[] = [
  { title: 'HorizonOS AI', body: 'The operating system for immigrant success: one adaptive journey across nine settlement services.', icon: I(Globe2) },
  { title: 'Problem', body: 'Newcomers juggle documents, jobs, housing and language with no map. Services work in silos.', icon: I(Puzzle) },
  { title: 'Solution', body: 'A deterministic settlement plan, coordinated AI agents, user-owned memory and consented human help.', icon: I(Map) },
  { title: 'Product', body: 'Next step, plan map, impact preview, assistant, nine services, referrals and four professional portals.', icon: I(GitBranch), visual: <Chain /> },
  { title: 'Why now', body: 'AI can explain complex steps in plain language — if rules, sources and people keep it safe.', icon: I(Clock) },
  { title: 'Who we serve', body: 'Immigrants first. Then settlement agencies, legal clinics and employers who support them.', icon: I(Target) },
  { title: 'Business model', body: 'Free for immigrants. Paid workspaces for professionals and agencies. We never sell data.', icon: I(HandCoins) },
  { title: 'Why we are different', body: 'Not a chatbot or directory: a plan engine that adapts, cites sources and never guarantees outcomes.', icon: I(Swords) },
  { title: 'Trust is the product', body: 'Consent per field, audit trail, evaluation suite and honest limits shown in the product.', icon: I(ShieldCheck) },
  { title: 'Traction', body: 'Working prototype with synthetic data. No users or revenue yet — we are not claiming any.', icon: I(Sprout) },
  { title: 'The ask', body: 'Pilot partners: settlement agencies and legal clinics willing to test with real, consented journeys.', icon: I(Handshake) },
  { title: 'Vision', body: 'Every newcomer knows what to do next, why, and who can help — in any country.', icon: I(Lightbulb) },
];

export default function Slides({ deck }: { deck: 'presentation' | 'pitch' }) {
  const slides = deck === 'pitch' ? PITCH : PRESENTATION;
  const [i, setI] = useState(0);
  useEffect(() => {
    setI(0);
  }, [deck]);
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') setI((x) => Math.min(x + 1, slides.length - 1));
      if (e.key === 'ArrowLeft') setI((x) => Math.max(x - 1, 0));
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [slides.length]);
  const s = slides[i];
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{deck === 'pitch' ? 'Pitch deck' : 'Presentation'}</h1>
        <div className="flex gap-2 text-sm">
          <Link to="/presentation" className={cn('rounded-lg px-3 py-1.5', deck === 'presentation' ? 'bg-navy-800 text-white' : 'bg-white ring-1 ring-slate-200')}>Presentation (8)</Link>
          <Link to="/pitchdeck" className={cn('rounded-lg px-3 py-1.5', deck === 'pitch' ? 'bg-navy-800 text-white' : 'bg-white ring-1 ring-slate-200')}>Pitch deck (12)</Link>
        </div>
      </div>
      <section aria-roledescription="slide" aria-label={`Slide ${i + 1} of ${slides.length}: ${s.title}`} className="relative flex min-h-[440px] flex-col items-center justify-center overflow-hidden rounded-3xl bg-navy-900 p-8 sm:aspect-[16/9] sm:min-h-0 text-center text-white shadow-xl sm:p-16">
        <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-teal-500/10" aria-hidden />
        <div className="absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-emerald-400/10" aria-hidden />
        <div className="mb-6">{s.icon}</div>
        <h2 className="text-3xl font-bold text-white sm:text-5xl">{s.title}</h2>
        <p className="mt-4 max-w-2xl text-base text-navy-100 sm:text-xl">{s.body}</p>
        {s.visual && <div className="mt-8 rounded-2xl bg-white p-4">{s.visual}</div>}
        <div className="absolute bottom-4 right-6 text-xs text-navy-100">{i + 1} / {slides.length}</div>
      </section>
      <div className="mt-4 flex items-center justify-between">
        <Button variant="secondary" onClick={() => setI(Math.max(0, i - 1))} disabled={i === 0} aria-label="Previous slide"><ChevronLeft className="h-5 w-5" /> Back</Button>
        <div className="hidden gap-1.5 sm:flex">{slides.map((_, k) => <button key={k} onClick={() => setI(k)} aria-label={`Go to slide ${k + 1}`} className={cn('h-2.5 rounded-full transition-all', k === i ? 'w-6 bg-teal-600' : 'w-2.5 bg-slate-300')} />)}</div>
        <Button onClick={() => setI(Math.min(slides.length - 1, i + 1))} disabled={i === slides.length - 1} aria-label="Next slide">Next <ChevronRight className="h-5 w-5" /></Button>
      </div>
      <p className="mt-3 text-center text-xs text-slate-500">Use the arrow keys to move between slides.</p>
    </main>
  );
}

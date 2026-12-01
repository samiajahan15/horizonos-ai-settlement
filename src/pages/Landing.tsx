import { Link } from 'react-router-dom';
import { ArrowRight, GitBranch, PlayCircle, ShieldCheck, Sparkles, Users, RefreshCw, Lock } from 'lucide-react';
import { AREAS } from '@/lib/areas';
import { SERVICE_AREAS } from '@/lib/planning/types';
import { AreaIcon, Button, SandboxBadge } from '@/components/ui';
import { startStory } from '@/components/story';
import { useNavigate } from 'react-router-dom';

function HeroGraphic() {
  // A tiny dependency graph: done → ready → locked, with a "life changes" rewire.
  const nodes = [
    { x: 40, y: 60, c: '#10b981', l: 'Documents' },
    { x: 40, y: 150, c: '#10b981', l: 'Budget' },
    { x: 190, y: 40, c: '#3b82f6', l: 'Work number' },
    { x: 190, y: 120, c: '#3b82f6', l: 'Health card' },
    { x: 190, y: 200, c: '#3b82f6', l: 'First home' },
    { x: 340, y: 80, c: '#94a3b8', l: 'Job search' },
    { x: 340, y: 170, c: '#f59e0b', l: 'Status review' },
  ];
  const edges = [[0, 2], [0, 3], [1, 4], [2, 5], [3, 5], [2, 6]];
  return (
    <svg viewBox="0 0 440 250" className="w-full" role="img" aria-label="A plan where finished steps unlock the next ones">
      {edges.map(([a, b], i) => (
        <path key={i} d={`M${nodes[a].x + 90} ${nodes[a].y + 16} C ${nodes[a].x + 120} ${nodes[a].y + 16}, ${nodes[b].x - 30} ${nodes[b].y + 16}, ${nodes[b].x} ${nodes[b].y + 16}`} stroke="#cbd5e1" strokeWidth="2" fill="none" />
      ))}
      {nodes.map((n) => (
        <g key={n.l}>
          <rect x={n.x} y={n.y} width="90" height="32" rx="10" fill="white" stroke={n.c} strokeWidth="2" />
          <circle cx={n.x + 12} cy={n.y + 16} r="4" fill={n.c} />
          <text x={n.x + 22} y={n.y + 20} fontSize="10" fill="#142542" fontFamily="Inter, system-ui">{n.l}</text>
        </g>
      ))}
    </svg>
  );
}

export default function Landing() {
  const nav = useNavigate();
  return (
    <main>
      <section className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-16 lg:grid-cols-2 lg:py-24">
        <div>
          <SandboxBadge />
          <h1 className="mt-4 text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl">
            Your move, <span className="text-teal-600">one clear plan.</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-slate-600">
            HorizonOS shows immigrants what to do next, why it matters, and what changes when life changes. Nine services. One adaptive journey. Real people when you need them.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button size="lg" onClick={() => { startStory(); nav('/app'); }}>
              <PlayCircle className="h-5 w-5" aria-hidden /> Play the story
            </Button>
            <Link to="/app"><Button size="lg" variant="secondary" className="w-full">Open the app <ArrowRight className="h-5 w-5" aria-hidden /></Button></Link>
          </div>
          <p className="mt-4 text-sm text-slate-500">No sign-up. Fictional data. Free for immigrants — we never sell data.</p>
        </div>
        <div className="card p-6">
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="font-semibold text-navy-800">Nadia’s plan · Toronto</span>
            <span className="flex gap-3 text-xs text-slate-500">
              <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-emerald-500" />Done</span>
              <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-blue-500" />Ready</span>
              <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-slate-400" />Locked</span>
            </span>
          </div>
          <HeroGraphic />
          <div className="mt-3 rounded-xl bg-teal-50 p-3 text-sm text-teal-900">
            <strong>Budget dropped?</strong> 5 steps change — free classes move up, paid training waits. Finished steps stay finished.
          </div>
        </div>
      </section>

      <section className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-6">
          <h2 className="text-center text-3xl font-bold">How it works</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              { icon: GitBranch, title: 'A plan that knows the order', text: 'Every step knows what must come first. You always see what is ready now.' },
              { icon: RefreshCw, title: 'Adapts when life changes', text: 'Budget, job, city or family changes? See every change and why, then decide.' },
              { icon: Users, title: 'Real help, with your consent', text: 'Lawyers, nonprofits and recruiters see only what you choose to share.' },
            ].map((f) => (
              <div key={f.title} className="card p-6">
                <f.icon className="h-8 w-8 text-teal-600" aria-hidden />
                <h3 className="mt-4 text-lg font-semibold">{f.title}</h3>
                <p className="mt-2 text-slate-600">{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-16">
        <h2 className="text-3xl font-bold">Nine services, one journey</h2>
        <p className="mt-2 text-slate-600">Each service has its own colour and icon, everywhere in the app.</p>
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3">
          {SERVICE_AREAS.map((a) => (
            <Link key={a} to={AREAS[a].route} className="card flex items-center gap-4 p-5 transition hover:ring-teal-300">
              <AreaIcon area={a} />
              <div>
                <div className="font-semibold text-navy-800">{AREAS[a].label}</div>
                <div className="text-sm text-slate-500">{AREAS[a].blurb}</div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="bg-navy-900 py-16 text-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-6 md:grid-cols-3">
          {[
            { icon: ShieldCheck, title: 'Never a guarantee', text: 'We never promise visas, jobs, recognition, benefits or housing.' },
            { icon: Sparkles, title: 'AI that shows its work', text: 'Every answer has sources, limits and “Why this?”. Legal questions go to a person.' },
            { icon: Lock, title: 'You own your memory', text: 'See, edit, export or delete everything. No name or email needed.' },
          ].map((f) => (
            <div key={f.title}>
              <f.icon className="h-7 w-7 text-teal-300" aria-hidden />
              <h3 className="mt-3 text-lg font-semibold text-white">{f.title}</h3>
              <p className="mt-1 text-navy-100">{f.text}</p>
            </div>
          ))}
        </div>
        <div className="mx-auto mt-10 flex max-w-7xl flex-wrap gap-3 px-6">
          <Link to="/security" className="rounded-xl bg-navy-700 px-4 py-2 text-sm font-medium hover:bg-navy-600">Security & trust</Link>
          <Link to="/architecture" className="rounded-xl bg-navy-700 px-4 py-2 text-sm font-medium hover:bg-navy-600">Architecture</Link>
          <Link to="/audit" className="rounded-xl bg-navy-700 px-4 py-2 text-sm font-medium hover:bg-navy-600">Audit report</Link>
          <Link to="/pitchdeck" className="rounded-xl bg-navy-700 px-4 py-2 text-sm font-medium hover:bg-navy-600">Pitch deck</Link>
        </div>
      </section>
    </main>
  );
}

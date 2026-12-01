import { useNavigate } from 'react-router-dom';
import { PlayCircle } from 'lucide-react';
import { STEPS, startStory } from '@/components/story';
import { Button, Card, SandboxBadge } from '@/components/ui';

export default function DemoUser() {
  const nav = useNavigate();
  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <SandboxBadge />
      <h1 className="mt-4 text-4xl font-bold sm:text-5xl">Story mode</h1>
      <p className="mt-3 text-lg text-slate-600">Follow Nadia, a civil engineer moving to Toronto, through up to 17 steps in about 60–90 seconds. Every step uses the real app with fictional data.</p>
      <Button size="lg" className="mt-8" onClick={() => { startStory(); nav('/app'); }}>
        <PlayCircle className="h-6 w-6" aria-hidden /> Play the story
      </Button>
      <p className="mt-2 text-sm text-slate-500">Pause, go back, skip ahead or close at any time. Starting the story resets the demo.</p>
      <Card className="mt-10">
        <ol className="space-y-3">
          {STEPS.map((s, i) => (
            <li key={i} className="flex gap-4">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal-50 text-sm font-semibold text-teal-800">{i + 1}</span>
              <span className="text-slate-700">{s.caption}</span>
            </li>
          ))}
        </ol>
      </Card>
    </main>
  );
}

import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Button } from '@/components/ui';

export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-xl flex-col items-center px-6 py-24 text-center">
      <Compass className="h-12 w-12 text-teal-600" aria-hidden />
      <h1 className="mt-4 text-3xl font-bold">This page took a different route</h1>
      <p className="mt-2 text-slate-600">We could not find that page. Your plan is safe.</p>
      <div className="mt-6 flex gap-3">
        <Link to="/app"><Button>Go to my plan</Button></Link>
        <Link to="/"><Button variant="secondary">Home</Button></Link>
      </div>
    </main>
  );
}

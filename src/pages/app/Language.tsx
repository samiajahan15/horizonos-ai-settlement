import { useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { useStore } from '@/store';
import { AreaIcon, Badge, Button, Card, PageHeader, SectionTitle, Tabs } from '@/components/ui';
import { LinkedSteps } from '@/components/linked';
import { SourceLink } from '@/components/ai';
import { cn } from '@/lib/cn';

type Level = 'beginner' | 'intermediate' | 'advanced';

const PLAN: Record<Level, { focus: string; week: string[] }> = {
  beginner: { focus: 'Everyday words and simple sentences', week: ['Mon: 15 min greetings and numbers', 'Tue: Read a bus or train timetable', 'Wed: Practise asking for help in a shop', 'Thu: 10 new words with pictures', 'Fri: Listen to a slow news clip', 'Weekend: Join a free conversation group'] },
  intermediate: { focus: 'Workplace English and phone calls', week: ['Mon: 10 words for your job', 'Tue: Write a short polite email', 'Wed: Practise a phone call to a landlord', 'Thu: Read one job posting and list key words', 'Fri: Record a 1-minute self-introduction', 'Weekend: Watch a talk in your field with captions'] },
  advanced: { focus: 'Professional tone and nuance', week: ['Mon: Rewrite a report summary in plain language', 'Tue: Practise disagreeing politely in a meeting', 'Wed: Learn 5 idioms used at work', 'Thu: Present a project in 3 minutes', 'Fri: Mock interview with the STAR method', 'Weekend: Read an industry article and summarise it'] },
};

const VOCAB: Record<string, { word: string; meaning: string }[]> = {
  engineer: [
    { word: 'site visit', meaning: 'going to see the work place in person' },
    { word: 'deadline', meaning: 'the latest time something must be finished' },
    { word: 'load-bearing', meaning: 'a part that holds up weight in a building' },
    { word: 'sign-off', meaning: 'official approval that work is done correctly' },
    { word: 'change order', meaning: 'a written agreement to change the planned work' },
  ],
  nurse: [
    { word: 'handover', meaning: 'passing patient information to the next shift' },
    { word: 'vital signs', meaning: 'heart rate, breathing, temperature and blood pressure' },
    { word: 'discharge', meaning: 'when a patient leaves the hospital' },
    { word: 'triage', meaning: 'deciding who needs care first' },
  ],
  default: [
    { word: 'appointment', meaning: 'a set time to meet someone' },
    { word: 'lease', meaning: 'a rental agreement' },
    { word: 'reference', meaning: 'a person who can say good things about your work' },
    { word: 'deadline', meaning: 'the latest time something must be finished' },
  ],
};

const QUIZ = [
  { q: 'Please send the report ___ Friday.', options: ['by', 'at', 'on top'], a: 'by' },
  { q: 'Could you ___ me with this form?', options: ['help', 'helping', 'helped'], a: 'help' },
  { q: 'I have worked here ___ three years.', options: ['for', 'since', 'during'], a: 'for' },
  { q: 'The landlord asked for a ___ before I move in.', options: ['deposit', 'deadline', 'handover'], a: 'deposit' },
];

export default function Language() {
  const s = useStore();
  const [level, setLevel] = useState<Level>(s.profile.languageLevel);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const vocab = /engineer/i.test(s.profile.occupation) ? VOCAB.engineer : /nurse/i.test(s.profile.occupation) ? VOCAB.nurse : VOCAB.default;
  const lang = s.profile.country === 'germany' ? 'German' : 'English';
  const score = QUIZ.filter((x, i) => answers[i] === x.a).length;
  return (
    <div className="space-y-6">
      <PageHeader eyebrow={<AreaIcon area="esl" size="sm" />} title={`${lang} learning`} subtitle="A small plan for your level. A little every day works best." />
      {lang === 'German' && <div className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-100">The practice exercises here are in English (useful for an English-taught degree). For German, start with the official guide: <SourceLink id="kb-de-03" /></div>}
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm font-medium text-navy-800">Your level:</span>
        <Tabs value={level} onChange={(v) => { setLevel(v); s.updateProfile({ languageLevel: v }); }} tabs={[{ id: 'beginner', label: 'Beginner' }, { id: 'intermediate', label: 'Intermediate' }, { id: 'advanced', label: 'Advanced' }]} />
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <SectionTitle action={<Badge tone="amber">{PLAN[level].focus}</Badge>}>This week</SectionTitle>
          <ul className="grid gap-2 sm:grid-cols-2">{PLAN[level].week.map((w) => <li key={w} className="rounded-xl bg-slate-50 p-3 text-sm">{w}</li>)}</ul>
        </Card>
        <Card>
          <SectionTitle>Words for your work</SectionTitle>
          <dl className="space-y-2">{vocab.map((v) => <div key={v.word}><dt className="font-semibold text-navy-800">{v.word}</dt><dd className="text-sm text-slate-600">{v.meaning}</dd></div>)}</dl>
        </Card>
      </div>
      <Card>
        <SectionTitle action={<span className="text-sm text-slate-500">{score} of {QUIZ.length} right</span>}>Quick exercise</SectionTitle>
        <ol className="space-y-4">
          {QUIZ.map((x, i) => (
            <li key={x.q}>
              <div className="mb-2 font-medium text-navy-800">{i + 1}. {x.q}</div>
              <div className="flex flex-wrap gap-2">
                {x.options.map((o) => {
                  const chosen = answers[i] === o;
                  return (
                    <Button key={o} size="sm" variant="secondary" className={cn(chosen && (o === x.a ? 'bg-emerald-50 ring-emerald-400' : 'bg-rose-50 ring-rose-300'))} onClick={() => setAnswers((a) => ({ ...a, [i]: o }))} aria-pressed={chosen}>
                      {chosen && (o === x.a ? <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden /> : <XCircle className="h-4 w-4 text-rose-600" aria-hidden />)}{o}
                    </Button>
                  );
                })}
              </div>
            </li>
          ))}
        </ol>
      </Card>
      <LinkedSteps areas={['esl']} />
    </div>
  );
}

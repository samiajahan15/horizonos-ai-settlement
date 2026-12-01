import { PortalPage } from '@/components/shell';
import { Badge, Card, PageHeader, SandboxBadge, SectionTitle } from '@/components/ui';
import { Diagram, type Box, type EdgeSpec } from '@/components/diagram';
import { Compass, MapPinned, Bot, ShieldCheck, Users, Database } from 'lucide-react';

const LAYERS: Box[] = [
  { id: 'ui', x: 20, y: 10, w: 820, h: 56, label: 'Experience layer', sub: ['React + Vite + Tailwind · Immigrant app · Attorney · Nonprofit · Recruiter · Admin · Auditor'], tone: 'navy' },
  { id: 'state', x: 20, y: 96, w: 260, h: 64, label: 'Demo state', sub: ['Zustand + localStorage', 'seeded from /src/seed'], tone: 'slate' },
  { id: 'plan', x: 300, y: 96, w: 260, h: 64, label: 'Planning engine', sub: ['/src/lib/planning · deterministic', 'graph, impact, versions'], tone: 'teal' },
  { id: 'country', x: 580, y: 96, w: 260, h: 64, label: 'Country Intelligence', sub: ['Canada (Ontario) detailed', 'UK, Germany lighter'], tone: 'teal' },
  { id: 'orch', x: 20, y: 190, w: 400, h: 64, label: 'Orchestrator (Edge Function)', sub: ['classify → retrieve → agents → validate → comply'], tone: 'violet' },
  { id: 'fallback', x: 440, y: 190, w: 400, h: 64, label: 'Practice mode', sub: ['rules + saved guidance when AI is down'], tone: 'amber' },
  { id: 'db', x: 20, y: 284, w: 400, h: 56, label: 'Postgres + RLS', sub: ['12 tables, cycle trigger, is_demo rows'], tone: 'emerald' },
  { id: 'kb', x: 440, y: 284, w: 400, h: 56, label: 'Knowledge base', sub: ['30 official entry points · full-text search'], tone: 'emerald' },
];
const LAYER_EDGES: EdgeSpec[] = [['ui', 'state'], ['ui', 'plan'], ['plan', 'country'], ['ui', 'orch'], ['orch', 'fallback', 'on failure', true], ['orch', 'db'], ['orch', 'kb', 'cites']];

const AGENTS: Box[] = [
  { id: 'q', x: 20, y: 120, w: 130, h: 56, label: 'Question', sub: ['+ minimal profile'], tone: 'navy' },
  { id: 'cls', x: 190, y: 120, w: 130, h: 56, label: 'Classify intent', sub: ['+ retrieve sources'], tone: 'slate' },
  { id: 's', x: 370, y: 20, w: 190, h: 64, label: 'Settlement Intelligence', sub: ['case · housing · benefits', 'escalates legal topics'], tone: 'teal' },
  { id: 'c', x: 370, y: 116, w: 190, h: 64, label: 'Career & Learning', sub: ['jobs · credentials · ESL', 'STAR interviews'], tone: 'teal' },
  { id: 'd', x: 370, y: 212, w: 190, h: 64, label: 'Document & Communication', sub: ['unofficial translation', 'injection defence'], tone: 'teal' },
  { id: 'z', x: 600, y: 120, w: 120, h: 56, label: 'Validate', sub: ['Zod schema'], tone: 'slate' },
  { id: 't', x: 750, y: 110, w: 150, h: 76, label: 'Trust & Compliance', sub: ['citations · guarantees', 'PII · consent · fairness'], tone: 'emerald' },
  { id: 'h', x: 750, y: 230, w: 150, h: 56, label: 'Human review', sub: ['attorney / admin'], tone: 'amber' },
];
const AGENT_EDGES: EdgeSpec[] = [['q', 'cls'], ['cls', 's'], ['cls', 'c'], ['cls', 'd'], ['s', 'z'], ['c', 'z'], ['d', 'z'], ['z', 't'], ['t', 'h', 'legal / low confidence', true]];

export default function Architecture() {
  return (
    <PortalPage>
      <PageHeader eyebrow={<SandboxBadge />} title="How HorizonOS works" subtitle="Rules plan the journey. AI explains and suggests. People decide what matters." />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[
          { icon: MapPinned, t: 'Deterministic plan', d: 'A dependency graph decides order. AI cannot skip its rules.' },
          { icon: Compass, t: 'Impact Engine', d: 'Life changes produce a reviewed plan diff, never a silent rewrite.' },
          { icon: Bot, t: 'Orchestrated agents', d: 'Three specialists, max depth 2, 20-second timeout, one retry.' },
          { icon: ShieldCheck, t: 'Compliance last', d: 'Every answer is checked before you see it.' },
          { icon: Users, t: 'Humans in the loop', d: 'Legal, sharing and intros need a person’s approval.' },
          { icon: Database, t: 'Works offline-first', d: 'If backend or AI fails, the demo still works in practice mode.' },
        ].map((x) => <Card key={x.t} className="p-5"><x.icon className="h-6 w-6 text-teal-600" aria-hidden /><div className="mt-2 font-semibold text-navy-800">{x.t}</div><p className="text-sm text-slate-600">{x.d}</p></Card>)}
      </div>
      <Card className="mb-6">
        <SectionTitle>Layers</SectionTitle>
        <Diagram title="System layers" width={860} height={350} boxes={LAYERS} edges={LAYER_EDGES} />
      </Card>
      <Card>
        <SectionTitle action={<Badge tone="amber">Agents run in practice mode in this build</Badge>}>Agent orchestration</SectionTitle>
        <Diagram title="Agent orchestration flow" width={920} height={300} boxes={AGENTS} edges={AGENT_EDGES} />
      </Card>
    </PortalPage>
  );
}

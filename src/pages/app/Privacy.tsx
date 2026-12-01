import { useState } from 'react';
import { Download, Pencil, RotateCcw, Trash2, ShieldCheck, Undo2, Eye, Check, X } from 'lucide-react';
import { useStore, type MemoryLayer, type MemoryTag } from '@/store';
import { consentActive, expiresOn } from '@/lib/consent';
import { downloadJson } from '@/lib/download';
import { Badge, Button, Card, EmptyState, Modal, PageHeader, SectionTitle, Why } from '@/components/ui';

const LAYERS: { id: MemoryLayer; label: string; why: string }[] = [
  { id: 'confirmed', label: 'Facts about you', why: 'Basic facts used to make your plan. You can change any of them.' },
  { id: 'preferences', label: 'Preferences and goals', why: 'What you want to achieve.' },
  { id: 'task_history', label: 'Steps you finished', why: 'So your plan remembers your progress.' },
  { id: 'roadmap_versions', label: 'Plan versions', why: 'Each time your plan changed, and why.' },
  { id: 'consents', label: 'Consents', why: 'Who you agreed to share with.' },
  { id: 'referrals', label: 'Referrals', why: 'Organisations you asked for help.' },
  { id: 'agent_summaries', label: 'Assistant notes', why: 'Short, masked notes of what you asked. No hidden reasoning is stored.' },
  { id: 'session', label: 'This session', why: 'Information about this browser session only.' },
];

const TAG_TONE: Record<MemoryTag, 'emerald' | 'slate' | 'violet'> = { 'user confirmed': 'emerald', synthetic: 'slate', 'AI suggestion': 'violet' };

export default function Privacy() {
  const s = useStore();
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [confirm, setConfirm] = useState<'delete' | 'reset' | null>(null);
  const activeConsents = s.consents.filter((c) => consentActive(c));

  return (
    <div className="space-y-6">
      <PageHeader title="Privacy & memory" subtitle="See everything HorizonOS remembers. Change it, download it or delete it." />
      <div className="grid gap-4 sm:grid-cols-3">
        <Button size="lg" variant="secondary" onClick={() => { downloadJson('horizonos-my-data.json', s.exportData()); s.showToast('Your data was downloaded.'); }}><Download className="h-5 w-5" aria-hidden /> Download my data</Button>
        <Button size="lg" variant="secondary" onClick={() => setConfirm('reset')}><RotateCcw className="h-5 w-5" aria-hidden /> Reset demo</Button>
        <Button size="lg" variant="danger" onClick={() => setConfirm('delete')}><Trash2 className="h-5 w-5" aria-hidden /> Delete my memory</Button>
      </div>

      <Card>
        <SectionTitle action={<Why label="What does AI see?">Only the smallest set needed: destination, job, stage, language level, budget range, skills and your next steps. Never names, IDs, addresses or documents.</Why>}>
          <span className="flex items-center gap-2"><Eye className="h-5 w-5 text-teal-600" aria-hidden /> What the assistant receives</span>
        </SectionTitle>
        <div className="flex flex-wrap gap-2">
          {['Destination', 'Job', 'Stage', 'Language level', 'Budget range', 'Skills', 'Next steps'].map((f) => <Badge key={f} tone="teal">{f}</Badge>)}
          {['Name', 'Email', 'ID numbers', 'Address', 'Documents'].map((f) => <Badge key={f} tone="slate"><X className="h-3 w-3" aria-hidden /> {f}</Badge>)}
        </div>
      </Card>

      <Card>
        <SectionTitle>Active consents</SectionTitle>
        {activeConsents.length ? (
          <ul className="space-y-3">
            {activeConsents.map((c) => (
              <li key={c.id} className="flex flex-col gap-2 rounded-xl bg-slate-50 p-4 sm:flex-row sm:items-center">
                <ShieldCheck className="h-5 w-5 text-emerald-600" aria-hidden />
                <div className="flex-1 text-sm"><strong>{c.recipient}</strong> — {c.purpose}<div className="text-slate-500">Shares: {c.fields.join(', ')} · Expires {expiresOn(c)}</div></div>
                <Button size="sm" variant="secondary" onClick={() => { s.withdrawConsent(c.id); s.showToast('Consent withdrawn. Sharing stopped.', 'info'); }}><Undo2 className="h-4 w-4" aria-hidden /> Withdraw</Button>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-slate-500">You are not sharing anything with anyone right now.</p>}
      </Card>

      <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
        Labels: <Badge tone="emerald">user confirmed</Badge> you said or did it · <Badge tone="slate">synthetic</Badge> demo data · <Badge tone="violet">AI suggestion</Badge> from the assistant
      </div>

      {s.memory.length === 0 ? (
        <EmptyState title="Nothing is stored" text="Your memory is empty. Use the app and it will appear here, or reset the demo." />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {LAYERS.map((layer) => {
            const items = s.memory.filter((m) => m.layer === layer.id);
            return (
              <Card key={layer.id} className="p-5">
                <SectionTitle action={<Why>{layer.why}</Why>}>{layer.label}</SectionTitle>
                {items.length === 0 ? <p className="text-sm text-slate-400">Nothing here.</p> : (
                  <ul className="space-y-2">
                    {items.slice(0, 8).map((m) => (
                      <li key={m.id} className="flex items-start gap-2 rounded-xl p-2 hover:bg-slate-50">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-navy-800">{m.label} <Badge tone={TAG_TONE[m.tag]}>{m.tag}</Badge></div>
                          {editing === m.id ? (
                            <div className="mt-1 flex gap-2">
                              <input value={draft} onChange={(e) => setDraft(e.target.value)} className="h-9 flex-1 rounded-lg border-0 px-2 text-sm ring-1 ring-slate-300" aria-label={`Edit ${m.label}`} />
                              <Button size="icon" aria-label="Save" onClick={() => { s.editMemory(m.id, draft); setEditing(null); }}><Check className="h-4 w-4" /></Button>
                            </div>
                          ) : <div className="break-words text-sm text-slate-600">{m.value}</div>}
                        </div>
                        {editing !== m.id && (
                          <>
                            <Button size="icon" variant="ghost" aria-label={`Edit ${m.label}`} onClick={() => { setEditing(m.id); setDraft(m.value); }}><Pencil className="h-4 w-4" /></Button>
                            <Button size="icon" variant="ghost" aria-label={`Delete ${m.label}`} onClick={() => s.deleteMemory(m.id)}><Trash2 className="h-4 w-4" /></Button>
                          </>
                        )}
                      </li>
                    ))}
                    {items.length > 8 && <li className="text-xs text-slate-500">and {items.length - 8} more (all included in the download)</li>}
                  </ul>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={!!confirm} onClose={() => setConfirm(null)} title={confirm === 'delete' ? 'Delete your memory?' : 'Reset the demo?'}>
        <p className="text-sm text-slate-600">
          {confirm === 'delete'
            ? 'This deletes your saved facts, chat, referrals and withdraws every consent in this browser. Your plan stays so the demo keeps working. This cannot be undone.'
            : 'This puts everything back to the starting demo. Your changes in this browser will be lost.'}
        </p>
        <div className="mt-6 flex gap-3">
          <Button variant={confirm === 'delete' ? 'danger' : 'primary'} onClick={() => { if (confirm === 'delete') { s.deleteAll(); s.showToast('Your memory was deleted.'); } else { s.reset(); s.showToast('Demo reset.', 'info'); } setConfirm(null); }}>
            {confirm === 'delete' ? 'Delete' : 'Reset'}
          </Button>
          <Button variant="secondary" onClick={() => setConfirm(null)}>Cancel</Button>
        </div>
      </Modal>
    </div>
  );
}

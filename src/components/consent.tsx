import { useState } from 'react';
import { Clock, Eye, ShieldCheck, Undo2, UserRound } from 'lucide-react';
import { Button, Modal } from './ui';

export interface ConsentRequest {
  recipient: string;
  purpose: string;
  fields: string[];
}

/** Consent screen: recipient, purpose, exact fields, duration, withdrawal. */
export function ConsentDialog({ open, req, onClose, onGrant }: { open: boolean; req: ConsentRequest | null; onClose: () => void; onGrant: (days: number) => void }) {
  const [days, setDays] = useState(30);
  if (!req) return null;
  const rows = [
    { icon: UserRound, label: 'Who receives it', value: `${req.recipient} (fictional)` },
    { icon: Eye, label: 'Why', value: req.purpose },
    { icon: Clock, label: 'For how long', value: `${days} days, then sharing stops on its own` },
    { icon: Undo2, label: 'Changing your mind', value: 'You can withdraw any time in Privacy or Referrals. Sharing stops at once.' },
  ];
  return (
    <Modal open={open} onClose={onClose} title="Do you agree to share this?">
      <div className="space-y-3">
        {rows.map((r) => (
          <div key={r.label} className="flex gap-3 rounded-xl bg-slate-50 p-3">
            <r.icon className="mt-0.5 h-5 w-5 text-teal-700" aria-hidden />
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{r.label}</div>
              <div className="text-sm text-navy-800">{r.value}</div>
            </div>
          </div>
        ))}
        <div className="rounded-xl p-3 ring-1 ring-teal-200">
          <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Exactly what is shared</div>
          <ul className="flex flex-wrap gap-2">{req.fields.map((f) => <li key={f} className="chip bg-teal-50 text-teal-800 ring-teal-200">{f}</li>)}</ul>
          <p className="mt-2 text-xs text-slate-500">Nothing else. No name, ID numbers, address or documents.</p>
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          Share for
          <select value={days} onChange={(e) => setDays(Number(e.target.value))} className="rounded-lg border-0 bg-slate-100 px-2 py-1 ring-1 ring-slate-200">
            {[7, 30, 90].map((d) => <option key={d} value={d}>{d} days</option>)}
          </select>
        </label>
      </div>
      <div className="mt-6 flex gap-3">
        <Button className="flex-1" size="lg" onClick={() => onGrant(days)} data-story="consent-agree"><ShieldCheck className="h-5 w-5" aria-hidden /> I agree</Button>
        <Button variant="secondary" size="lg" onClick={onClose}>Not now</Button>
      </div>
    </Modal>
  );
}

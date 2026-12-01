import { Check } from 'lucide-react';
import { REFERRAL_FLOW, REFERRAL_LABEL, type ReferralStatus } from '@/seed/world';
import { cn } from '@/lib/cn';

export function ReferralStepper({ status }: { status: ReferralStatus }) {
  const idx = REFERRAL_FLOW.indexOf(status);
  return (
    <ol className="flex items-center gap-1 overflow-x-auto pb-1" aria-label={`Referral status: ${REFERRAL_LABEL[status]}`}>
      {REFERRAL_FLOW.map((s, i) => (
        <li key={s} className="flex items-center gap-1">
          <span
            className={cn(
              'flex h-6 shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 text-[11px] font-medium',
              i < idx ? 'bg-emerald-100 text-emerald-800' : i === idx ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-500',
            )}
          >
            {i < idx && <Check className="h-3 w-3" aria-hidden />}
            {REFERRAL_LABEL[s]}
          </span>
          {i < REFERRAL_FLOW.length - 1 && <span className={cn('h-0.5 w-3 shrink-0', i < idx ? 'bg-emerald-300' : 'bg-slate-200')} aria-hidden />}
        </li>
      ))}
    </ol>
  );
}

import { beforeEach, describe, expect, it } from 'vitest';
import { maskPII } from '@/lib/ai/compliance';
import { canViewReferral } from '@/lib/consent';
import { computeMetrics } from '@/lib/metrics';
import { roleForPath } from '@/lib/rbac';
import { useStore } from './index';

const store = useStore.getState;
const initial = store();
beforeEach(() => useStore.setState(initial, true));

describe('local privacy and audit guardrails', () => {
  it('masks the requested forms, leaves dates readable, and stores safe chat', () => {
    const raw = 'Write to test@example.test, phone +1 (416) 555-0123, ID PM829117, or 45 North Main Street Apt 2. Date 2026-12-01.';
    const masked = maskPII(raw);
    expect(masked).toContain('[email]');
    expect(masked).toContain('[phone]');
    expect(masked).toContain('[id-number]');
    expect(masked).toContain('[address]');
    expect(masked).toContain('2026-12-01');
    expect(maskPII(masked)).toBe(masked);
    store().addChat({ role: 'user', text: raw });
    expect(store().chat.at(-1)?.text).toBe(masked);
    expect(store().toast?.text).toMatch(/removed personal information/);
  });

  it('keeps duplicate destinations and unchanged profile edits out of history', () => {
    const state = store();
    const count = state.versions.length;
    state.setCountry(state.profile.country);
    state.updateProfile({ occupation: state.profile.occupation }, true);
    expect(store().versions).toHaveLength(count);
    state.setCountry('uk');
    expect(store().versions).toHaveLength(count + 1);
  });

  it('counts active plan progress and excludes backend tests from results', () => {
    const metrics = computeMetrics(store());
    expect(metrics.completed).toBe(metrics.planProgress.done);
    expect(metrics.evalsExecuted).toBe(store().evals.length - 1);
  });

  it('hides the expired and withdrawn examples while keeping active examples', () => {
    const { referrals, consents } = store();
    const expired = consents.find((entry) => entry.id === 'cs-seed-3')!;
    const withdrawn = consents.find((entry) => entry.id === 'cs-seed-4')!;
    for (const consent of [expired, withdrawn]) {
      const referral = referrals.find((item) => item.id === consent.referralId)!;
      expect(canViewReferral(referral, consents)).toBe(false);
    }
    expect(canViewReferral(referrals[0], consents)).toBe(true);
  });

  it('requires a reason for revising or rejecting a pending review', () => {
    const review = store().reviews.find((entry) => entry.status === 'pending')!;
    store().decideReview(review.id, 'rejected', '  ');
    store().decideReview(review.id, 'revised');
    expect(store().reviews.find((entry) => entry.id === review.id)?.status).toBe('pending');
    store().decideReview(review.id, 'rejected', 'More context needed.');
    expect(store().reviews.find((entry) => entry.id === review.id)?.status).toBe('rejected');
  });

  it('maps direct portal URLs and nested routes to the selected role', () => {
    expect(roleForPath('/attorney')).toBe('attorney');
    expect(roleForPath('/admin/evals')).toBe('admin');
    expect(roleForPath('/demo-admin')).toBe('admin');
    expect(roleForPath('/app/referrals')).toBe('immigrant');
    expect(roleForPath('/audit')).toBe('auditor');
  });
});

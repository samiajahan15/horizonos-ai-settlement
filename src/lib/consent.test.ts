import { describe, expect, it } from 'vitest';
import { canApproveIntro, canViewReferral, type Consent } from './consent';

const now = new Date('2026-12-01T12:00:00Z');
const consent: Consent = {
  id: 'consent', recipient: 'Fictional provider', recipientId: 'provider',
  purpose: 'Settlement support', fields: ['Goal'], durationDays: 1,
  grantedAt: '2026-12-01T00:00:00Z', withdrawnAt: null,
  referralId: 'referral', introId: null,
};
const referral = { id: 'referral', providerId: 'provider', consentId: 'consent' };

describe('professional sharing gates', () => {
  it('requires consent for this provider and this referral', () => {
    expect(canViewReferral(referral, [consent], now)).toBe(true);
    expect(canViewReferral({ ...referral, id: 'other' }, [consent], now)).toBe(false);
    expect(canViewReferral({ ...referral, providerId: 'other' }, [consent], now)).toBe(false);
    expect(canViewReferral(referral, [], now)).toBe(false);
    expect(canViewReferral({ ...referral, seeded: true }, [], now)).toBe(false);
  });

  it('hides expired and withdrawn referrals', () => {
    expect(canViewReferral(referral, [consent], new Date('2026-12-02T00:00:00Z'))).toBe(false);
    expect(canViewReferral(referral, [{ ...consent, withdrawnAt: now.toISOString() }], now)).toBe(false);
  });

  it('requires current consent for the exact introduction at approval', () => {
    const intro = { id: 'intro', status: 'consented', consentId: 'consent' };
    const permission = { ...consent, recipientId: 'pr-03', referralId: null, introId: 'intro' };
    expect(canApproveIntro(intro, [permission], now)).toBe(true);
    expect(canApproveIntro({ ...intro, id: 'other' }, [permission], now)).toBe(false);
    expect(canApproveIntro({ ...intro, status: 'declined' }, [permission], now)).toBe(false);
    expect(canApproveIntro(intro, [{ ...permission, withdrawnAt: now.toISOString() }], now)).toBe(false);
  });
});

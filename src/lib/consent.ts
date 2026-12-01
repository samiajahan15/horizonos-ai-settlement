export interface Consent {
  id: string;
  recipient: string;
  recipientId: string;
  purpose: string;
  fields: string[];
  durationDays: number;
  grantedAt: string;
  withdrawnAt: string | null;
  referralId: string | null;
  introId: string | null;
}

export function consentActive(c: Consent | undefined, now = new Date()): boolean {
  if (!c || c.withdrawnAt) return false;
  const expires = new Date(c.grantedAt).getTime() + c.durationDays * 86_400_000;
  return now.getTime() < expires;
}

/** Sharing is allowed only with an active consent for this exact recipient. */
export function canShare(recipientId: string, consentId: string | null, consents: Consent[], now = new Date()): boolean {
  if (!consentId) return false;
  const c = consents.find((x) => x.id === consentId);
  return !!c && c.recipientId === recipientId && consentActive(c, now);
}

export function canViewReferral(
  referral: { id: string; providerId: string; consentId: string | null; seeded?: boolean },
  consents: Consent[],
  now = new Date(),
): boolean {

  const consent = consents.find((entry) => entry.id === referral.consentId);
  return consent?.referralId === referral.id && canShare(referral.providerId, referral.consentId, consents, now);
}

export function canApproveIntro(
  intro: { id: string; status: string; consentId: string | null } | undefined,
  consents: Consent[],
  now = new Date(),
): boolean {
  if (!intro || intro.status !== 'consented') return false;
  const consent = consents.find((entry) => entry.id === intro.consentId);
  return consent?.introId === intro.id && canShare('pr-03', intro.consentId, consents, now);
}

export const expiresOn = (c: Consent) =>
  new Date(new Date(c.grantedAt).getTime() + c.durationDays * 86_400_000).toLocaleDateString('en-CA', { day: 'numeric', month: 'short', year: 'numeric' });

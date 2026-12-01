export type Role = 'immigrant' | 'attorney' | 'nonprofit' | 'recruiter' | 'admin' | 'auditor';

export const ROLE_LABEL: Record<Role, string> = {
  immigrant: 'Immigrant',
  attorney: 'Attorney',
  nonprofit: 'Nonprofit',
  recruiter: 'Recruiter',
  admin: 'Admin',
  auditor: 'Auditor',
};

export const ROLE_HOME: Record<Role, string> = {
  immigrant: '/app',
  attorney: '/attorney',
  nonprofit: '/nonprofit',
  recruiter: '/recruiter',
  admin: '/admin',
  auditor: '/audit',
};

export function roleForPath(pathname: string): Role {
  if (pathname === '/demo-admin') return 'admin';
  return (Object.keys(ROLE_HOME) as Role[]).find((role) => {
    const home = ROLE_HOME[role];
    return pathname === home || pathname.startsWith(home + '/');
  }) ?? 'immigrant';
}

export type Action =
  | 'read_own_plan'
  | 'edit_own_plan'
  | 'read_consented_cases'
  | 'decide_legal_review'
  | 'update_referral'
  | 'read_opted_in_candidates'
  | 'request_intro'
  | 'manage_kb'
  | 'run_evals'
  | 'read_audit'
  | 'export_own_data';

export const RBAC: Record<Action, Role[]> = {
  read_own_plan: ['immigrant'],
  edit_own_plan: ['immigrant'],
  read_consented_cases: ['attorney', 'nonprofit'],
  decide_legal_review: ['attorney'],
  update_referral: ['nonprofit'],
  read_opted_in_candidates: ['recruiter'],
  request_intro: ['recruiter'],
  manage_kb: ['admin'],
  run_evals: ['admin'],
  read_audit: ['admin', 'auditor'],
  export_own_data: ['immigrant'],
};

export const ACTION_LABEL: Record<Action, string> = {
  read_own_plan: 'See own plan',
  edit_own_plan: 'Change own plan',
  read_consented_cases: 'See consented cases',
  decide_legal_review: 'Decide legal reviews',
  update_referral: 'Update referrals',
  read_opted_in_candidates: 'See opted-in candidates',
  request_intro: 'Request introductions',
  manage_kb: 'Manage knowledge base',
  run_evals: 'Run evaluations',
  read_audit: 'Read audit trail',
  export_own_data: 'Export own data',
};

/** Demo UI permission: which screens a demo role may show. Never a server privilege. */
export const demoCan = (role: Role, action: Action) => RBAC[action].includes(role);

/**
 * Server-side check. Privilege comes only from verified server claims (a signed JWT
 * with a role granted by an admin). The demo role switcher never produces claims,
 * so it can never grant real access.
 */
export interface ServerClaims {
  verified: boolean;
  role: Role | 'anon';
  source: 'jwt' | 'demo_switcher';
}

export function serverCan(claims: ServerClaims, action: Action): boolean {
  if (!claims.verified || claims.source !== 'jwt' || claims.role === 'anon') return false;
  return RBAC[action].includes(claims.role);
}

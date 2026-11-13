// Team roles. Enforcement lives in entity RLS (update: owner/manager/va, delete: owner/manager)
// and in the manageTeam backend function. These helpers only drive the UI.

export const ROLE_LABELS = { owner: 'Owner', manager: 'Manager', va: 'VA', viewer: 'Viewer' };

export const ROLE_HELP = {
  owner: 'Billing, seats and roles. Everything a manager can do.',
  manager: 'Invite and remove VAs and viewers. Create, edit and delete team claims and records.',
  va: 'Create and edit team claims, tasks, contacts and documents. Cannot delete or manage people.',
  viewer: 'Read-only access to the team pipeline. Good for partners, attorneys and accountants.',
};

/** Solo users (no team) can do everything with their own records. */
export function canEditTeamRecords(user) {
  return !user?.team_role || ['owner', 'manager', 'va'].includes(user.team_role);
}

export function canDeleteTeamRecords(user) {
  return !user?.team_role || ['owner', 'manager'].includes(user.team_role);
}

export function canManageBilling(user) {
  return !user?.team_role || user.team_role === 'owner';
}

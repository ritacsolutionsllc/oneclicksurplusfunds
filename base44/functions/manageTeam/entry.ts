import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

// Team management. All writes go through the service role after explicit
// caller checks; TeamInvite is admin-only at the RLS layer.
//
// Roles: owner (billing, roles, remove anyone) · manager (invite/remove VAs & viewers,
// edit + delete team records) · va (edit team records, no delete) · viewer (read-only).
// Seats include the owner: Agency 5, Agency Plus 15.

const ROLES = ['manager', 'va', 'viewer'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INVITE_DAYS = 7;
const SITE = 'https://surplusclickit.com';
const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));

// Entities whose records carry team_id (kept in sync with stampTeamId).
const TEAM_ENTITIES = ['Claim', 'Claimant', 'Agreement', 'Task', 'ContactLog', 'ClaimDocument', 'ClaimMessage', 'Activity', 'ClaimPayment', 'Submission'];

function seatLimit(plan: string | undefined): number {
  if (!plan) return 0;
  if (plan.startsWith('agency_plus_')) return 15;
  if (plan.startsWith('agency_') || plan === 'lifetime_agency') return 5;
  return 0;
}

function token(): string {
  const b = new Uint8Array(24);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
}

const err = (status: number, error: string, code?: string) => Response.json({ error, code }, { status });

Deno.serve(async (req) => {
  try {
    if (req.method !== 'POST') return err(405, 'POST required');
    const base44 = createClientFromRequest(req);
    let me: any = null;
    try { me = await base44.auth.me(); } catch (_) { /* signed out */ }
    if (!me) return err(401, 'Sign in required', 'AUTH_REQUIRED');

    const body = await req.json().catch(() => ({}));
    const action = String(body.action || 'get');
    const svc = base44.asServiceRole.entities;
    const myEmail = String(me.email || '').toLowerCase();

    // ── Accept an invite (any signed-in user holding the token) ──
    if (action === 'accept') {
      const t = String(body.token || '');
      if (!/^[a-f0-9]{48}$/.test(t)) return err(400, 'Invalid invite link');
      const inv = (await svc.TeamInvite.filter({ token: t }, '-created_date', 1))[0];
      if (!inv || inv.status !== 'pending') return err(404, 'This invite is no longer valid');
      if (inv.expires_at && new Date(inv.expires_at) < new Date()) {
        await svc.TeamInvite.update(inv.id, { status: 'expired' });
        return err(410, 'This invite has expired. Ask the team owner for a new one.');
      }
      if (String(inv.email).toLowerCase() !== myEmail) return err(403, `This invite was sent to ${inv.email}. Sign in with that email to accept it.`);
      if (me.team_role === 'owner') return err(409, 'You own a team. Transfer or close it before joining another.');
      const PAID = /^(starter_|pro_|agency_|lifetime_)/;
      if (!me.team_owner_email && PAID.test(String(me.plan || ''))) {
        return err(409, 'This account has its own paid plan. Cancel it in Billing first, or accept the invite with a different email.', 'HAS_OWN_PLAN');
      }
      const owner = (await svc.User.filter({ email: inv.owner_email }, '-created_date', 1))[0];
      if (!owner || seatLimit(owner.plan) === 0) return err(409, "The team owner's plan no longer includes team seats.");
      const members = await svc.User.filter({ team_id: inv.team_id });
      if (members.length >= seatLimit(owner.plan)) return err(409, 'All seats on this team are in use.');
      await svc.User.update(me.id, { team_id: inv.team_id, team_role: inv.role, team_owner_email: owner.email, plan: owner.plan });
      await svc.TeamInvite.update(inv.id, { status: 'accepted', accepted_at: new Date().toISOString() });
      return Response.json({ ok: true, team_id: inv.team_id, role: inv.role });
    }

    // ── Leave a team (members only) ──
    if (action === 'leave') {
      if (!me.team_role || me.team_role === 'owner') return err(400, 'Only team members can leave a team.');
      await svc.User.update(me.id, { team_id: myEmail, team_role: null, team_owner_email: null, plan: 'free' });
      return Response.json({ ok: true });
    }

    // Everything below acts on the caller's team.
    const isOwner = me.team_role === 'owner';
    const isManager = me.team_role === 'manager';
    const ownerPlanSeats = seatLimit(me.plan);

    // ── Create a team (first visit by an Agency user) ──
    if (action === 'create') {
      if (me.team_role) return Response.json({ ok: true, already: true });
      if (ownerPlanSeats === 0) return err(402, 'Team seats are included in Agency and Agency Plus plans.', 'PLAN_REQUIRED');
      const teamId = myEmail;
      await svc.User.update(me.id, { team_id: teamId, team_role: 'owner', team_owner_email: myEmail });
      // Bring the owner's existing records into the team so members can see them.
      const restamped: Record<string, number> = {};
      for (const name of TEAM_ENTITIES) {
        try {
          const rows = await svc[name].filter({ created_by_id: me.id }, '-created_date', 2000);
          const need = rows.filter((r: any) => r.team_id !== teamId).map((r: any) => ({ id: r.id, team_id: teamId }));
          if (need.length) await svc[name].bulkUpdate(need);
          restamped[name] = need.length;
        } catch (e) {
          console.error(`restamp ${name} failed:`, e);
          restamped[name] = -1;
        }
      }
      return Response.json({ ok: true, team_id: teamId, restamped });
    }

    if (!me.team_role) return Response.json({ team: null, seats: ownerPlanSeats, can_create: ownerPlanSeats > 0 });

    const teamId = me.team_id;
    const owner = isOwner ? me : (await svc.User.filter({ email: me.team_owner_email }, '-created_date', 1))[0];
    const seats = seatLimit(owner?.plan);

    if (action === 'get') {
      const members = await svc.User.filter({ team_id: teamId });
      const invites = (isOwner || isManager) ? await svc.TeamInvite.filter({ team_id: teamId, status: 'pending' }) : [];
      return Response.json({
        team: { team_id: teamId, owner_email: owner?.email, plan: owner?.plan, seats, used: members.length + invites.length },
        me: { email: myEmail, role: me.team_role },
        members: members.map((u: any) => ({ id: u.id, email: u.email, full_name: u.full_name, role: u.team_role })),
        invites: invites.map((i: any) => ({ id: i.id, email: i.email, role: i.role, expires_at: i.expires_at })),
      });
    }

    if (!isOwner && !isManager) return err(403, 'Only the team owner or a manager can manage members.');

    if (action === 'invite') {
      const email = String(body.email || '').trim().toLowerCase();
      const role = String(body.role || 'va');
      if (!EMAIL_RE.test(email)) return err(400, 'Enter a valid email address.');
      if (!ROLES.includes(role)) return err(400, 'Invalid role.');
      if (role === 'manager' && !isOwner) return err(403, 'Only the owner can invite managers.');
      if (seats === 0) return err(402, 'Your plan does not include team seats.', 'PLAN_REQUIRED');
      const members = await svc.User.filter({ team_id: teamId });
      const pending = await svc.TeamInvite.filter({ team_id: teamId, status: 'pending' });
      if (members.some((u: any) => String(u.email).toLowerCase() === email)) return err(409, 'That person is already on your team.');
      const dup = pending.find((i: any) => i.email === email);
      if (!dup && members.length + pending.length >= seats) return err(409, `All ${seats} seats are in use. Remove a member or upgrade to Agency Plus.`, 'SEATS_FULL');
      const t = token();
      const expires = new Date(Date.now() + INVITE_DAYS * 86400000).toISOString();
      if (dup) await svc.TeamInvite.update(dup.id, { token: t, role, expires_at: expires, invited_by: myEmail });
      else await svc.TeamInvite.create({ team_id: teamId, owner_email: owner.email, email, role, token: t, invited_by: myEmail, status: 'pending', expires_at: expires });
      const link = `${SITE}/team/accept?token=${t}`;
      let emailed = true;
      try {
        await base44.asServiceRole.integrations.Core.SendEmail({
          to: email,
          from_name: 'OneClick SurplusFunds',
          subject: `${String(me.full_name || myEmail).replace(/[\r\n<>]/g, '').slice(0, 80)} invited you to their OneClickSurplusFunds team`,
          body: `<p>${esc(me.full_name || myEmail)} invited you to join their team on OneClickSurplusFunds as <b>${role === 'va' ? 'VA' : role}</b>.</p><p><a href="${link}">Accept the invite</a> (expires in ${INVITE_DAYS} days). Sign in or create an account with <b>${email}</b> first.</p><p>Questions? support@oneclickit.online</p>`,
        });
      } catch (e) {
        console.error('invite email failed:', e);
        emailed = false;
      }
      return Response.json({ ok: true, emailed, link });
    }

    if (action === 'revoke') {
      const inv = await svc.TeamInvite.get(String(body.invite_id || '')).catch(() => null);
      if (!inv || inv.team_id !== teamId) return err(404, 'Invite not found.');
      await svc.TeamInvite.update(inv.id, { status: 'revoked' });
      return Response.json({ ok: true });
    }

    if (action === 'set_role' || action === 'remove') {
      const target = await svc.User.get(String(body.user_id || '')).catch(() => null);
      if (!target || target.team_id !== teamId) return err(404, 'Member not found.');
      if (target.team_role === 'owner') return err(403, 'The owner cannot be changed or removed.');
      if (!isOwner && (target.team_role === 'manager' || action === 'set_role')) return err(403, 'Only the owner can change roles or remove managers.');
      if (action === 'set_role') {
        const role = String(body.role || '');
        if (!ROLES.includes(role)) return err(400, 'Invalid role.');
        await svc.User.update(target.id, { team_role: role });
      } else {
        await svc.User.update(target.id, { team_id: String(target.email).toLowerCase(), team_role: null, team_owner_email: null, plan: 'free' });
      }
      return Response.json({ ok: true });
    }

    return err(400, 'Unknown action');
  } catch (error) {
    console.error('manageTeam error:', error);
    return Response.json({ error: 'Team request failed' }, { status: 500 });
  }
});

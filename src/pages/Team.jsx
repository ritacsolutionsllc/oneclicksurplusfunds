import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import PageHeader from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Users, UserPlus, Loader2, Copy, ShieldCheck } from 'lucide-react';
import { ROLE_LABELS, ROLE_HELP } from '@/lib/teamRoles';

async function call(action, payload = {}) {
  const res = await base44.functions.invoke('manageTeam', { action, ...payload });
  const data = res?.data ?? res;
  if (data?.error) throw new Error(data.error);
  return data;
}

function errMsg(e) {
  return e?.response?.data?.error || e?.message || 'Something went wrong';
}

function AcceptInvite({ token }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [state, setState] = useState({ status: 'working', message: '' });
  useEffect(() => {
    call('accept', { token })
      .then((r) => {
        setState({ status: 'done', message: `You joined the team as ${ROLE_LABELS[r.role] || r.role}.` });
        qc.invalidateQueries({ queryKey: ['currentUser'] });
        qc.invalidateQueries({ queryKey: ['team'] });
      })
      .catch((e) => setState({ status: 'error', message: errMsg(e) }));
  }, [token]);
  return (
    <div className="max-w-lg mx-auto px-6 py-24 text-center">
      {state.status === 'working' && <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" />}
      {state.status !== 'working' && <p className={state.status === 'error' ? 'text-destructive' : 'text-foreground'}>{state.message}</p>}
      {state.status === 'done' && <Button className="mt-6" onClick={() => navigate('/team')}>Go to team</Button>}
      {state.status === 'error' && <Link to="/support" className="block mt-6 text-sm text-primary underline">Contact support</Link>}
    </div>
  );
}

export default function Team() {
  const location = useLocation();
  const token = new URLSearchParams(location.search).get('token');
  const { data: user } = useCurrentUser();
  const qc = useQueryClient();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('va');
  const [lastLink, setLastLink] = useState('');

  const { data, isLoading, error } = useQuery({
    queryKey: ['team'],
    queryFn: () => call('get'),
    enabled: !!user && !token,
  });

  const refresh = () => { qc.invalidateQueries({ queryKey: ['team'] }); qc.invalidateQueries({ queryKey: ['currentUser'] }); };
  const mut = useMutation({
    mutationFn: ({ action, ...p }) => call(action, p),
    onSuccess: (r, v) => {
      if (v.action === 'invite') {
        setEmail('');
        setLastLink(r.link || '');
        toast.success(r.emailed ? 'Invite sent' : 'Invite created — email failed, copy the link below');
      } else toast.success('Saved');
      refresh();
    },
    onError: (e) => toast.error(errMsg(e)),
  });

  if (token) return <AcceptInvite token={token} />;

  const me = data?.me;
  const canManage = me?.role === 'owner' || me?.role === 'manager';
  const isOwner = me?.role === 'owner';

  return (
    <div>
      <PageHeader eyebrow="Agency" title="Team & roles" description="Invite teammates, set what each person can do, and keep every claim in one shared pipeline." />
      <div className="max-w-5xl mx-auto px-6 lg:px-10 py-10 space-y-8">
        {isLoading && <div className="flex items-center gap-2 text-muted-foreground"><Loader2 className="w-4 h-4 animate-spin" /> Loading team…</div>}
        {error && <p className="text-destructive text-sm">{errMsg(error)}</p>}

        {data && !data.team && (
          <div className="bg-card border border-border rounded-xl p-8 text-center">
            <Users className="w-8 h-8 mx-auto text-primary mb-3" />
            {data.can_create ? (
              <>
                <h2 className="font-display text-2xl mb-2">Start your team</h2>
                <p className="text-muted-foreground mb-6">Your plan includes {data.seats} seats (you count as one). Your existing claims, claimants, agreements and tasks will be shared with the people you invite.</p>
                <Button disabled={mut.isPending} onClick={() => mut.mutate({ action: 'create' })}>{mut.isPending ? 'Creating…' : 'Create team'}</Button>
              </>
            ) : (
              <>
                <h2 className="font-display text-2xl mb-2">Teams are on Agency plans</h2>
                <p className="text-muted-foreground mb-6">Agency includes 5 seats and Agency Plus includes 15, with owner, manager, VA and viewer roles.</p>
                <Link to="/upgrade"><Button>See plans</Button></Link>
              </>
            )}
          </div>
        )}

        {data?.team && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-card border border-border rounded-xl p-5"><div className="text-xs uppercase tracking-widest text-muted-foreground">Seats</div><div className="text-2xl font-semibold">{data.team.used} / {data.team.seats}</div></div>
              <div className="bg-card border border-border rounded-xl p-5"><div className="text-xs uppercase tracking-widest text-muted-foreground">Owner</div><div className="font-semibold truncate">{data.team.owner_email}</div></div>
              <div className="bg-card border border-border rounded-xl p-5"><div className="text-xs uppercase tracking-widest text-muted-foreground">Your role</div><div className="font-semibold">{ROLE_LABELS[me.role]}</div></div>
            </div>

            {canManage && (
              <div className="bg-card border border-border rounded-xl p-5">
                <h2 className="font-semibold mb-3 flex items-center gap-2"><UserPlus className="w-4 h-4" /> Invite a teammate</h2>
                <form className="flex flex-col sm:flex-row gap-3" onSubmit={(e) => { e.preventDefault(); mut.mutate({ action: 'invite', email, role }); }}>
                  <Input type="email" required placeholder="name@company.com" value={email} onChange={(e) => setEmail(e.target.value)} className="flex-1" />
                  <Select value={role} onValueChange={setRole}>
                    <SelectTrigger className="sm:w-40"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {isOwner && <SelectItem value="manager">Manager</SelectItem>}
                      <SelectItem value="va">VA</SelectItem>
                      <SelectItem value="viewer">Viewer</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button type="submit" disabled={mut.isPending || data.team.used >= data.team.seats}>Send invite</Button>
                </form>
                <p className="text-xs text-muted-foreground mt-2">{ROLE_HELP[role]}</p>
                {data.team.used >= data.team.seats && <p className="text-xs text-amber-600 mt-2">All seats are in use. Remove someone or upgrade to Agency Plus (15 seats).</p>}
                {lastLink && (
                  <button type="button" className="mt-3 text-xs text-primary inline-flex items-center gap-1" onClick={() => { navigator.clipboard?.writeText(lastLink); toast.success('Link copied'); }}>
                    <Copy className="w-3 h-3" /> Copy invite link
                  </button>
                )}
              </div>
            )}

            <div className="bg-card border border-border rounded-xl overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 text-left"><tr><th className="px-4 py-3">Member</th><th className="px-4 py-3">Role</th><th className="px-4 py-3 w-40"></th></tr></thead>
                <tbody>
                  {data.members.map((m) => (
                    <tr key={m.id} className="border-t border-border">
                      <td className="px-4 py-3"><div className="font-medium">{m.full_name || m.email}</div><div className="text-xs text-muted-foreground">{m.email}</div></td>
                      <td className="px-4 py-3">
                        {isOwner && m.role !== 'owner' ? (
                          <Select value={m.role} onValueChange={(r) => mut.mutate({ action: 'set_role', user_id: m.id, role: r })}>
                            <SelectTrigger className="w-32 h-8"><SelectValue /></SelectTrigger>
                            <SelectContent><SelectItem value="manager">Manager</SelectItem><SelectItem value="va">VA</SelectItem><SelectItem value="viewer">Viewer</SelectItem></SelectContent>
                          </Select>
                        ) : <Badge variant="outline">{ROLE_LABELS[m.role]}</Badge>}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {m.role !== 'owner' && (isOwner || (me.role === 'manager' && m.role !== 'manager')) && (
                          <Button size="sm" variant="ghost" onClick={() => { if (window.confirm(`Remove ${m.email} from the team?`)) mut.mutate({ action: 'remove', user_id: m.id }); }}>Remove</Button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {data.invites.map((i) => (
                    <tr key={i.id} className="border-t border-border text-muted-foreground">
                      <td className="px-4 py-3">{i.email} <span className="text-xs">(invited, expires {String(i.expires_at).slice(0, 10)})</span></td>
                      <td className="px-4 py-3"><Badge variant="secondary">{ROLE_LABELS[i.role]}</Badge></td>
                      <td className="px-4 py-3 text-right"><Button size="sm" variant="ghost" onClick={() => mut.mutate({ action: 'revoke', invite_id: i.id })}>Revoke</Button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bg-muted/30 border border-border rounded-xl p-5 text-sm">
              <h3 className="font-semibold mb-2 flex items-center gap-2"><ShieldCheck className="w-4 h-4" /> What each role can do</h3>
              <ul className="space-y-1 text-muted-foreground">
                {['owner', 'manager', 'va', 'viewer'].map((r) => <li key={r}><b className="text-foreground">{ROLE_LABELS[r]}:</b> {ROLE_HELP[r]}</li>)}
              </ul>
            </div>

            {!isOwner && (
              <Button variant="outline" onClick={() => { if (window.confirm('Leave this team? You will lose access to its claims and its plan.')) mut.mutate({ action: 'leave' }); }}>Leave team</Button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

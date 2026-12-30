import { useCallback, useEffect, useState } from 'react';
import { UserPlus, UserRoundX } from 'lucide-react';

import { ApiError, type ApiRequest } from '../api/client';

type AccessRole = 'DEVELOPER' | 'INTERNAL_TESTER';

type Grant = {
  id: string;
  userId: string;
  role: AccessRole;
  expiresAt: string | null;
  revokedAt: string | null;
  createdAt: string;
  user: { email: string; name: string };
  grantedBy: { email: string; name: string };
  revokedBy: { email: string; name: string } | null;
};

type AuditEvent = {
  id: string;
  role: AccessRole | 'SUPER_ADMIN';
  action: 'GRANTED' | 'REVOKED' | 'EXPIRED' | 'SUPER_ADMIN_BOOTSTRAPPED';
  createdAt: string;
  actor: { email: string; name: string } | null;
  target: { email: string; name: string };
};

type Props = { request: ApiRequest };

export default function InternalAccessPanel({ request }: Props) {
  const [grants, setGrants] = useState<Grant[]>([]);
  const [audit, setAudit] = useState<AuditEvent[]>([]);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<AccessRole>('DEVELOPER');
  const [expiry, setExpiry] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    const result = await request<{ grants: Grant[]; audit: AuditEvent[] }>(
      '/admin/internal-access',
    );
    setGrants(result.grants);
    setAudit(result.audit);
  }, [request]);

  useEffect(() => {
    void load().catch(() =>
      setError('Internal access records could not be loaded.'),
    );
  }, [load]);

  const grantAccess = async () => {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await request<Grant>('/admin/internal-access', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          email,
          role,
          ...(expiry ? { expiresAt: new Date(expiry).toISOString() } : {}),
        }),
      });
      setEmail('');
      setExpiry('');
      await load();
      setMessage('Internal access granted.');
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : 'Internal access could not be granted.',
      );
    } finally {
      setBusy(false);
    }
  };

  const revokeAccess = async (grantId: string) => {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const result = await request<{ status: 'revoked' | 'expired' }>(
        `/admin/internal-access/${encodeURIComponent(grantId)}`,
        { method: 'DELETE' },
      );
      await load();
      setMessage(
        result.status === 'expired'
          ? 'The access grant had already expired.'
          : 'Internal access revoked.',
      );
    } catch {
      setError('Internal access could not be revoked. Reload and try again.');
    } finally {
      setBusy(false);
    }
  };

  const now = Date.now();
  const activeGrants = grants.filter(
    (grant) =>
      !grant.revokedAt &&
      (!grant.expiresAt || new Date(grant.expiresAt).getTime() > now),
  );

  return (
    <section className="panel settingsSection internalAccessPanel">
      <h2>Internal team access</h2>
      <p>Grant engineering access to an existing registered account. Grants do not create subscriptions or payment records.</p>
      <div className="internalGrantForm">
        <label className="fieldLabel">
          REGISTERED ACCOUNT EMAIL
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            maxLength={254}
            required
          />
        </label>
        <label className="fieldLabel">
          INTERNAL ROLE
          <select
            className="categorySelect"
            value={role}
            onChange={(event) => setRole(event.target.value as AccessRole)}
          >
            <option value="DEVELOPER">Developer</option>
            <option value="INTERNAL_TESTER">Internal tester</option>
          </select>
        </label>
        <label className="fieldLabel">
          OPTIONAL EXPIRY
          <input
            type="datetime-local"
            value={expiry}
            onChange={(event) => setExpiry(event.target.value)}
          />
        </label>
        <button
          className="primaryButton"
          type="button"
          disabled={busy || !email.trim()}
          onClick={() => void grantAccess()}
        >
          <UserPlus size={15} /> {busy ? 'Working…' : 'Grant access'}
        </button>
      </div>
      <div className="internalAccessList">
        <b>Current team members · {activeGrants.length}</b>
        {activeGrants.length ? activeGrants.map((grant) => (
          <div className="internalAccessRow" key={grant.id}>
            <span>
              <b>{grant.user.name}</b>
              <small>{grant.user.email} · {grant.role.replace('_', ' ')}</small>
              <small>
                Granted {formatDate(grant.createdAt)} ·{' '}
                {grant.expiresAt ? `Expires ${formatDate(grant.expiresAt)}` : 'No expiry'}
              </small>
            </span>
            <button
              className="secondaryButton"
              type="button"
              disabled={busy}
              onClick={() => void revokeAccess(grant.id)}
              aria-label={`Revoke ${grant.user.email}`}
            >
              <UserRoundX size={15} /> Revoke
            </button>
          </div>
        )) : <p>No current internal grants.</p>}
      </div>
      <details className="internalAudit">
        <summary>Access history · {audit.length} recent records</summary>
        {audit.length ? audit.map((entry) => (
          <div className="internalAuditRow" key={entry.id}>
            <span>{entry.action.replaceAll('_', ' ')} · {entry.role.replaceAll('_', ' ')}</span>
            <b>{entry.target.email}</b>
            <small>{entry.actor ? `By ${entry.actor.email} · ` : ''}{formatDate(entry.createdAt)}</small>
          </div>
        )) : <p>No access history.</p>}
      </details>
      {error && <div className="authError" role="alert">{error}</div>}
      {message && <div className="authMessage" role="status">{message}</div>}
    </section>
  );
}

function formatDate(date: string): string {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(date));
}

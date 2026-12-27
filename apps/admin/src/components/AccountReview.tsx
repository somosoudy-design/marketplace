'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button, Dialog, Field, Notice, Textarea, Badge, ErrorBox } from './ui';
import { useToast } from './toast';
import { useAuth } from '@/lib/auth';
import {
  accountById,
  accountName,
  sameAccount,
  sameRequest,
  type PanelAccount,
  type Deletion,
} from '@/lib/account-review';
import { usePanelDecision } from '@/lib/panel-decision';
import { db, run, rpc } from '@/lib/kora';
import { closureLabel, closureResult, type ClosureResult } from '@/lib/account-closure';
import { date, dateTime } from '@/lib/format';

function Identity({ account, id }: { account?: PanelAccount | null; id: string }) {
  return (
    <div className="min-w-0 rounded-xl border border-line bg-sunken p-3 text-sm wrap-anywhere">
      <p className="font-semibold">{account ? accountName(account) : 'Cuenta'}</p>
      {account?.email && account.email !== accountName(account) ? <p>{account.email}</p> : null}
      <p className="mt-1 text-xs text-ink-3">ID {id}</p>
    </div>
  );
}

export function ReviewAccess({ account, onClose }: { account: PanelAccount; onClose: () => void }) {
  const { userId, isSuperadmin } = useAuth();
  const toast = useToast();
  const grant = !account.roles.includes('admin');
  const allowed = !!userId && isSuperadmin && userId !== account.id && !account.roles.includes('superadmin');
  const action = usePanelDecision({
    enabled: allowed,
    invalidate: ['admin-users', 'account-detail'],
    verify: async ({ client }) => sameAccount(account, await accountById(account.id, client)),
    submit: async (bound) => {
      await run(bound.client.rpc('set_user_role', { p_user_id: account.id, p_role: 'admin', p_grant: grant }));
      await bound.assertCurrent();
      const result = await accountById(account.id, bound.client);
      if (!result || result.roles.includes('admin') !== grant) throw new Error('Sin confirmación');
    },
    complete: () => {
      toast.ok(grant ? 'Acceso de administración concedido' : 'Acceso de administración retirado');
      onClose();
    },
    staleMessage: 'La cuenta o sus permisos cambiaron. Vuelve a la lista para revisarlos.',
  });
  return (
    <Dialog
      open
      busy={action.pending}
      onClose={onClose}
      title={grant ? 'Dar acceso de administrador' : 'Retirar acceso de administrador'}
      footer={
        action.issue || !allowed ? (
          <Button onClick={onClose}>Volver a las cuentas</Button>
        ) : (
          <>
            <Button variant="secondary" disabled={action.pending} onClick={onClose}>
              Cancelar
            </Button>
            <Button variant={grant ? 'primary' : 'danger'} onClick={action.confirm} loading={action.pending}>
              {grant ? 'Dar acceso' : 'Retirar acceso'}
            </Button>
          </>
        )
      }
    >
      <div className="grid min-w-0 gap-3">
        <Identity account={account} id={account.id} />
        {action.issue || !allowed ? (
          <Notice tone="danger">{action.issue ?? 'Tu acceso cambió. Vuelve a la lista.'}</Notice>
        ) : (
          <>
            <p className="text-sm text-ink-2">
              {grant
                ? 'Esta persona podrá gestionar todas las tiendas, pedidos y pagos de MAYAMI.'
                : 'Esta persona perderá el acceso de administración de MAYAMI. Conservará su cuenta y los permisos que tenga en sus tiendas.'}
            </p>
            {account.blocked && (
              <Notice tone="warning">Esta cuenta está bloqueada. Cambiar su acceso no la desbloquea.</Notice>
            )}
          </>
        )}
      </div>
    </Dialog>
  );
}

export function ReviewClosure({
  request: r,
  capable,
  onClose,
  done,
}: {
  request: Deletion;
  capable: boolean;
  onClose: () => void;
  done: (result: ClosureResult | null) => void;
}) {
  const { userId } = useAuth();
  const [notes, setNotes] = useState('');
  const [intent, setIntent] = useState<'close' | 'reject' | null>(null);
  const account = useQuery({
    queryKey: ['account-detail', userId, r.user_id],
    queryFn: () => accountById(r.user_id),
    enabled: !!userId,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnMount: 'always',
  });
  const confirmClose = intent === 'close';
  const ready =
    !!userId &&
    !!intent &&
    account.isSuccess &&
    !account.isFetching &&
    ['requested', 'in_review'].includes(r.status) &&
    (confirmClose ? capable : !r.cleanup_state && !!notes.trim());
  const action = usePanelDecision<ClosureResult | null>({
    enabled: ready,
    invalidate: ['deletion-requests', 'account-closure-capability', 'admin-users', 'account-detail'],
    verify: async ({ client }) => {
      const current = await run<Deletion | null>(
        db('account_deletion_requests', client).select('*').eq('id', r.id).maybeSingle(),
      );
      if (!sameRequest(r, current)) return false;
      const person = await accountById(r.user_id, client);
      if (account.data ? !sameAccount(account.data, person) : !!person) return false;
      return !confirmClose || (await rpc<boolean>('account_closure_capabilities', undefined, client)) === true;
    },
    submit: async ({ client, assertCurrent }) => {
      if (!confirmClose) {
        await run(
          client.rpc('process_account_deletion', { p_request_id: r.id, p_approve: false, p_notes: notes.trim() }),
        );
        await assertCurrent();
        const updated = await run<Deletion | null>(
          db('account_deletion_requests', client).select('*').eq('id', r.id).maybeSingle(),
        );
        if (!updated || updated.id !== r.id || updated.user_id !== r.user_id || updated.status !== 'rejected')
          throw new Error('Rechazo sin verificar');
        return null;
      }
      const { data, error } = await client.functions.invoke('account-close', {
        body: { requestId: r.id, notes: notes.trim() || null },
      });
      if (error) throw error;
      return closureResult(data, r.id);
    },
    complete: done,
    staleMessage: 'La solicitud o la cuenta cambió. No se envió la decisión. Vuelve a revisar los datos actuales.',
  });
  const retry = !!r.cleanup_state;
  const active = ['requested', 'in_review'].includes(r.status);
  const closeLabel = retry ? 'Reintentar cierre' : 'Procesar cierre';
  return (
    <Dialog
      open
      busy={action.pending}
      onClose={onClose}
      title={intent ? (confirmClose ? closeLabel : 'Rechazar solicitud') : 'Solicitud de eliminación'}
      footer={
        action.issue || !active || !account.isSuccess ? (
          <Button variant="secondary" onClick={onClose}>
            Volver a la lista
          </Button>
        ) : !intent ? (
          <>
            {!retry && (
              <Button className="basis-auto!" variant="secondary" onClick={() => setIntent('reject')}>
                Rechazar
              </Button>
            )}
            <Button className="basis-auto!" disabled={!capable} onClick={() => setIntent('close')}>
              {closeLabel}
            </Button>
          </>
        ) : (
          <>
            <Button
              variant="secondary"
              disabled={action.pending}
              onClick={() => {
                setIntent(null);
                setNotes('');
              }}
            >
              Volver
            </Button>
            <Button
              className="basis-auto!"
              variant={confirmClose ? 'danger' : 'primary'}
              disabled={!ready}
              loading={action.pending}
              onClick={action.confirm}
            >
              {confirmClose ? 'Confirmar cierre' : 'Confirmar rechazo'}
            </Button>
          </>
        )
      }
    >
      <div className="grid min-w-0 gap-3 text-sm wrap-anywhere">
        <Identity account={account.data} id={r.user_id} />
        <p>
          <Badge>{closureLabel(r.status, r.cleanup_state)}</Badge>{' '}
          <span className="text-xs text-ink-3">{date(r.requested_at)}</span>
        </p>
        {account.isPending ? (
          <p role="status">Consultando cuenta…</p>
        ) : account.isError ? (
          <ErrorBox error={account.error} onRetry={() => account.refetch()} />
        ) : !account.data ? (
          <Notice tone="warning">No se encontró el perfil. Revisa el identificador de la cuenta.</Notice>
        ) : null}
        {action.issue ? (
          <Notice tone="danger">{action.issue}</Notice>
        ) : (
          <>
            {confirmClose && (
              <Notice tone="danger" title="No se puede deshacer">
                Se bloqueará el acceso y se procesará la eliminación de los datos personales. El cierre solo figura como
                verificado cuando todas las comprobaciones terminan.
              </Notice>
            )}
            {intent && (
              <Field
                label={confirmClose ? 'Nota interna (opcional)' : 'Motivo para el usuario'}
                hint={!confirmClose ? 'La persona podrá leer este motivo.' : undefined}
              >
                <Textarea disabled={action.pending} value={notes} onChange={(e) => setNotes(e.target.value)} />
              </Field>
            )}
            {!capable && active && (
              <Notice tone="info">El cierre verificable no está disponible en este momento.</Notice>
            )}
            <div>
              <p className="font-semibold">Motivo de la solicitud</p>
              <p className="mt-1 whitespace-pre-wrap text-ink-2">{r.reason || 'Sin motivo indicado'}</p>
            </div>
            {!intent && r.notes && (
              <div>
                <p className="font-semibold">{r.status === 'rejected' ? 'Motivo del rechazo' : 'Nota interna'}</p>
                <p className="whitespace-pre-wrap text-ink-2">{r.notes}</p>
              </div>
            )}
            {!intent && r.processed_at && (
              <span className="text-xs text-ink-3">Revisada el {dateTime(r.processed_at)}</span>
            )}
          </>
        )}
      </div>
    </Dialog>
  );
}

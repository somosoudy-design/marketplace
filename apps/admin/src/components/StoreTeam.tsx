'use client';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Button, Dialog, ErrorBox, Field, Input, Loading, Notice, Select } from './ui';
import { Pagination } from './Pagination';
import { useAuth } from '@/lib/auth';
import { useToast } from './toast';
import { useProfiles } from '@/lib/hooks';
import { koraForActor, db, run } from '@/lib/kora';
import {
  accountName,
  accountByEmail,
  accountById,
  sameAccount,
  pageSize,
  type PanelAccount,
} from '@/lib/account-review';
import {
  assignMember,
  directoryUpdates,
  emailOk,
  readTeam,
  roleName,
  type TeamMember,
  type TeamRole,
  type TeamStore,
} from '@/lib/store-admin';
import { usePanelDecision } from '@/lib/panel-decision';

type Choice = { email: string; role: TeamRole } | { remove: TeamMember };
type Review = { choice: Choice; members: TeamMember[] };
export function StoreTeam({
  store,
  onClose,
  initialEmail = '',
}: {
  store: TeamStore;
  onClose: () => void;
  initialEmail?: string;
}) {
  const [email, setEmail] = useState(initialEmail);
  const [role, setRole] = useState<TeamRole>(initialEmail ? 'owner' : 'staff');
  const [page, setPage] = useState(0);
  const [review, setReview] = useState<Review | null>(null);
  const { userId } = useAuth();
  const team = useQuery({
    queryKey: ['store-team', userId, store.id],
    enabled: !!userId,
    queryFn: async ({ signal }) => readTeam(await koraForActor(userId!), store, signal),
    refetchOnMount: 'always',
  });
  const list = (team.data ?? []).slice(page * pageSize, (page + 1) * pageSize);
  const name = useProfiles(list.map((m) => m.user_id));
  if (review) return <ReviewPerson store={store} review={review} onClose={onClose} back={() => setReview(null)} />;
  const ready = !!team.data && team.isSuccess && !team.isFetching;
  const problem = !!email.trim() && !emailOk(email);
  return (
    <Dialog
      open
      title={'Equipo de ' + store.name}
      onClose={onClose}
      footer={
        team.isSuccess && (
          <Button disabled={!ready || !emailOk(email)} form="team-add" type="submit">
            Revisar acceso
          </Button>
        )
      }
    >
      <div className="flex min-w-0 flex-col gap-4">
        {team.isPending ? (
          <Loading />
        ) : team.isError ? (
          <ErrorBox error={team.error} onRetry={() => team.refetch()} />
        ) : (
          <>
            <form
              id="team-add"
              className="grid min-w-0 grid-cols-1 gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!ready || !emailOk(email)) return;
                setReview({ choice: { email: email.trim(), role }, members: team.data });
              }}
              noValidate
            >
              <Field
                label="Correo de la cuenta"
                error={problem ? 'Escribe un correo válido.' : null}
                hint="Debe tener una cuenta de MAYAMI."
              >
                <Input
                  type="email"
                  autoComplete="off"
                  value={email}
                  maxLength={254}
                  placeholder="nombre@ejemplo.com"
                  onChange={(e) => setEmail(e.target.value)}
                />
              </Field>
              <Field label="Rol en esta tienda">
                <Select value={role} onChange={(e) => setRole(e.target.value as TeamRole)}>
                  <option value="staff">Equipo</option>
                  <option value="owner">Dueño</option>
                </Select>
              </Field>
            </form>
            <div className="min-w-0 border-t border-line pt-3">
              <h3 className="mb-1 text-[13px] font-semibold text-ink-2">Personas con acceso ({team.data.length})</h3>
              {list.length ? (
                <ul className="divide-y divide-line">
                  {list.map((m) => (
                    <li
                      key={m.user_id}
                      className="flex min-w-0 items-center justify-between gap-1 py-2.5 text-sm wrap-anywhere"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold">
                          {name(m.user_id)}
                          {m.user_id === userId ? ' (tú)' : ''}
                        </p>
                        <p className="text-xs text-ink-3">
                          {roleName(m.role)} · …{m.user_id.slice(-8)}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={!ready}
                        className="shrink-0 px-2 text-danger"
                        aria-label={'Quitar a ' + name(m.user_id) + ' · ' + m.user_id.slice(-8)}
                        onClick={() => setReview({ choice: { remove: m }, members: team.data })}
                      >
                        Quitar
                      </Button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="py-2 text-sm text-ink-3">Sin personas en esta página.</p>
              )}
              <Pagination
                page={page}
                more={team.data.length > (page + 1) * pageSize}
                change={setPage}
                label="equipo"
                busy={!ready}
              />
            </div>
          </>
        )}
      </div>
    </Dialog>
  );
}
function ReviewPerson({
  review,
  store,
  onClose,
  back,
}: {
  review: Review;
  store: TeamStore;
  onClose: () => void;
  back: () => void;
}) {
  const { userId } = useAuth();
  const toast = useToast();
  const { choice, members } = review;
  const remove = 'remove' in choice;
  const subject = useQuery({
    queryKey: ['person-review', userId, store.id, remove ? choice.remove.user_id : choice.email],
    queryFn: async () => {
      const bound = await koraForActor(userId!);
      const result = remove
        ? await accountById(choice.remove.user_id, bound.client)
        : await accountByEmail(choice.email, bound.client);
      await bound.assertCurrent();
      return result;
    },
    enabled: !!userId,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnMount: 'always',
    gcTime: 0,
  });
  if (subject.isError || !subject.data || subject.isFetching)
    return (
      <Dialog
        open
        onClose={onClose}
        title="Revisar acceso"
        footer={
          <Button variant="secondary" onClick={back}>
            Volver al equipo
          </Button>
        }
      >
        {subject.isError ? (
          <ErrorBox error={subject.error} onRetry={() => subject.refetch()} />
        ) : subject.isPending || subject.isFetching ? (
          <Loading />
        ) : (
          <Notice tone="warning">
            {remove
              ? 'No encontramos la cuenta. Actualiza el equipo.'
              : 'No encontramos una cuenta con ese correo. Revisa la dirección o pide a la persona que se registre.'}
          </Notice>
        )}
      </Dialog>
    );
  return (
    <ConfirmPerson
      store={store}
      person={subject.data}
      members={members}
      nextRole={remove ? null : choice.role}
      onClose={onClose}
      back={back}
      done={() => {
        toast.ok(remove ? 'Acceso retirado de esta tienda' : 'Acceso al equipo actualizado');
        onClose();
      }}
    />
  );
}
function ConfirmPerson({
  store,
  person,
  members,
  nextRole,
  onClose,
  back,
  done,
}: {
  store: TeamStore;
  person: PanelAccount;
  members: TeamMember[];
  nextRole: TeamRole | null;
  onClose: () => void;
  back: () => void;
  done: () => void;
}) {
  const current = members.find((m) => m.user_id === person.id);
  const unchanged = nextRole === current?.role;
  const ownerCount = members.filter((m) => m.role === 'owner').length;
  const lastOwner = current?.role === 'owner' && nextRole !== 'owner' && ownerCount === 1;
  const valid = nextRole ? !!person.email && !unchanged : !!current;
  const action = usePanelDecision({
    enabled: valid,
    invalidate: directoryUpdates,
    verify: async (bound) => {
      const [who, team, row] = await Promise.all([
        nextRole ? accountByEmail(person.email!, bound.client) : accountById(person.id, bound.client),
        readTeam(bound, store),
        run<TeamStore | null>(db('stores', bound.client).select('id,name,slug').eq('id', store.id).maybeSingle()),
      ]);
      const role = team.find((m) => m.user_id === person.id)?.role;
      return (
        sameAccount(person, who) &&
        role === current?.role &&
        row?.id === store.id &&
        row.slug === store.slug &&
        row.name === store.name &&
        team.filter((m) => m.role === 'owner').length === ownerCount
      );
    },
    submit: async (bound) => {
      if (nextRole) return assignMember(bound, store, person, nextRole);
      const result = await run<TeamMember | null>(
        db('store_members', bound.client)
          .delete()
          .eq('store_id', store.id)
          .eq('user_id', person.id)
          .eq('role', current!.role)
          .select('store_id,user_id,role')
          .maybeSingle(),
      );
      if (!result || result.user_id !== person.id || result.store_id !== store.id || result.role !== current!.role)
        throw new Error('Actualiza el equipo.');
    },
    complete: done,
    staleMessage: 'El equipo, la tienda o la cuenta cambió. No se envió la operación. Vuelve a revisar el equipo.',
  });
  const label = nextRole ? (current ? 'Cambiar rol' : 'Agregar al equipo') : 'Quitar acceso';
  return (
    <Dialog
      open
      busy={action.pending}
      title={unchanged ? 'Ya tiene este acceso' : label}
      onClose={onClose}
      footer={
        action.issue ? (
          <Button onClick={onClose}>Volver a las tiendas</Button>
        ) : (
          <>
            <Button variant="secondary" disabled={action.pending} className="basis-auto!" onClick={back}>
              Volver
            </Button>
            {valid && (
              <Button
                variant={nextRole && !lastOwner ? 'primary' : 'danger'}
                className="basis-auto!"
                loading={action.pending}
                onClick={action.confirm}
              >
                {label}
              </Button>
            )}
          </>
        )
      }
    >
      <div className="grid min-w-0 gap-3 text-sm wrap-anywhere">
        <div className="rounded-xl border border-line bg-sunken p-3">
          <p className="font-semibold">{accountName(person)}</p>
          {person.email && person.full_name && <p>{person.email}</p>}
          <p className="mt-1 text-xs text-ink-3">ID {person.id}</p>
        </div>
        <div>
          <p className="font-semibold">{store.name}</p>
          <p className="mt-1 text-ink-2">
            {unchanged
              ? 'Ya forma parte del equipo con el rol de ' + roleName(nextRole!) + '.'
              : nextRole
                ? current
                  ? 'De ' + roleName(current.role) + ' a ' + roleName(nextRole) + '.'
                  : 'Nuevo rol de ' + roleName(nextRole) + '.'
                : 'Se retirará su acceso de ' + roleName(current!.role) + ' solo en esta tienda.'}
          </p>
        </div>
        {action.issue ? (
          <Notice tone="danger">{action.issue}</Notice>
        ) : lastOwner ? (
          <Notice tone="warning">
            Esta tienda se quedará sin dueño. Puedes asignar a otra persona antes de continuar.
          </Notice>
        ) : person.blocked && nextRole ? (
          <Notice tone="warning">La cuenta está bloqueada. Este cambio no la desbloquea.</Notice>
        ) : null}
      </div>
    </Dialog>
  );
}

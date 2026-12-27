'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2 } from 'lucide-react';
import { Dialog, Button, Field, Notice, Input, Select, ErrorBox, Loading } from './ui';
import { useAuth } from '@/lib/auth';
import { db, run, koraForActor } from '@/lib/kora';
import { usePanelDecision } from '@/lib/panel-decision';
import { accountByEmail, accountName, sameAccount, type PanelAccount } from '@/lib/account-review';
import {
  directoryUpdates,
  address,
  addressProblem,
  emailOk,
  assignMember,
  readTeam,
  type TeamStore,
} from '@/lib/store-admin';

type Details = {
  name: string;
  slug: string;
  kind: 'seller' | 'platform';
  tagline: string;
  email: string;
  owner: string;
};
type Props = {
  onClose: () => void;
  showTeam: (store: TeamStore, email: string) => void;
  showStore: (slug: string) => void;
};
type Created = { store: TeamStore; pendingOwner: boolean };

export function CreateStore(props: Props) {
  const [f, setF] = useState<Details>({ name: '', slug: '', kind: 'seller', tagline: '', email: '', owner: '' });
  const [review, setReview] = useState<Details | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [created, setCreated] = useState<Created | null>(null);
  const slug = address(f.slug.trim() || f.name);
  const problems = {
    name:
      [...f.name.trim()].length < 2 || [...f.name.trim()].length > 60
        ? 'Escribe un nombre de 2 a 60 caracteres.'
        : null,
    slug: addressProblem(slug),
    tagline: [...f.tagline.trim()].length > 90 ? 'La frase admite hasta 90 caracteres.' : null,
    email: f.email.trim() && !emailOk(f.email) ? 'Revisa el correo de contacto.' : null,
    owner: f.owner.trim() && !emailOk(f.owner) ? 'Revisa el correo del dueño.' : null,
  };
  if (created)
    return (
      <Dialog
        open
        onClose={props.onClose}
        title="Tienda creada"
        footer={
          <>
            {created.pendingOwner && (
              <Button
                variant="secondary"
                className="basis-auto!"
                onClick={() => props.showTeam(created.store, f.owner.trim())}
              >
                Revisar equipo
              </Button>
            )}
            <Button className="basis-auto!" onClick={() => props.showStore(created.store.slug)}>
              Ver tienda
            </Button>
          </>
        }
      >
        <div className="grid gap-3 text-sm wrap-anywhere">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={20} className="shrink-0 text-success" aria-hidden />
            <b>{created.store.name}</b>
          </div>
          <p>La tienda está pendiente de aprobación. Todavía no es visible para los compradores.</p>
          {created.pendingOwner ? (
            <Notice tone="warning" title="Revisa el acceso del dueño">
              No pudimos comprobar la asignación de {f.owner.trim()}. Consulta el equipo antes de volver a asignarla. La
              tienda ya está creada.
            </Notice>
          ) : f.owner.trim() ? (
            <p>Dueño confirmado · {f.owner.trim()}</p>
          ) : null}
        </div>
      </Dialog>
    );
  if (review)
    return <ReviewStore draft={review} back={() => setReview(null)} done={setCreated} onClose={props.onClose} />;
  return (
    <Dialog
      open
      onClose={props.onClose}
      title="Nueva tienda"
      footer={
        <Button form="create-shop" type="submit">
          Revisar tienda
        </Button>
      }
    >
      <form
        className="grid min-w-0 grid-cols-1 gap-4"
        id="create-shop"
        noValidate
        autoComplete="off"
        onSubmit={(e) => {
          e.preventDefault();
          setSubmitted(true);
          const field = (Object.keys(problems) as (keyof typeof problems)[]).find((key) => problems[key]);
          if (field) {
            e.currentTarget.querySelector<HTMLInputElement>('input[name="' + field + '"]')?.focus();
            return;
          }
          setReview({
            name: f.name.trim(),
            slug,
            kind: f.kind,
            tagline: f.tagline.trim(),
            email: f.email.trim(),
            owner: f.owner.trim(),
          });
        }}
      >
        <Field label="Nombre de la tienda" error={submitted ? problems.name : null}>
          <Input name="name" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        </Field>
        <Field
          label="Dirección web"
          error={submitted ? problems.slug : null}
          hint={
            slug ? (
              <span className="block wrap-anywhere">mayami.app/tienda/{slug}</span>
            ) : (
              'Se genera a partir del nombre.'
            )
          }
        >
          <Input
            name="slug"
            spellCheck={false}
            autoCapitalize="none"
            value={f.slug}
            onChange={(e) => setF({ ...f, slug: e.target.value })}
            placeholder={address(f.name) || 'nombre-de-tienda'}
          />
        </Field>
        <Field label="Tipo de tienda">
          <Select value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value as Details['kind'] })}>
            <option value="seller">Vendedor externo</option>
            <option value="platform">Propia de MAYAMI</option>
          </Select>
        </Field>
        <Field
          label="Correo del dueño (opcional)"
          hint="Debe tener una cuenta de MAYAMI. También puedes asignarlo después."
          error={submitted ? problems.owner : null}
        >
          <Input
            type="email"
            name="owner"
            maxLength={254}
            value={f.owner}
            onChange={(e) => setF({ ...f, owner: e.target.value })}
          />
        </Field>
        <details
          className="min-w-0 rounded-xl border border-line px-3"
          open={(submitted && (!!problems.tagline || !!problems.email)) || undefined}
        >
          <summary className="cursor-pointer py-3 text-sm font-semibold text-brand">Frase y correo de contacto</summary>
          <div className="grid min-w-0 grid-cols-1 gap-3 pb-4">
            <Field label="Frase corta" error={submitted ? problems.tagline : null} hint="Hasta 90 caracteres.">
              <Input name="tagline" value={f.tagline} onChange={(e) => setF({ ...f, tagline: e.target.value })} />
            </Field>
            <Field label="Correo de contacto" error={submitted ? problems.email : null}>
              <Input
                name="email"
                type="email"
                maxLength={254}
                value={f.email}
                onChange={(e) => setF({ ...f, email: e.target.value })}
              />
            </Field>
          </div>
        </details>
      </form>
    </Dialog>
  );
}

function ReviewStore({
  draft,
  done,
  back,
  onClose,
}: {
  draft: Details;
  done: (created: Created) => void;
  back: () => void;
  onClose: () => void;
}) {
  const { userId } = useAuth();
  const review = useQuery({
    queryKey: ['verify-shop', userId, draft.slug, draft.owner],
    queryFn: async () => {
      const bound = await koraForActor(userId!);
      const [row, person] = await Promise.all([
        run<{ id: string } | null>(db('stores', bound.client).select('id').eq('slug', draft.slug).maybeSingle()),
        draft.owner ? accountByEmail(draft.owner, bound.client) : null,
      ]);
      await bound.assertCurrent();
      return { exists: !!row, person };
    },
    enabled: !!userId,
    retry: false,
    refetchOnMount: 'always',
    refetchOnWindowFocus: false,
    gcTime: 0,
  });
  if (review.isError || !review.data || review.isFetching || review.data.exists || (draft.owner && !review.data.person))
    return (
      <Dialog
        open
        onClose={onClose}
        title="Revisar tienda"
        footer={
          <Button variant="secondary" onClick={back}>
            Volver al formulario
          </Button>
        }
      >
        {review.isError ? (
          <ErrorBox error={review.error} onRetry={() => review.refetch()} />
        ) : review.isPending || review.isFetching ? (
          <Loading />
        ) : (
          <Notice tone="warning">
            {review.data?.exists
              ? 'Esta dirección ya corresponde a otra tienda. Elige una distinta o consulta la tienda existente.'
              : 'No encontramos una cuenta con ese correo. Revisa el correo del dueño o deja ese campo vacío para asignarlo después.'}
          </Notice>
        )}
      </Dialog>
    );
  return <CreateDecision draft={draft} owner={review.data.person} back={back} done={done} onClose={onClose} />;
}

function CreateDecision({
  draft,
  owner,
  done,
  back,
  onClose,
}: {
  draft: Details;
  owner: PanelAccount | null;
  done: (c: Created) => void;
  back: () => void;
  onClose: () => void;
}) {
  const action = usePanelDecision<Created>({
    enabled: !draft.owner || !!owner,
    invalidate: directoryUpdates,
    verify: async ({ client }) => {
      const existing = await run<{ id: string } | null>(
        db('stores', client).select('id').eq('slug', draft.slug).maybeSingle(),
      );
      return !existing && (!owner || sameAccount(owner, await accountByEmail(draft.owner, client)));
    },
    submit: async (bound) => {
      const id = crypto.randomUUID();
      const data = {
        id,
        slug: draft.slug,
        name: draft.name,
        kind: draft.kind,
        tagline: draft.tagline || null,
        contact_email: draft.email || null,
        status: 'pending' as const,
      };
      const fields = 'id,slug,name,status,kind,tagline,contact_email';
      const matches = (r: typeof data | null) =>
        r &&
        r.id === data.id &&
        r.slug === data.slug &&
        r.status === data.status &&
        r.kind === data.kind &&
        r.name === data.name &&
        r.tagline === data.tagline &&
        r.contact_email === data.contact_email;
      let saved: typeof data | null;
      try {
        saved = await run<typeof data | null>(db('stores', bound.client).insert(data).select(fields).maybeSingle());
      } catch {
        saved = null;
      }
      // The new UUID identifies only this attempt. Never repeat the insert and
      // never attach someone to a different store with a coincidentally equal slug.
      if (!matches(saved)) {
        await bound.assertCurrent();
        saved = await run<typeof data | null>(db('stores', bound.client).select(fields).eq('id', id).maybeSingle());
        if (!matches(saved)) throw new Error('No pudimos comprobar el alta.');
      }
      const store = { id, name: draft.name, slug: draft.slug };
      if (owner)
        try {
          await bound.assertCurrent();
          const [account, team] = await Promise.all([
            accountByEmail(draft.owner, bound.client),
            readTeam(bound, store),
          ]);
          if (!sameAccount(owner, account) || team.length > 0) return { store, pendingOwner: true };
          await assignMember(bound, store, owner, 'owner');
        } catch {
          return { store, pendingOwner: true };
        }
      return { store, pendingOwner: false };
    },
    complete: done,
    staleMessage: 'La cuenta cambió o la dirección ya existe. No se creó otra tienda. Revisa los datos.',
  });
  return (
    <Dialog
      open
      onClose={onClose}
      busy={action.pending}
      title="Revisar tienda"
      footer={
        action.issue ? (
          <Button onClick={onClose}>Volver a las tiendas</Button>
        ) : (
          <>
            <Button variant="secondary" disabled={action.pending} onClick={back}>
              Editar
            </Button>
            <Button onClick={action.confirm} loading={action.pending}>
              Crear tienda
            </Button>
          </>
        )
      }
    >
      <div className="grid min-w-0 gap-3 text-sm wrap-anywhere">
        <div>
          <p className="font-display text-lg font-semibold">{draft.name}</p>
          <p className="text-ink-2">{draft.kind === 'seller' ? 'Vendedor externo' : 'Tienda propia de MAYAMI'}</p>
          <p className="mt-1 text-[13px] text-brand">mayami.app/tienda/{draft.slug}</p>
        </div>
        {draft.tagline && <p>{draft.tagline}</p>}
        {draft.email && <p>Contacto · {draft.email}</p>}
        {owner ? (
          <div className="rounded-xl border border-line bg-sunken p-3">
            <p className="text-xs text-ink-2">Acceso de dueño</p>
            <p className="font-semibold">{accountName(owner)}</p>
            {owner.full_name && <p>{owner.email}</p>}
            {owner.blocked && <p className="text-danger">La cuenta está bloqueada.</p>}
          </div>
        ) : (
          <p>Sin dueño asignado. Podrás agregarlo en Equipo.</p>
        )}
        {action.issue ? (
          <Notice tone="danger">{action.issue}</Notice>
        ) : (
          <Notice tone="info">Se creará como pendiente. Podrás activar la tienda después de revisar su perfil.</Notice>
        )}
      </div>
    </Dialog>
  );
}

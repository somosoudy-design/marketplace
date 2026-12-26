'use client';
import { storeAccents } from '@kora/design-tokens';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, ImagePlus, Check } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useToast } from '@/components/toast';
import { Badge, Button, Card, Field, Input, PageHeader, Select, Textarea, cx } from '@/components/ui';
import { publicStorePath } from '@kora/core';
import { useAuth } from '@/lib/auth';
import { ugcOwner } from '@/lib/ugc-owner';
import { koraForActor, run, storeImage } from '@/lib/kora';
import type { StoreRow } from '@/lib/store';

import { useUnsavedDraft } from './DraftBoundary';
import {
  accents,
  labels,
  profileFields,
  profilePatch,
  compareProfile,
  type Picture,
  type Editable,
  type ProfileChoice,
  type ProfileFields,
} from '@/lib/store-profile';

const profileSections = [
  ['profile-info', 'Datos'],
  ['profile-shipping', 'Envíos y posventa'],
  ['profile-images', 'Fotos y color'],
  ['profile-status', 'Estado'],
] as const;
function focusCard(id: string) {
  const target = document.getElementById(id);
  if (!target) return;
  const heading = target.querySelector('h2') ?? target;
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
  target.scrollIntoView({ block: 'start' });
}
type FileEntry = { file: File; url: string };
type Uploads = Partial<Record<Picture, FileEntry>>;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STATUS: Record<StoreRow['status'], { label: string; tone: 'success' | 'warning' | 'danger' }> = {
  active: { label: 'Activa', tone: 'success' },
  pending: { label: 'En revisión', tone: 'warning' },
  suspended: { label: 'Suspendida', tone: 'danger' },
};

export function StoreProfileForm({ store: s }: { store: StoreRow }) {
  const qc = useQueryClient();
  const { userId } = useAuth();
  const owner = ugcOwner.snapshot();
  const toast = useToast();

  const [base, setBase] = useState(s);
  const [f, setF] = useState(() => profileFields(s));
  const [files, setFiles] = useState<Uploads>({});
  const [remote, setRemote] = useState<StoreRow | null>(null);
  const [choices, setChoices] = useState<ProfileChoice>({});
  const urls = useRef(new Set<string>());
  const form = useRef<HTMLFormElement>(null);
  const comparison = useRef<HTMLDivElement>(null);
  const changed = Object.keys(profilePatch(base, f)).length > 0 || !!files.logo || !!files.cover;
  useUnsavedDraft(changed);
  const previews = {
    cover: files.cover?.url ?? storeImage(base.cover_path),
    logo: files.logo?.url ?? storeImage(base.logo_path),
  };
  const errors = {
    name: f.name.trim().length < 2 || f.name.trim().length > 60 ? 'Escribe un nombre de 2 a 60 caracteres.' : null,
    contact_email:
      f.contact_email.trim() && !EMAIL.test(f.contact_email.trim())
        ? 'Revisa el correo, por ejemplo tienda@ejemplo.com.'
        : null,
  };
  useEffect(() => {
    const current = urls.current;
    return () => {
      for (const url of current) URL.revokeObjectURL(url);
      current.clear();
    };
  }, []);
  useEffect(() => {
    if (remote) comparison.current?.focus();
  }, [remote]);
  const revoke = (k: Picture) => {
    const url = files[k]?.url;
    if (url) {
      urls.current.delete(url);
      URL.revokeObjectURL(url);
    }
  };
  const removeFiles = (keys: Picture[]) => {
    const next = { ...files };
    for (const k of keys) {
      revoke(k);
      delete next[k];
    }
    setFiles(next);
  };
  const pick = (k: Picture) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || !file.size || file.size > 5 * 1024 * 1024)
      return toast.error(new Error('Elige una foto JPG, PNG o WebP de hasta 5 MB.'));
    const url = URL.createObjectURL(file);
    urls.current.add(url);
    revoke(k);
    setFiles((x) => ({ ...x, [k]: { file, url } }));
  };

  const save = useMutation({
    mutationFn: async () => {
      if (!changed || remote || !base.updated_at || base.id !== s.id)
        throw new Error('Vuelve a consultar la tienda antes de guardar.');
      if (errors.name || errors.contact_email) throw new Error('Revisa los campos marcados.');
      if (!userId || owner !== ugcOwner.snapshot()) throw new Error('Tu sesión cambió. Vuelve a abrir el perfil.');
      const { client, assertCurrent } = await koraForActor(userId);
      const checkActor = async () => {
        await assertCurrent();
        if (ugcOwner.snapshot() !== owner) throw new Error('Tu sesión cambió. Vuelve a abrir el perfil.');
      };

      const latest = async () => {
        await checkActor();
        const row = await run<StoreRow | null>(client.from('stores').select('*').eq('id', s.id).maybeSingle());
        await checkActor();
        if (!row?.updated_at || row.id !== s.id)
          throw new Error('No pudimos consultar el perfil actual. Inténtalo de nuevo.');
        return row;
      };
      const paths: Partial<Record<'logo_path' | 'cover_path', string>> = {};
      if (files.cover || files.logo) {
        const original = await latest();
        if (original.updated_at !== base.updated_at) return { kind: 'changed' as const, row: original };
      }
      for (const k of ['logo', 'cover'] as const) {
        const file = files[k]?.file;
        if (!file) continue;
        const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
        const path = `${s.id}/${k}-${crypto.randomUUID()}.${ext}`;
        const bytes = await file.arrayBuffer();
        await checkActor();
        const { error } = await client.storage
          .from('stores')
          .upload(path, bytes, { contentType: file.type, upsert: false });
        if (error)
          throw new Error(
            'No se pudo subir ' + (k === 'cover' ? 'la portada.' : 'el logo.') + ' Conservamos los cambios.',
          );
        paths[`${k}_path`] = path;
      }
      await checkActor();
      const row = await run<StoreRow | null>(
        client
          .from('stores')
          .update({ ...profilePatch(base, f), ...paths })
          .eq('id', s.id)
          .eq('updated_at', base.updated_at)
          .select('*')
          .maybeSingle(),
      );
      await checkActor();
      if (!row) {
        const current = await latest();
        if (current.updated_at === base.updated_at)
          throw new Error('No se pudo guardar el perfil. Conservamos los cambios.');
        return { kind: 'changed' as const, row: current };
      }
      if (!row.updated_at || row.id !== s.id) throw new Error('Vuelve a consultar el perfil para confirmar el cambio.');
      return { kind: 'saved' as const, row };
    },
    onSuccess: ({ kind, row }) => {
      if (ugcOwner.snapshot() !== owner) return;
      if (kind === 'changed') {
        setRemote(row);
        setChoices({});
        return;
      }
      setBase(row);
      setF(profileFields(row));
      removeFiles(['cover', 'logo']);
      void qc.invalidateQueries({ queryKey: ['my-stores'] });
      void qc.invalidateQueries({ queryKey: ['admin-store-profile', userId, s.id] });
      void qc.invalidateQueries({ queryKey: ['admin-stores'] });
      toast.ok('Perfil actualizado.');
    },
    onError: (error) => {
      if (ugcOwner.snapshot() === owner) toast.error(error);
    },
  });

  const resolved = remote ? compareProfile(base, f, files, remote, choices) : null;
  const busy = save.isPending || !!remote;
  return (
    <>
      <PageHeader
        title="Perfil de la tienda"
        eyebrow={s.name}
        actions={
          s.status === 'active' && (
            <a
              href={'https://mayami.app' + publicStorePath(s)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-line bg-surface px-4 text-sm font-semibold text-brand"
            >
              Ver tienda pública <ArrowUpRight size={16} aria-hidden />
              <span className="sr-only"> en otra pestaña</span>
            </a>
          )
        }
      />
      {remote && resolved && (
        <div className="profile-conflict" tabIndex={-1} ref={comparison}>
          <Card title="El perfil cambió mientras editabas">
            <p className="mb-3 text-sm">
              Tu borrador sigue aquí. Los cambios de otras personas se conservarán en los campos que dejaste intactos.
            </p>
            {resolved.conflicts.length ? (
              resolved.conflicts.map((key) => (
                <ProfileDifference
                  key={key}
                  field={key}
                  current={remote}
                  draft={f}
                  previews={previews}
                  value={choices[key]}
                  choose={(value) => setChoices({ ...choices, [key]: value })}
                />
              ))
            ) : (
              <p className="mb-3 text-sm font-semibold">
                {resolved.changed.length
                  ? 'Se actualizaron ' + resolved.changed.map((key) => labels[key].toLowerCase()).join(', ') + '.'
                  : 'Cambió otra parte de la tienda.'}
              </p>
            )}
            <Button
              disabled={!resolved.ready}
              onClick={() => {
                setBase(remote);
                setF(resolved.next);
                removeFiles(resolved.discard);
                setRemote(null);
                setChoices({});
                requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('input:not([disabled])')?.focus());
              }}
            >
              Continuar editando
            </Button>
            <p className="mt-2 text-sm text-ink-2">Revisa el perfil antes de volver a guardar.</p>
          </Card>
        </div>
      )}
      <form
        className="profile-editor"
        ref={form}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (!changed || busy) return;
          if (errors.name || errors.contact_email) {
            form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
            return;
          }
          save.mutate();
        }}
      >
        <div className="product-tools">
          <div className="product-tools-row">
            <div className="product-jump-select profile-pick">
              <Select value="" aria-label="Ir a sección del perfil" onChange={(e) => focusCard(e.currentTarget.value)}>
                <option value="" disabled>
                  Sección
                </option>
                {profileSections.map(([key, title]) => (
                  <option value={key} key={key}>
                    {title}
                  </option>
                ))}
              </Select>
            </div>
            <nav className="product-jumps" aria-label="Secciones del perfil">
              {profileSections.map(([key, title]) => (
                <button type="button" key={key} onClick={() => focusCard(key)}>
                  {title}
                </button>
              ))}
            </nav>
            <Button className="product-save" type="submit" disabled={!changed || busy} loading={save.isPending}>
              Guardar perfil
            </Button>
          </div>
          {changed || remote ? (
            <span className="product-draft" role="status">
              <span aria-hidden />
              {save.isPending ? 'Guardando…' : remote ? 'Revisa los cambios' : 'Cambios sin guardar'}
            </span>
          ) : null}
        </div>
        <fieldset className="profile-sections" disabled={busy}>
          <div className="profile-fields">
            <Card id="profile-info" title="Datos de la tienda">
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Nombre" error={errors.name}>
                  <Input value={f.name} maxLength={60} onChange={(e) => setF({ ...f, name: e.target.value })} />
                </Field>
                <Field
                  label="Correo de contacto"
                  error={errors.contact_email}
                  hint="Visible para compradores con pedidos en tu tienda."
                >
                  <Input
                    type="email"
                    value={f.contact_email}
                    onChange={(e) => setF({ ...f, contact_email: e.target.value })}
                  />
                </Field>
                <Field label="Frase corta" hint={`${f.tagline.length}/90`} className="md:col-span-2">
                  <Input
                    value={f.tagline}
                    maxLength={90}
                    onChange={(e) => setF({ ...f, tagline: e.target.value })}
                    placeholder="Qué ofrece tu tienda"
                  />
                </Field>
                <Field label="Descripción" hint={`${f.description.length}/2000`} className="md:col-span-2">
                  <Textarea
                    rows={4}
                    maxLength={2000}
                    value={f.description}
                    onChange={(e) => setF({ ...f, description: e.target.value })}
                  />
                </Field>
              </div>
            </Card>
            <Card id="profile-shipping" title="Envíos y posventa">
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Información de envío" className="md:col-span-2">
                  <Textarea
                    rows={2}
                    value={f.shipping_info}
                    onChange={(e) => setF({ ...f, shipping_info: e.target.value })}
                    placeholder="Días y métodos de envío"
                  />
                </Field>
                <Field label="Política de cambios y devoluciones">
                  <Textarea rows={3} value={f.returns} onChange={(e) => setF({ ...f, returns: e.target.value })} />
                </Field>
                <Field label="Garantía">
                  <Textarea rows={3} value={f.warranty} onChange={(e) => setF({ ...f, warranty: e.target.value })} />
                </Field>
              </div>
            </Card>
          </div>
          <div className="profile-visual">
            <Card id="profile-images" title="Vista previa" padded={false}>
              <div className="profile-cover" style={{ backgroundColor: storeAccents[f.accent] }}>
                {previews.cover ? (
                  <img
                    src={previews.cover}
                    alt="Portada de la tienda"
                    className="absolute inset-0 size-full object-cover"
                  />
                ) : null}
                <div className="profile-identity">
                  <div
                    className="profile-logo"
                    style={{ background: previews.logo ? 'white' : storeAccents[f.accent] }}
                  >
                    {previews.logo ? (
                      <img src={previews.logo} alt="Logo de la tienda" className="size-full object-contain" />
                    ) : (
                      <span aria-hidden>
                        {Array.from(f.name.trim()).slice(0, 2).join('').toLocaleUpperCase('es') || '·'}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="font-display text-lg font-semibold [overflow-wrap:anywhere]">
                      {f.name.trim() || 'Tu tienda'}
                    </p>
                    {f.tagline.trim() ? <p className="text-sm [overflow-wrap:anywhere]">{f.tagline.trim()}</p> : null}
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 border-t border-line px-4 pt-3">
                {(['logo', 'cover'] as const).map((k) => (
                  <ImageButton key={k} label={k === 'logo' ? 'Cambiar logo' : 'Cambiar portada'} onChange={pick(k)} />
                ))}
                {(['logo', 'cover'] as const)
                  .filter((k) => !!files[k])
                  .map((k) => (
                    <button
                      className="min-h-11 text-sm font-semibold text-brand"
                      type="button"
                      key={k}
                      onClick={() => removeFiles([k])}
                    >
                      Deshacer cambio de {labels[k].toLowerCase()}
                    </button>
                  ))}
              </div>
              <p className="px-4 pt-2 text-[13px] text-ink-2">JPG, PNG o WebP de hasta 5 MB.</p>
              <fieldset className="mt-4 min-w-0 px-4 pb-4">
                <legend className="mb-2 text-sm font-semibold text-ink">Color de acento</legend>
                <div className="flex flex-wrap gap-2">
                  {(Object.keys(accents) as ProfileFields['accent'][]).map((a) => (
                    <label key={a} className={cx('profile-accent', f.accent === a && 'selected')}>
                      <input
                        type="radio"
                        name="accent"
                        value={a}
                        checked={f.accent === a}
                        onChange={() => setF({ ...f, accent: a })}
                        className="sr-only"
                      />
                      <span className="size-4 rounded-full" style={{ backgroundColor: storeAccents[a] }} />
                      {accents[a]}
                      {f.accent === a ? <Check size={13} aria-hidden /> : null}
                    </label>
                  ))}
                </div>
              </fieldset>
            </Card>
          </div>
          <div className="profile-state">
            <Card id="profile-status" title="Estado">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="text-ink-2">Tienda</span>
                <Badge tone={STATUS[s.status].tone}>{STATUS[s.status].label}</Badge>
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="text-ink-2">Enlace público</span>
                <span className="min-w-0 text-right font-mono text-[12.5px] [overflow-wrap:anywhere]">
                  {publicStorePath(s)}
                </span>
              </div>
              {s.rating_count ? (
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="text-ink-2">Valoración</span>
                  <span className="tabular font-semibold">
                    {Number(s.rating_avg).toFixed(1)} · {s.rating_count} opiniones
                  </span>
                </div>
              ) : null}
              <p className="mt-3 text-[12.5px] text-ink-3">El estado y la dirección los gestiona la administración.</p>
            </Card>
          </div>
        </fieldset>
      </form>
    </>
  );
}

function ProfileDifference({
  field,
  current,
  draft,
  previews,
  value,
  choose,
}: {
  field: Editable;
  current: StoreRow;
  draft: ProfileFields;
  previews: Record<Picture, string | null | undefined>;
  value: ProfileChoice[Editable];
  choose: (next: 'current' | 'local') => void;
}) {
  const display = (key: 'current' | 'local') => {
    if (field === 'logo' || field === 'cover') {
      const url = key === 'local' ? previews[field] : storeImage(current[`${field}_path`]);
      return url ? (
        <img src={url} className="h-16 w-24 object-contain" alt={field === 'logo' ? 'Logo' : 'Portada'} />
      ) : (
        'Sin imagen'
      );
    }
    const values = key === 'local' ? draft : profileFields(current);
    return field === 'accent' ? accents[values.accent] : values[field] || 'Vacío';
  };
  return (
    <fieldset className="mb-4 min-w-0">
      <legend className="mb-2 font-semibold">{labels[field]}</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {(['current', 'local'] as const).map((key) => (
          <label
            key={key}
            className="flex cursor-pointer items-start gap-2 rounded-xl border border-line p-3 text-sm [overflow-wrap:anywhere] has-checked:border-brand"
          >
            <input
              className="mt-1"
              type="radio"
              name={'difference-' + field}
              checked={value === key}
              onChange={() => choose(key)}
            />
            <span>
              <b className="block">{key === 'current' ? 'Usar versión actual' : 'Conservar mi cambio'}</b>
              {display(key)}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function ImageButton({
  label,
  onChange,
}: {
  label: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <label className="inline-flex min-h-11 flex-auto cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-line-strong px-2 py-1.5 focus-within:ring-2 focus-within:ring-brand text-[13px] font-semibold text-ink-2 hover:text-ink">
      <ImagePlus size={16} aria-hidden /> {label}
      <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={onChange} />
    </label>
  );
}

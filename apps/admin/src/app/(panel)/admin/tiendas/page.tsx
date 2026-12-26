'use client';
import { STORE_STATUS_LABEL } from '@kora/core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import Link from 'next/link';
import { isOfficialStoreAlias } from '@kora/core';
import { useRef, useState } from 'react';
import { usePanelTab } from '@/lib/panel-filters';
import { useAuth } from '@/lib/auth';
import { useToast } from '@/components/toast';
import { Badge, Button, Card, Dialog, Empty, ErrorBox, Field, Input, Loading, Notice, PageHeader, Select, Table, Td, Thumb } from '@/components/ui';
import { date, storeTone } from '@/lib/format';
import { useProfiles } from '@/lib/hooks';
import { db, koraForActor, rpc, run, storeImage } from '@/lib/kora';

type StoreStatus = 'active' | 'pending' | 'suspended';
const normalize = (value: string) => value.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

type Store = { id: string; slug: string; name: string; tagline: string | null; kind: string; status: StoreStatus; logo_path: string | null; contact_email: string | null; is_demo: boolean; created_at: string; store_members: { user_id: string; role: string }[]; products: { count: number }[] };
type Rule = { id: string; store_id: string | null; category_id: string | null; rate_pct: string; active: boolean; note: string | null };

export default function StoresPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const [creating, setCreating] = useState(false);
  const [team, setTeam] = useState<Store | null>(null);
  const q = useQuery({ queryKey: ['admin-stores'], queryFn: () => run<Store[]>(db('stores').select('*, store_members(user_id, role), products(count)').order('created_at', { ascending: false })) });
  const rules = useQuery({ queryKey: ['commission-rules'], queryFn: () => run<Rule[]>(db('commission_rules').select('*').eq('active', true)) });
  const { userId } = useAuth();
  const [filter, setFilter] = usePanelTab(['all','pending','active','suspended'] as const);
  const [query, setQuery] = useState('');
  const [change, setChange] = useState<{ store: Store; status: StoreStatus; actor: string } | null>(null);
  const lock = useRef(false);
  const setStatus = useMutation({
    mutationFn: async ({ store, status, actor }: NonNullable<typeof change>) => {
      const bound = await koraForActor(actor);
      await bound.assertCurrent();
      const updated = await run<{id:string;status:string} | null>(bound.client.from('stores')
        .update({ status }).eq('id', store.id).eq('status', store.status).select('id,status').maybeSingle());
      await bound.assertCurrent();
      if (updated?.id !== store.id || updated.status !== status) throw new Error('Vuelve a consultar el estado de la tienda.');
    },
    onSuccess: () => {
      toast.ok('Estado de la tienda actualizado');
      setChange(null);
      void qc.invalidateQueries();
    },
    onError: () => { void q.refetch(); },
    onSettled: () => { lock.current = false; },
  });
  const visible = (q.data ?? []).filter(s => (filter === 'all' || s.status === filter) &&
    [s.name, s.slug].some(value => normalize(value).includes(normalize(query))));
  const closeChange = () => {
    if (lock.current) return;
    setChange(null);
    setStatus.reset();
  };
  const commission = (id: string) => rules.data?.find((r) => r.store_id === id && !r.category_id)?.rate_pct;
  const defaultRate = rules.data?.find((r) => !r.store_id && !r.category_id)?.rate_pct;
  return (
    <>
      <PageHeader eyebrow="Plataforma" title="Tiendas y vendedores" description="Revisa cada tienda antes de activarla y gestiona su equipo." actions={<Button icon={Plus} onClick={() => setCreating(true)}>Nueva tienda</Button>} />
      <div className="panel-filters mb-4 flex flex-wrap gap-2">
        <Input aria-label="Buscar tienda" placeholder="Nombre de tienda" type="search" value={query}
          onChange={e => setQuery(e.target.value)} className="min-w-0 flex-1" />
        <Select aria-label="Filtrar tiendas por estado" value={filter} className="w-auto" onChange={e => setFilter(e.target.value as typeof filter)}>
          <option value="all">Todas las tiendas</option>
          <option value="pending">Pendientes</option>
          <option value="active">Activas</option>
          <option value="suspended">Suspendidas</option>
        </Select>
      </div>
      <Card padded={false}>
        {q.isPending ? <Loading /> : q.isError ? <ErrorBox error={q.error} onRetry={() => q.refetch()} /> : !q.data.length ? <Empty title="No hay tiendas" />
          : !visible.length ? <Empty title={filter === 'pending' && !query ? 'No hay tiendas pendientes' : 'Sin coincidencias'}
            action={<Button variant="secondary" onClick={() => { setQuery(''); setFilter('all'); }}>Ver todas las tiendas</Button>} /> : (
          <Table head={['Tienda', 'Tipo', 'Productos', 'Equipo', 'Comisión', 'Alta', 'Estado', '']}>
            {visible.map((s) => (
              <tr key={s.id}>
                <Td><div className="flex items-center gap-3"><Thumb src={storeImage(s.logo_path)} alt={s.name} size={32} /><div><p className="font-semibold"><Link href={'/admin/tiendas/perfil?id=' + encodeURIComponent(s.id)} className="text-brand hover:underline" aria-label={'Configurar tienda ' + s.name}>{s.name}</Link>{s.is_demo ? <Badge tone="editorial" className="ml-2">Demo</Badge> : null}</p><p className="text-[12px] text-ink-3">{s.slug}</p></div></div></Td>
                <Td>{s.kind === 'platform' ? 'Propia' : 'Vendedor'}</Td>
                <Td className="tabular">{s.products?.[0]?.count ?? 0}</Td>
                <Td><button className="font-semibold text-brand" onClick={() => setTeam(s)}>{s.store_members.length} {s.store_members.length === 1 ? 'persona' : 'personas'}</button></Td>
                <Td className="tabular">{s.kind === 'platform' || (commission(s.id) ?? defaultRate) == null ? '—' : `${commission(s.id) ?? defaultRate}%`}{s.kind !== 'platform' && commission(s.id) == null && defaultRate != null ? <span className="text-[12px] text-ink-3"> (general)</span> : null}</Td>
                <Td className="whitespace-nowrap text-ink-3">{date(s.created_at)}</Td>
                <Td><Badge tone={storeTone[s.status]}>{STORE_STATUS_LABEL[s.status]}</Badge></Td>
                <Td className="text-right">
                  <Select aria-label={`Estado de ${s.name}`} value={s.status} disabled={!userId || setStatus.isPending} onChange={e => {
                    const status = e.target.value as StoreStatus;
                    if (userId && status !== s.status) setChange({ store: s, status, actor: userId });
                  }} className="h-8 w-auto text-[13px]">
                    <option value="pending">Pendiente</option><option value="active">Activa</option><option value="suspended">Suspendida</option>
                  </Select>
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
      {change && <Dialog open title="Confirmar estado de tienda" busy={setStatus.isPending} onClose={closeChange} footer={<>
        <Button type="button" variant="secondary" disabled={setStatus.isPending} onClick={closeChange}>Cancelar</Button>
        <Button type="button" variant={change.status === 'active' ? 'primary' : 'danger'} loading={setStatus.isPending}
          disabled={setStatus.isError || change.actor !== userId} onClick={() => {
            if (lock.current || change.actor !== userId) return;
            lock.current = true;
            setStatus.mutate(change);
          }}>{change.status === 'active' ? 'Activar tienda' : change.status === 'suspended' ? 'Suspender tienda' : 'Dejar pendiente'}</Button>
      </>}>
        <p className="font-display text-xl wrap-anywhere">{change.store.name}</p>
        <p className="mt-1 text-sm text-ink-2 wrap-anywhere">/{change.store.slug}</p>
        <p className="my-4 text-sm">De <b>{STORE_STATUS_LABEL[change.store.status]}</b> a <b>{STORE_STATUS_LABEL[change.status]}</b></p>
        {setStatus.isError || change.actor !== userId
          ? <Notice tone="danger">No pudimos confirmar el cambio. Cierra esta ventana y revisa el estado actual antes de intentarlo de nuevo.</Notice>
          : <Notice tone={change.status === 'active' ? 'info' : 'warning'}>{
            change.status === 'active' ? 'Sus productos aprobados podrán aparecer en la tienda pública.'
              : change.status === 'suspended' ? 'El catálogo dejará de estar visible para los compradores. Se conservan los pedidos y saldos.'
              : 'La tienda quedará pendiente de aprobación. Sus productos deberán esperar a que esté activa.'
          }</Notice>}
      </Dialog>}
      <CreateStore open={creating} onClose={() => setCreating(false)} />
      <TeamDialog store={team} onClose={() => setTeam(null)} />
    </>
  );
}

function CreateStore({ open, onClose }: { open: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [f, setF] = useState({ name: '', slug: '', tagline: '', email: '', kind: 'seller', owner: '' });
  const m = useMutation({
    mutationFn: async () => {
      const slug = (f.slug || f.name).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      if (isOfficialStoreAlias(slug)) throw new Error('Esta dirección está reservada para la tienda MAYAMI. Elige otra.');
      const [s] = await run<{ id: string }[]>(db('stores').insert({ name: f.name.trim(), slug, tagline: f.tagline.trim() || null, contact_email: f.email.trim() || null, kind: f.kind, status: 'pending' }).select('id'));
      if (f.owner.trim()) await rpc('add_store_member', { p_store_id: s!.id, p_email: f.owner.trim(), p_role: 'owner' });
    },
    onSuccess: () => { toast.ok('Tienda creada en estado pendiente'); qc.invalidateQueries(); setF({ name: '', slug: '', tagline: '', email: '', kind: 'seller', owner: '' }); onClose(); },
    onError: toast.error,
  });
  return (
    <Dialog open={open} onClose={onClose} title="Nueva tienda" footer={<Button disabled={!f.name.trim()} loading={m.isPending} onClick={() => m.mutate()}>Crear</Button>}>
      <div className="flex flex-col gap-4">
        <Field label="Nombre"><Input autoFocus value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Dirección web (slug)" hint="Se genera del nombre si lo dejas vacío"><Input value={f.slug} onChange={(e) => setF({ ...f, slug: e.target.value })} /></Field>
        <Field label="Lema"><Input value={f.tagline} onChange={(e) => setF({ ...f, tagline: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Tipo"><Select value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}><option value="seller">Vendedor externo</option><option value="platform">Propia de la plataforma</option></Select></Field>
          <Field label="Correo de contacto"><Input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
        </div>
        <Field label="Correo del dueño (opcional)" hint="Debe tener una cuenta creada en la app"><Input type="email" value={f.owner} onChange={(e) => setF({ ...f, owner: e.target.value })} /></Field>
      </div>
    </Dialog>
  );
}

function TeamDialog({ store, onClose }: { store: Store | null; onClose: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('staff');
  const name = useProfiles(store?.store_members.map((m) => m.user_id) ?? []);
  const add = useMutation({
    mutationFn: () => rpc('add_store_member', { p_store_id: store!.id, p_email: email.trim(), p_role: role }),
    onSuccess: () => { toast.ok('Persona agregada. Verá la tienda al volver a iniciar sesión.'); setEmail(''); qc.invalidateQueries({ queryKey: ['admin-stores'] }); onClose(); },
    onError: toast.error,
  });
  const remove = useMutation({
    mutationFn: (userId: string) => run(db('store_members').delete().eq('store_id', store!.id).eq('user_id', userId)),
    onSuccess: () => { toast.ok('Acceso retirado'); qc.invalidateQueries({ queryKey: ['admin-stores'] }); onClose(); },
    onError: toast.error,
  });
  if (!store) return null;
  return (
    <Dialog open onClose={onClose} title={`Equipo de ${store.name}`}>
      <div className="flex flex-col gap-4">
        <ul className="flex flex-col divide-y divide-line rounded-[14px] border border-line">
          {store.store_members.map((m) => (
            <li key={m.user_id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
              <span><b>{name(m.user_id)}</b> · {m.role === 'owner' ? 'Dueño' : 'Equipo'}</span>
              <Button size="sm" variant="ghost" loading={remove.isPending && remove.variables === m.user_id} onClick={() => remove.mutate(m.user_id)}>Quitar</Button>
            </li>
          ))}
          {!store.store_members.length ? <li className="px-4 py-3 text-sm text-ink-3">Sin personas asignadas.</li> : null}
        </ul>
        <div className="grid grid-cols-[1fr_auto] gap-3">
          <Field label="Agregar por correo"><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="persona@example.com" /></Field>
          <Field label="Rol"><Select value={role} onChange={(e) => setRole(e.target.value)}><option value="staff">Equipo</option><option value="owner">Dueño</option></Select></Field>
        </div>
        <Notice tone="info">La persona debe haber creado su cuenta en la app. El acceso se refleja en su próxima sesión.</Notice>
        <div className="flex justify-end"><Button disabled={!email.includes('@')} loading={add.isPending} onClick={() => add.mutate()}>Agregar</Button></div>
      </div>
    </Dialog>
  );
}

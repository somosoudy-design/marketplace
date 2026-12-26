'use client';
import { db, run } from './kora';
import { type BoundPanel } from './panel-decision';
import { configList, sameConfig } from './config-records';
import {
  type Collection,
  type EditorialCard,
  type EditorialDraft,
  type Member,
  inspectDraft,
  visibleCard,
} from './editorial';
import { nameFilter } from './product-filters';

const selection = 'id,slug,title,subtitle,tone,sort,active,starts_at,ends_at,collection_products(count)';
const cardFields = 'id,title,store_name,image_path,price_usd,moderation_status,store_status';
export function readSections(signal: AbortSignal, bound?: BoundPanel) {
  return configList<Collection>(
    { table: 'collections', idKey: 'id', select: selection, order: 'sort' },
    signal,
    bound?.client,
  );
}
export function readMembers(id: string, signal: AbortSignal, bound?: BoundPanel) {
  return configList<Member>(
    {
      table: 'collection_products',
      idKey: 'product_id',
      select: 'product_id,sort',
      order: 'sort',
      filter: (q) => q.eq('collection_id', id),
    },
    signal,
    bound?.client,
  );
}
export async function readCards(ids: string[], signal: AbortSignal, bound?: BoundPanel) {
  const found: EditorialCard[] = [];
  for (let i = 0; i < ids.length; i += 50) {
    const batch = ids.slice(i, i + 50);
    found.push(
      ...(await run<EditorialCard[]>(
        db('product_cards', bound?.client).select(cardFields).in('id', batch).abortSignal(signal),
      )),
    );
  }
  return found;
}
export async function findCards(q: string, page: number, signal: AbortSignal) {
  return run<EditorialCard[]>(
    db('product_cards')
      .select(cardFields)
      .ilike('title', nameFilter(q))
      .order('popularity', { ascending: false })
      .order('id')
      .range(page * 8, (page + 1) * 8)
      .abortSignal(signal),
  );
}

export async function sameEditorial(bound: BoundPanel, d: EditorialDraft, cards: EditorialCard[], deleting: boolean) {
  const signal = new AbortController().signal;
  const change = inspectDraft(d);
  if (!deleting && (!change.valid || !change.dirty)) return false;
  const [current, items] = await Promise.all([readSections(signal, bound), readMembers(d.section.id, signal, bound)]);
  if (
    !sameConfig(
      current.find((c) => c.id === d.section.id),
      d.section,
    ) ||
    !sameConfig(items, d.members)
  )
    return false;
  if (change.sections.changes.length && !sameConfig(current, d.base)) return false;
  if (!deleting && (change.items.added.length || change.values.active || d.section.active)) {
    const fresh = await readCards(d.ids, signal, bound);
    const prior = new Map(cards.map((card) => [card.id, card]));
    const next = new Map(fresh.map((card) => [card.id, card]));
    for (const id of d.ids) {
      const a = prior.get(id),
        b = next.get(id);
      if (
        a?.title !== b?.title ||
        a?.store_name !== b?.store_name ||
        a?.moderation_status !== b?.moderation_status ||
        a?.store_status !== b?.store_status
      )
        return false;
    }
    if (change.values.active && !fresh.some(visibleCard)) return false;
  }
  return true;
}
// Compare the original slot and schedule server-side. There is no updated_at
// column on these tables. Titles and product membership are compared above.
function selectedSection(bound: BoundPanel, section: Collection, patch: Partial<Collection> | 'delete') {
  const table = db('collections', bound.client);
  let q = (patch === 'delete' ? table.delete() : table.update(patch))
    .eq('id', section.id)
    .eq('sort', section.sort)
    .eq('active', section.active)
    .eq('tone', section.tone);
  for (const key of ['starts_at', 'ends_at'] as const) q = section[key] ? q.eq(key, section[key]) : q.is(key, null);
  return q;
}
export async function writeEditorial(
  bound: BoundPanel,
  d: EditorialDraft,
  deleting: boolean,
  progress: (n: number) => void,
) {
  const change = inspectDraft(d);
  let written = 0;
  const commit = async (q: ReturnType<typeof db>, key: 'id' | 'product_id', id: string) => {
    await bound.assertCurrent();
    const result = await run<Record<string, string> | null>(q.select(key).maybeSingle());
    if (!result || result[key] !== id) throw new Error('No se pudo confirmar este cambio.');
    progress(++written);
  };
  const section = d.section;
  if (deleting) {
    await commit(selectedSection(bound, section, 'delete'), 'id', section.id);
    return;
  }
  if (!change.valid || !change.actions) throw new Error('Se requiere un borrador válido.');
  const update = () => commit(selectedSection(bound, section, change.values), 'id', section.id);
  // Hide first or activate last. Changes to the same list are never sent in
  // parallel. Stop at the first unconfirmed result and report partial progress.
  const hide = change.values.active === false;
  if (hide) await update();
  const link = () => db('collection_products', bound.client);
  for (const item of change.items.added) {
    await commit(
      link().insert({ collection_id: section.id, product_id: item.id, sort: item.sort }),
      'product_id',
      item.id,
    );
  }
  for (const item of change.items.changes) {
    await commit(
      link()
        .update({ sort: item.after })
        .eq('collection_id', section.id)
        .eq('product_id', item.id)
        .eq('sort', item.before),
      'product_id',
      item.id,
    );
  }
  for (const item of change.items.missing) {
    await commit(
      link().delete().eq('collection_id', section.id).eq('product_id', item.id).eq('sort', item.sort),
      'product_id',
      item.id,
    );
  }
  if (!hide && Object.keys(change.values).length) await update();
  for (const slot of change.sections.changes) {
    const source = d.base.find((c) => c.id === slot.id)!;
    const row = source.id === section.id ? { ...source, ...change.values } : source;
    await commit(selectedSection(bound, row, { sort: slot.after }), 'id', slot.id);
  }
}

import { newIdempotencyKey, type Store, type SellerStoreInput } from '@kora/api';
import {
  compareProfile,
  profilePatch,
  type ProfileFields,
  type Picture,
  type ProfileChoice,
} from '@kora/core/store-profile';
import { IMAGE_TYPES, imageBytes, type PickedImage } from '@/components/seller/SellerImage';
import { captureActorApi } from './actor-api';

type Pictures = Partial<Record<Picture, PickedImage>>;
const kinds = ['logo', 'cover'] as const;

/** Re-check edits against the exact version the seller last saw. A confirmed upload may already be in use if an earlier response was lost. */
export function combineDraft(
  base: Store,
  local: ProfileFields,
  files: Pictures,
  current: Store,
  choices: ProfileChoice = {},
) {
  const images = { ...files };
  for (const key of kinds) {
    const uploaded = images[key]?.uploaded;
    if (uploaded && uploaded === current[`${key}_path`]) delete images[key];
  }
  const comparison = compareProfile(base, local, images, current, choices);
  for (const key of comparison.discard) delete images[key];
  const fields: Partial<SellerStoreInput> = profilePatch(current, comparison.next);
  return {
    ...comparison,
    fields,
    images,
    unchanged: !images.logo && !images.cover && Object.keys(fields).length === 0,
  };
}
type SaveResult = { type: 'saved' | 'conflict' | 'changed'; row: Store };
export async function saveStore(
  actor: string,
  base: Store,
  local: ProfileFields,
  files: Pictures,
  active: () => boolean,
): Promise<SaveResult> {
  const bound = await captureActorApi(actor);
  const ensure = async () => {
    await bound.assertCurrent();
    if (!active()) throw new Error('Vuelve a abrir el perfil de esta tienda.');
  };
  const latest = async () => {
    const list = await bound.api.account.stores(actor);
    await ensure();
    const row = list.find((m) => m.stores?.id === base.id)?.stores;
    if (!row?.updated_at) throw new Error('Comprueba el acceso a tu tienda e inténtalo otra vez.');
    return row;
  };
  const current = await latest();
  const edit = combineDraft(base, local, files, current);
  if (!edit.ready) return { type: 'conflict', row: current };
  if (edit.unchanged) return { type: 'saved', row: current };
  for (const key of kinds) {
    const picked = edit.images[key];
    if (!picked) continue;
    if (!picked.uploaded) {
      const contentType = IMAGE_TYPES[picked.type];
      if (!contentType) throw new Error('Elige una imagen JPG, PNG o WebP.');
      const bytes = await imageBytes(picked);
      await ensure();
      picked.uploaded = await bound.api.seller.uploadImage(
        'stores',
        base.id + '/' + newIdempotencyKey(key) + '.' + contentType,
        bytes,
        picked.type,
      );
    }
    edit.fields[`${key}_path`] = picked.uploaded;
  }
  await ensure();
  let saved: Store | null;
  try {
    saved = await bound.api.seller.updateStoreIfUnchanged(base.id, current.updated_at, edit.fields);
  } catch (err) {
    // Never resubmit on an unknown outcome. A new authenticated read can prove the edit already landed.
    const after = await latest().catch(() => null);
    if (after && combineDraft(base, local, files, after).unchanged) return { type: 'saved', row: after };
    throw err;
  }
  await ensure();
  if (saved?.id === base.id) return { type: 'saved', row: saved };
  const row = await latest();
  const state = combineDraft(base, local, files, row);
  if (state.unchanged) return { type: 'saved', row };
  if (row.updated_at === current.updated_at)
    throw new Error('Revisa tu acceso antes de guardar. El borrador se conserva.');
  return { type: state.ready ? 'changed' : 'conflict', row };
}

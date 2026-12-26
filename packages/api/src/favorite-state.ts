export type FavoriteEntry = { product_id: string; created_at: string };

/** Update one product without replacing concurrent changes to other favorites. */
export function favoriteState(
  rows: readonly FavoriteEntry[],
  productId: string,
  entry: FavoriteEntry | null,
): FavoriteEntry[] {
  const others = rows.filter((row) => row.product_id !== productId);
  return entry ? [...others, entry].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)) : others;
}

export async function favoriteEntries(read: (from: number, to: number) => Promise<FavoriteEntry[]>) {
  const size = 200;
  const entries = new Map<string, FavoriteEntry>();
  for (let offset = 0; ; offset += size) {
    const rows = await read(offset, offset + size);
    const previous = entries.size;
    for (const row of rows.slice(0, size)) entries.set(row.product_id, row);
    if (rows.length <= size) return [...entries.values()];
    if (entries.size === previous) throw new Error('No pudimos actualizar toda la lista. Intenta de nuevo.');
  }
}

type SavedItem = { title: string; category_name?: string | null; store_name?: string | null };
const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
export function filterSaved<T extends SavedItem>(items: T[], input: string) {
  const query = normalize(input);
  if (!query) return items;
  const words = query.split(' ');
  return items.filter((item) => {
    const text = normalize([item.title, item.category_name, item.store_name].filter(Boolean).join(' '));
    return words.every((term) => text.includes(term));
  });
}
type FavoriteAccess = {
  actorId?: string;
  assertCurrent: () => Promise<void>;
  api: {
    account: {
      setFavorite: (actor: string, id: string, on: boolean) => Promise<void>;
      favoritesForBuyer: (actor: string) => Promise<FavoriteEntry[]>;
    };
  };
};
/** Never retry a write on an unknown response. Verify the same buyer's selection first. */
export async function setSavedProduct(access: FavoriteAccess, actor: string, id: string, on: boolean) {
  if (access.actorId != null && access.actorId !== actor)
    throw new Error('Revisa tu sesión antes de modificar tus favoritos.');
  await access.assertCurrent();
  try {
    await access.api.account.setFavorite(actor, id, on);
  } catch (error) {
    await access.assertCurrent();
    const current = await access.api.account.favoritesForBuyer(actor).catch(() => null);
    await access.assertCurrent();
    if (!current || current.some((row) => row.product_id === id) !== on) throw error;
    return;
  }
  await access.assertCurrent();
}

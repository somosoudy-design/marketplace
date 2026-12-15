import type { ProductDetail } from '@kora/api';

type Copy = Pick<ProductDetail, 'title' | 'subtitle' | 'description' | 'highlights' | 'availability'>;

const clean = (value?: string | null) => value?.replace(/\s+/g, ' ').trim() ?? '';
const words = (value: string) => value.normalize('NFD').replace(/\p{M}/gu, '')
  .toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export function excerpt(text: string, max = 155) {
  const result = clean(text);
  if (result.length <= max) return result;
  const space = result.lastIndexOf(' ', max - 1);
  const piece = space > 0 ? result.slice(0, space) : Array.from(result).slice(0, max - 1).join('');
  const end = piece.match(/^(.{48,}[.!?])\s/u)?.[1];
  return end || piece.replace(/[,.:;·\s–-]+$/u, '') + '…';
}

/** A seller subtitle may only repeat the brand, or have been cut at the field limit.
 * Recover a complete, visible detail from the same item. Never merge different SKUs. */
export function productIntro(item: Copy) {
  const title = words(item.title);
  const useful = (line: string) => {
    const phrase = words(line);
    return phrase.length >= 12 && !title.includes(phrase);
  };
  const subtitle = clean(item.subtitle);
  if (useful(subtitle)) {
    if (subtitle.length < 135 || /[.!?…]$/u.test(subtitle)) return excerpt(subtitle, 138);
    const sentence = subtitle.match(/^(.{24,}[.!?])\s/u)?.[1];
    if (sentence) return sentence;
  }
  const detail = (item.description || '').split(/\r?\n/).slice(0, 12)
    .map(line => clean(line.replace(/^[\s#*•-]+/u, '').replace(/\*+/g, '')))
    .find(line => useful(line) && !/^https?:\/\//i.test(line));
  const feature = item.highlights?.map(clean).find(useful);
  return excerpt(detail || feature || (useful(subtitle) ? subtitle : ''), 126) || null;
}

export function availabilityNote(value: Copy['availability']) {
  if (value === 'sold_out') return 'Agotado';
  if (value === 'unavailable') return 'No disponible';
  return '';
}

export function productSnippet(item: Copy, storeName: string) {
  const status = availabilityNote(item.availability) || (item.availability === 'on_order' ? 'Por encargo' : '');
  const title = clean(item.title);
  const intro = productIntro(item);
  const details = intro && words(intro).startsWith(words(title))
    ? intro : [title, intro].filter(Boolean).join('. ');
  const source = [status, details].filter(Boolean).join('. ');
  if (source.length >= 84) return excerpt(source);
  const store = clean(storeName);
  const seller = store && !/^mayami$/i.test(store) ? 'Vendido por ' + store + ' en MAYAMI.' : 'Consulta el precio y la disponibilidad en MAYAMI.';
  return excerpt(source.replace(/[. ]+$/, '') + '. ' + seller);
}

export function storeSnippet(name: string, tagline?: string | null, description?: string | null) {
  const copy = clean(description) || clean(tagline);
  const intro = /^gestionad[ao] por mayami\.?$/i.test(clean(tagline))
    ? 'Catálogo de ' + name + ' gestionado por MAYAMI.'
    : 'Explora los productos de ' + name + ' en Venezuela.';
  const detail = copy.length >= 40 ? copy : 'Compara precios y consulta la disponibilidad y los plazos de despacho de cada producto.';
  return excerpt(intro + ' ' + detail);
}

export function publicRating(item: Pick<ProductDetail, 'rating_avg' | 'rating_count'>) {
  const score = item.rating_avg;
  const count = item.rating_count;
  if (!Number.isInteger(count) || count <= 0 || score == null || !Number.isFinite(score) || score < 1 || score > 5) return null;
  return { ratingValue: Number(score.toFixed(1)), ratingCount: count };
}

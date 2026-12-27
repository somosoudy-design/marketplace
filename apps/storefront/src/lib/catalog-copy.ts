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
  if (end) return end;
  const clause = piece.match(/^(.{68,})[,;·]\s/u)?.[1];
  const complete = (clause || piece).replace(/(?:\s+(?:a|al|ante|con|de|del|el|en|es|la|las|lo|los|muy|ni|no|o|para|por|que|sin|su|sus|tu|tus|un|una|unos|unas|y|además))+$/iu, '');
  return complete.replace(/[,.:;·\s–-]+$/u, '') + '…';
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
  const firstSentence = (text: string) => text.match(/^(.{24,159}?[.!?])(?:\s|$)/u)?.[1];
  const clipped = (text: string) => /(?:…|\.{3})$/u.test(text);
  if (useful(subtitle) && !clipped(subtitle)) {
    if (subtitle.length < 135 || (subtitle.length <= 160 && /[.!?]$/u.test(subtitle))) return subtitle;
    const sentence = firstSentence(subtitle);
    if (sentence) return sentence;
  }
  const detail = (item.description || '').split(/\r?\n/).slice(0, 12)
    .map(line => clean(line.replace(/^[\s#*•-]+/u, '').replace(/\*+/g, '')))
    .find(line => useful(line) && !/^https?:\/\//i.test(line) &&
      !/^(características(?: principales)?|especificaciones(?: técnicas| generales)?|ficha técnica|qué incluye(?: la caja)?|información de entrega):?$/iu.test(line));
  if (detail && !clipped(detail)) {
    if (detail.length <= 160) return detail;
    const sentence = firstSentence(detail);
    if (sentence) return sentence;
  }
  const feature = item.highlights?.map(clean).find(line => useful(line) && !clipped(line) && line.length <= 140);
  if (feature) return feature;
  return excerpt((detail || (useful(subtitle) ? subtitle : '')).replace(/(?:…|\.{3})$/, ''), 146) || null;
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

type DescribedItem = Pick<ProductDetail, 'description' | 'highlights'>;
function declaredLines(item: DescribedItem) {
  return [item.description ?? '', ...(item.highlights ?? [])]
    .flatMap((value) => value.split(/\r?\n/))
    .map((line) => clean(line.replace(/^[\s*•–-]+/u, '').replace(/\*\*/g, '')));
}

/** Use only an unambiguous manufacturer field already shown on the item.
 * Shop names, compatibility text, titles and "Marca y modelo" are not brand fields. */
export function publishedBrand(item: DescribedItem & Pick<ProductDetail, 'brand_name'>) {
  const names = declaredLines(item)
    .map((row) => row.match(/^marca\s*:\s*(.+)$/iu)?.[1]?.trim())
    .filter((v): v is string => !!v);
  const field = clean(item.brand_name);
  if (field) names.unshift(field);
  if (!names.length || new Set(names.map((n) => n.toLowerCase())).size !== 1) return;
  const name = names[0]!;
  if (
    name.length > 65 ||
    !/^[\p{L}\p{N}][\p{L}\p{N} .+'\u2019&®()_-]*$/u.test(name) ||
    /^(?:sin marca|gen[eé]ric[oa]|s[ /]?m|no (?:aplica|disponible|indicad[ao]|especificad[ao]|confirmad[ao])|desconocid[ao]|varias?|ningun[ao]|n[ /]?a|otros?|unbranded|marca blanca|por confirmar)\b/iu.test(
      name,
    )
  )
    return;
  return name;
}

/** The heading must name the attribute and match the count of active options. */
export function publishedColorAxis(item: DescribedItem, count: number): 'Color' | 'Tono' | undefined {
  if (count < 2) return;
  const rows = declaredLines(item).filter((s) => /^(?:tonos|colores)\s*:/iu.test(s));
  if (rows.length !== 1) return;
  const field = rows[0]?.match(/^(tonos|colores)\s*:\s*(\d+) a elegir\.?$/iu);
  if (field?.[2] !== String(count)) return;
  return /^colores$/iu.test(field[1]!) ? 'Color' : 'Tono';
}

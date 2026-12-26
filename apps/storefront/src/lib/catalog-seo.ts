import type { Metadata } from 'next';
import { publicImageUrl, type Store } from '@kora/api';
import { env } from './env';
import { departmentName } from './catalog-taxonomy';
import { publicStorePath } from '@kora/core';
import { publicCategories, publicCollection, publicListing } from './server';
import { categoryPath, indexableProduct } from './site-index';

type Params = Record<string, string | string[] | undefined>;
const campaign = /^(utm_[a-z_]+|gclid|fbclid|msclkid)$/i;
const hidden = { index: false, follow: true };

/** Avoid mentioning a product family after its last public result disappears. */
export function departmentCopy(category: { slug: string; name: string }, titles: string[]) {
  const name = departmentName(category);
  const generic = {
    heading: name + ' en Venezuela',
    description: 'Explora ' + name + ' en MAYAMI. Compara precios, disponibilidad y tiempos de preparación en Venezuela.',
  };
  const has = (pattern: RegExp) => titles.some(title => pattern.test(title));
  switch (category.slug) {
    case 'audio':
      if (has(/^audífonos/i) && has(/^corneta/i) && has(/^micrófono/i)) return {
        heading: 'Audífonos, cornetas y micrófonos en Venezuela',
        description: 'Compara audífonos, cornetas portátiles y micrófonos en MAYAMI. Revisa el precio y cuáles puedes comprar por encargo en Venezuela.',
      };
      break;
    case 'tecnologia':
      if (has(/^tablet/i) && has(/^cámara/i)) return {
        ...generic,
        description: 'Encuentra tablets, cámaras y accesorios de tecnología en MAYAMI. Compara modelos, precios y disponibilidad en Venezuela.',
      };
      break;
    case 'cargadores':
      return { ...generic, description: 'Compara cargadores por potencia, tipo de puerto y precio en MAYAMI. Revisa la compatibilidad con tu equipo y el plazo de preparación.' };
    case 'power-banks':
      return { heading: 'Power banks y baterías externas en Venezuela',
        description: 'Elige una batería externa según su capacidad, potencia y puertos. Consulta precios y disponibilidad de power banks en MAYAMI Venezuela.' };
    case 'hubs-y-cables':
      return { ...generic, description: 'Revisa los puertos, las conexiones y la compatibilidad de cada hub o cable con tu equipo. Consulta precio y disponibilidad en MAYAMI Venezuela.' };
    case 'belleza':
      if (has(/rubor|máscara|labial/i) && has(/perfume|bruma/i)) return {
        heading: 'Belleza, maquillaje y fragancias en Venezuela',
        description: 'Explora maquillaje, accesorios de belleza y fragancias en MAYAMI. Compara opciones, tonos y precios para comprar en Venezuela.',
      };
      break;
    case 'rostro':
      if (has(/rubor/i) && has(/polvo|corrector/i)) return {
        heading: 'Maquillaje para el rostro en Venezuela',
        description: 'Descubre rubores, polvos y correctores en MAYAMI. Compara acabados, revisa los tonos de cada producto y consulta su precio en Venezuela.',
      };
      break;
    case 'labios':
      if (has(/labial/i)) return {
        heading: 'Labiales y maquillaje para labios en Venezuela',
        description: 'Encuentra maquillaje y cuidado para labios en MAYAMI. Compara tonos, acabados y precios de cada opción en Venezuela.',
      };
      break;
    case 'accesorios-belleza':
      return { ...generic, description: 'Elige accesorios para tu rutina de maquillaje en MAYAMI. Consulta las fotos, las unidades de cada presentación y el precio en Venezuela.' };
    case 'hogar':
      if (has(/decorativa/i) && has(/lámpara|luces/i)) return {
        heading: 'Hogar, decoración e iluminación en Venezuela',
        description: 'Explora decoración, iluminación y artículos para el hogar en MAYAMI. Revisa los detalles de cada producto, su precio y disponibilidad en Venezuela.',
      };
      break;
    case 'accesorios':
      if (has(/vestido|jeans|pantalón|blusa/i)) return {
        ...generic, description: 'Explora ropa, bolsos y accesorios en MAYAMI. Revisa la descripción, las opciones y el precio de cada artículo antes de comprar en Venezuela.',
      };
  }
  return generic;
}

export async function listingMetadata(query: Params, profile?: Store): Promise<Metadata> {
  const keys = Object.keys(query).filter(k => query[k] && !campaign.test(k));
  const category = typeof query.category === 'string' ? query.category : '';
  const page = typeof query.page === 'string' ? Number(query.page) : 1;
  const title = query.q ? 'Resultados de búsqueda' : query.availability === 'on_order' ? 'Por encargo'
    : query.availability === 'available' ? 'Productos disponibles'
    : query.sort === 'newest' ? 'Novedades' : query.store ? 'Productos de la tienda' : 'Catálogo';
  const excluded = { title, robots: hidden };
  if (typeof query.collection === 'string' && query.collection && keys.every(k => k === 'collection')) {
    const block = await publicCollection(query.collection);
    if (block) return { title: block.title, description: block.subtitle || undefined, robots: hidden };
    return { title: 'Colección no disponible', robots: hidden };
  }
  if (keys.some(k => k !== 'page' && !(k === 'category' && !profile) && !(k === 'sort' && query.sort === 'relevance'))
    || Array.isArray(query.category) || Array.isArray(query.page) || !Number.isInteger(page)
    || page < 1 || page > 1000 || (query.page && String(page) !== query.page)) return excluded;

  const [categories, rows] = await Promise.all([
    category ? publicCategories() : [],
    publicListing(category, profile?.slug ?? '', page),
  ]);
  const current = categories.find(c => c.slug === category);
  const publicRows = rows.slice(0, 24).filter(indexableProduct);
  if ((category && !current) || !publicRows.length) return excluded;
  const base = profile ? publicStorePath(profile) : current ? categoryPath(current.slug) : '/buscar';
  const canonical = page === 1 ? base : base + (base.includes('?') ? '&' : '?') + 'page=' + page;
  const suffix = page > 1 ? ' · Página ' + page : '';
  const { heading, description } = current ? departmentCopy(current, publicRows.map(p => p.title)) : {
    heading: 'Catálogo de productos en Venezuela',
    description: 'Explora el catálogo de MAYAMI en Venezuela. Encuentra productos por categoría, precio y disponibilidad.',
  };
  const photo = publicRows.find(p => p.image_path && !p.image_path.startsWith('demo/') && !/^(?:https?:|\/)/i.test(p.image_path));
  const image = photo && publicImageUrl(env.url, 'catalog', photo.image_path);
  const images = image?.startsWith('https://') ? [{ url: image, alt: photo!.title }] : [{ url: '/brand/pwa/icon-512.png', alt: 'MAYAMI' }];
  return {
    title: heading + suffix, description: description + suffix, alternates: { canonical },
    openGraph: { type: 'website', url: canonical, siteName: 'MAYAMI', locale: 'es_VE',
      title: heading + suffix, description, images },
    twitter: { card: 'summary', title: heading + suffix, description, images },
  };
}

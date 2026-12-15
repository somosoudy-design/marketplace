import type { Metadata } from 'next';
import type { Store } from '@kora/api';
import { publicStorePath } from '@kora/core';
import { publicCategories, publicListing } from './server';
import { categoryPath, indexableProduct } from './site-index';

type Params = Record<string, string | string[] | undefined>;
const campaign = /^(utm_[a-z_]+|gclid|fbclid|msclkid)$/i;
const hidden = { index: false, follow: true };

export async function listingMetadata(query: Params, profile?: Store): Promise<Metadata> {
  const keys = Object.keys(query).filter(k => query[k] && !campaign.test(k));
  const category = typeof query.category === 'string' ? query.category : '';
  const page = typeof query.page === 'string' ? Number(query.page) : 1;
  const title = query.q ? 'Resultados de búsqueda' : query.availability === 'on_order' ? 'Por encargo'
    : query.availability === 'available' ? 'Productos disponibles'
    : query.sort === 'newest' ? 'Novedades' : query.store ? 'Productos de la tienda' : 'Catálogo';
  const excluded = { title, robots: hidden };
  if (keys.some(k => k !== 'page' && !(k === 'category' && !profile) && !(k === 'sort' && query.sort === 'relevance'))
    || Array.isArray(query.category) || Array.isArray(query.page) || !Number.isInteger(page)
    || page < 1 || page > 1000 || (query.page && String(page) !== query.page)) return excluded;

  const [categories, rows] = await Promise.all([
    category ? publicCategories() : [],
    publicListing(category, profile?.slug ?? '', page),
  ]);
  const current = categories.find(c => c.slug === category);
  if ((category && !current) || !rows.slice(0, 24).some(indexableProduct)) return excluded;
  const base = profile ? publicStorePath(profile) : current ? categoryPath(current.slug) : '/buscar';
  const canonical = page === 1 ? base : base + (base.includes('?') ? '&' : '?') + 'page=' + page;
  const suffix = page > 1 ? ' · Página ' + page : '';
  const heading = current ? current.name + ' en Venezuela' : 'Catálogo de productos en Venezuela';
  const description = current
    ? `Explora ${current.name} en MAYAMI. Compara precios y consulta disponibilidad y plazos de despacho en Venezuela.`
    : 'Explora el catálogo de MAYAMI en Venezuela. Encuentra productos por categoría, precio y disponibilidad.';
  return {
    title: heading + suffix, description: description + suffix, alternates: { canonical },
    openGraph: { type: 'website', url: canonical, siteName: 'MAYAMI', locale: 'es_VE',
      title: heading + suffix, description },
  };
}

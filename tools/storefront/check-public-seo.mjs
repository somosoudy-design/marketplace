// Public storefront only. No credentials, redirects, arbitrary origins or query generation.
// node tools/storefront/check-public-seo.mjs [--all] [--json] [--progress]
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { setTimeout as pause } from 'node:timers/promises';

const site = 'https://mayami.app';
const compact = /^\/p\/i\/[A-Za-z0-9_-]{21}[AQgw]$/;
const allowed = new Set(['/', '/buscar', '/contacto', '/privacidad', '/devoluciones', '/terminos']);
const clean = s => s.replaceAll('&amp;', '&').replaceAll('&#x27;', "'").replaceAll('&apos;', "'")
  .replaceAll('&quot;', '"').replaceAll('&lt;', '<').replaceAll('&gt;', '>').trim();

export function publicCatalogUrls(xml) {
  assert.match(xml, /<urlset xmlns="http:\/\/www.sitemaps.org\/schemas\/sitemap\/0.9">/);
  assert.match(xml, /<\/urlset>\s*$/);
  const found = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => clean(match[1]));
  assert.equal(found.length, (xml.match(/<url>/g) ?? []).length, 'Missing location in sitemap');
  assert.equal(new Set(found).size, found.length, 'Duplicate sitemap location');
  assert(found.includes(site + '/') && found.includes(site + '/buscar'), 'Home and catalogue are required');
  for (const href of found) {
    const url = new URL(href);
    const path = url.pathname + url.search;
    assert.equal(href, site + path, 'Unexpected hostname, protocol or fragment');
    assert(allowed.has(path) || compact.test(path) || /^\/tienda\/[a-z0-9-]+$/.test(path) ||
      /^\/buscar\?category=[a-z0-9-]+$/.test(path), 'Unexpected or private URL in sitemap');
  }
  return found;
}

function attrs(tag) {
  const result = {};
  for (const [, key, value] of tag.matchAll(/([\w:-]+)="([^"]*)"/g)) result[key] = clean(value);
  return result;
}
// Follow only ordinary crawlable links between public catalog pages, never form values or serialized React state.
export function categoryLinks(html) {
  const document = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '').replace(/<!--[\s\S]*?-->/g, '');
  const results = new Set();
  for (const [tag] of document.matchAll(/<a\s[^>]*>/gi)) {
    const { href, rel } = attrs(tag);
    if (!href || /\bnofollow\b/i.test(rel ?? '')) continue;
    try {
      const url = new URL(href, site);
      if (url.href === site + url.pathname + url.search && /^\/buscar\?category=[a-z0-9-]+$/.test(url.pathname + url.search)) results.add(url.href);
    } catch { /* Invalid URLs never enter the crawl queue. */ }
  }
  return results;
}

export function inspectDocument(href, html, robots = '') {
  const errors = [];
  const warnings = [];
  const path = new URL(href).pathname;
  const title = clean(html.match(/<title>([^<]*)<\/title>/i)?.[1] ?? '');
  const metas = [...html.matchAll(/<meta\s[^>]*>/gi)].map(m => attrs(m[0]));
  const description = metas.find(m => m.name === 'description')?.content ?? '';
  const links = [...html.matchAll(/<link\s[^>]*>/gi)].map(m => attrs(m[0])).filter(a => a.rel === 'canonical');
  const graph = [];
  for (const [, tag, body] of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (attrs(tag).type !== 'application/ld+json') continue;
    try {
      const schema = JSON.parse(body);
      graph.push(...(schema['@graph'] ?? [schema]));
    } catch { errors.push('jsonld'); }
  }
  if (!title) errors.push('title');
  if (!description) errors.push('description');
  const count = (html.match(/<h1(?:\s|>)/gi) ?? []).length;
  if (count !== 1) errors.push('h1:' + count);
  if ([robots, ...metas.filter(m => m.name === 'robots' || m.name === 'googlebot').map(m => m.content)]
    .some(v => /\b(noindex|none)\b/i.test(v))) errors.push('noindex');
  try {
    if (links.length !== 1 || new URL(links[0].href).href !== href) errors.push('canonical');
  } catch { errors.push('canonical'); }
  if (path === '/' && !graph.some(e => e['@type'] === 'WebSite')) errors.push('site');
  if (path === '/buscar') {
    if (!metas.some(m => m.property === 'og:image' && m.content?.startsWith('https://'))) warnings.push('no-preview-photo');
    if (new URL(href).searchParams.has('category')) {
      const trail = graph.find(e => e['@type'] === 'BreadcrumbList')?.itemListElement;
      if (!Array.isArray(trail) || trail.length < 3 || trail[0]?.item !== site + '/' ||
        trail[1]?.item !== site + '/buscar' || trail.at(-1)?.item !== href ||
        trail.some((item, i) => !item?.name || item.position !== i + 1 || typeof item.item !== 'string' || !item.item.startsWith(site + '/'))) {
        errors.push('category-breadcrumbs');
      }
    }
  }
  const variants = graph.flatMap(e => e['@type'] === 'ProductGroup' ? e.hasVariant || [] : e['@type'] === 'Product' ? [e] : []);
  if (compact.test(path)) {
    if (!variants.length) warnings.push('no-public-offer');
    if (!metas.some(m => m.property === 'og:image' && m.content?.startsWith('https://'))) warnings.push('no-preview-photo');
    if (variants.length && !graph.some(e => e['@type'] === 'BreadcrumbList' &&
      e.itemListElement?.at(-1)?.item === href)) errors.push('breadcrumbs');
    for (const v of variants) {
      const offer = v.offers;
      if (!v.name || !v.image?.length || !v.image.every(url => url.startsWith('https://'))) errors.push('photo-or-name');
      if (!(Number(offer?.price) > 0) || offer.priceCurrency !== 'USD' ||
        !/^https:\/\/schema.org\/(InStock|OutOfStock|PreOrder|BackOrder)$/.test(offer.availability)) errors.push('offer');
      if (v.url !== offer?.url || !(v.url === href || (v.url?.startsWith(href + '?v=') &&
        /^[A-Za-z0-9_-]{21}[AQgw]$/.test(v.url.slice(href.length + 3))))) errors.push('variant-url');
    }
  }
  return { title, description, variants: variants.length, errors: [...new Set(errors)], warnings };
}

async function get(href) {
  const response = await fetch(href, {
    credentials: 'omit', redirect: 'manual', signal: AbortSignal.timeout(20000),
    headers: { 'User-Agent': 'Mayami catalog check/1.0 (+https://mayami.app/contacto)' },
  });
  const html = await response.text();
  if (response.status === 429 || response.status >= 500) {
    const code = html.match(/error code: \d+/i)?.[0] ?? 'temporary error';
    throw Error(href + ' ' + response.status + ' ' + code + ' ' + (response.headers.get('cf-ray') ?? ''));
  }
  return { html, status: response.status, robots: response.headers.get('x-robots-tag') || '' };
}
export async function checkCatalog({ all = false, read = get, wait = () => pause(4000), onPage } = {}) {
  const robots = await read(site + '/robots.txt');
  assert.equal(robots.status, 200);
  assert(robots.html.split(/\r?\n/).some(line => line.trim() === 'Sitemap: ' + site + '/sitemap.xml'), 'Missing sitemap declaration');
  const map = await read(site + '/sitemap.xml');
  assert.equal(map.status, 200);
  const urls = publicCatalogUrls(map.html);
  const products = urls.filter(url => compact.test(new URL(url).pathname));
  const stores = urls.filter(url => url.includes('/tienda/'));
  const categories = urls.filter(url => url.includes('?category='));
  const sample = [site + '/', site + '/buscar', categories[0], stores[0], products[0], products.at(-1)].filter(Boolean);
  const rows = [];
  const seen = new Map();
  const descriptions = new Map();
  const navigation = new Map();
  const checked = all ? urls : [...new Set(sample)];
  for (const url of checked) {
    await wait();
    const { status, html, robots } = await read(url);
    const item = { url, status, ...inspectDocument(url, html, robots) };
    if (status !== 200) item.errors.push('HTTP ' + status);
    if (item.title && seen.has(item.title)) item.warnings.push('duplicate-title:' + seen.get(item.title));
    seen.set(item.title, url);
    if (item.description && descriptions.has(item.description)) item.warnings.push('duplicate-description:' + descriptions.get(item.description));
    descriptions.set(item.description, url);
    if (url === site + '/' || new URL(url).pathname === '/buscar') navigation.set(url, categoryLinks(html));
    rows.push(item);
    onPage?.(item, rows.length, checked.length);
  }
  const linked = new Set([site + '/', site + '/buscar']);
  // Set iteration visits newly inserted values and terminates even if a category links to itself.
  for (const url of linked) for (const child of navigation.get(url) ?? []) linked.add(child);
  if (all) for (const row of rows) {
    if (categories.includes(row.url) && !linked.has(row.url)) row.warnings.push('no-category-link-from-catalog');
  }
  const summary = { linkedCategories: all ? categories.filter(url => linked.has(url)).length : undefined,
    urls: urls.length, products: products.length, stores: stores.length, categories: categories.length,
    checked: rows.length, errors: rows.filter(r => r.errors.length).length, warnings: rows.filter(r => r.warnings.length).length,
    productPagesWithOffers: rows.filter(r => r.variants > 0).length,
    offers: rows.reduce((n, row) => n + row.variants, 0) };
  return { summary, rows };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const report = await checkCatalog({
    all: process.argv.includes('--all'),
    onPage: process.argv.includes('--progress')
      ? (row, index, total) => console.error(JSON.stringify({ index, total, ...row }))
      : undefined,
  });
  if (process.argv.includes('--json')) console.log(JSON.stringify(report));
  else {
    console.log(report.summary);
    for (const row of report.rows) if (row.errors.length || row.warnings.length) console.log(row.url, row.errors, row.warnings);
  }
  if (report.summary.errors) process.exitCode = 1;
}

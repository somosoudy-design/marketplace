import test from 'node:test';
import assert from 'node:assert/strict';
import { publicCatalogUrls, inspectDocument, checkCatalog, categoryLinks } from './check-public-seo.mjs';

const origin = 'https://mayami.app';
const product = origin + '/p/i/DxHmVhBDSDmB62i1faFWZg';
const urls = [origin + '/', origin + '/buscar', origin + '/buscar?category=hogar', origin + '/tienda/mayami', product];
const xml = (entries = urls) => '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
  entries.map(h => '<url><loc>' + h + '</loc></url>').join('') + '</urlset>';
const document = url => '<title>Ejemplo ' + url + '</title><meta content="Ejemplo" name="description">' +
  '<link href="' + url + '" rel="canonical"/><h1>Ejemplo</h1>' +
  '<script type="application/ld+json">{"@type":"WebSite"}</script>';

test('the audit refuses duplicate, private or third-party destinations before following any', () => {
  assert.deepEqual(publicCatalogUrls(xml()), urls);
  for (const extra of [product, origin + '/carrito', origin + '/buscar?q=example', 'https://other.invalid/p/i/a']) {
    assert.throws(() => publicCatalogUrls(xml([...urls, extra])));
  }
});
test('checks robots directives, canonical, breadcrumb, offer URL, currency, photos and visibility', () => {
  const doc = document(product);
  assert.deepEqual(inspectDocument(product, doc).warnings, ['no-public-offer', 'no-preview-photo']);
  const graph = { '@graph': [{ '@type': 'BreadcrumbList', itemListElement: [{ item: product }] },
    { '@type': 'ProductGroup', hasVariant: [{ '@type': 'Product', url: product, name: 'Ejemplo', image: ['https://cdn.example/img'],
      offers: { url: product, price: 11, priceCurrency: 'USD', availability: 'https://schema.org/InStock' } }] }] };
  const rich = doc + '<meta property="og:image" content="https://cdn.example/img"><script type="application/ld+json">' + JSON.stringify(graph) + '</script>';
  assert.deepEqual(inspectDocument(product, rich).errors, []);
  assert.deepEqual(inspectDocument(product, rich).warnings, []);
  assert.deepEqual(inspectDocument(product, rich, 'noindex').errors, ['noindex']);
  assert.deepEqual(inspectDocument(product, rich.replace('"USD"', '"invalid"')).errors, ['offer']);
  assert.deepEqual(inspectDocument(product, rich.replace('canonical', 'alternate')).errors, ['canonical']);
});
test('the complete traversal is serial and stops on a resource error', async () => {
  let calls = 0;
  const read = async url => {
    calls++;
    if (url.endsWith('robots.txt')) return { status: 200, html: 'Sitemap: https://mayami.app/sitemap.xml\n' };
    if (url.endsWith('sitemap.xml')) return { status: 200, html: xml() };
    if (url.endsWith('/buscar')) throw new Error('1102');
    return { status: 200, html: document(url) };
  };
  const done = [];
  await assert.rejects(checkCatalog({ all: true, read, wait: async () => {},
    onPage: (row, index, total) => done.push([row.url, index, total]) }), /1102/);
  assert.deepEqual(done, [['https://mayami.app/', 1, urls.length]]);
  assert.equal(calls, 4);
});

test('categories require consistent breadcrumbs and a public preview', () => {
  const href = origin + '/buscar?category=hogar';
  const graph = { '@type':'BreadcrumbList', itemListElement: [origin+'/', origin+'/buscar', href].map((item,i) => ({name:'Grupo '+i, item, position:i+1})) };
  const base = document(href);
  assert.deepEqual(inspectDocument(href, base).errors, ['category-breadcrumbs']);
  assert.deepEqual(inspectDocument(href, base).warnings, ['no-preview-photo']);
  const rendered = base + '<meta property="og:image" content="https://cdn.example/cover"><script type="application/ld+json">' +
    JSON.stringify(graph) + '</script>';
  assert.deepEqual(inspectDocument(href, rendered).errors, []);
  assert.deepEqual(inspectDocument(href, rendered).warnings, []);
  assert.deepEqual(inspectDocument(href, rendered.replace('"position":3','"position":4')).errors, ['category-breadcrumbs']);
});
test('category links ignore serialized state, non-public routes, fragments, tracking, filters and off-site destinations', () => {
  const hidden = '<a href="/buscar?category=vacia">Vacia</a>';
  const markup = '<script>' + hidden + '</script><!-- ' + hidden + ' -->' +
    '<a href="https://example.invalid/buscar?category=privada">Otra tienda</a>' +
    '<a href="/buscar?category=audio&min=2"></a><a href="/buscar?category=audio#filtros"></a>' +
    '<a href="/buscar?category=casa" rel="nofollow"></a><a href="/buscar?category=hogar">Hogar</a>';
  assert.deepEqual([...categoryLinks(markup)], [origin+'/buscar?category=hogar']);
});
test('category reachability handles nested links and rejects disconnected cycles without extra requests', async () => {
  const paths = ['hogar','luces','otra','vacia'].map(slug => origin+'/buscar?category='+slug);
  const outgoing = new Map([[origin+'/buscar',paths[0]], [paths[0],paths[1]], [paths[1],paths[0]], [paths[2],paths[3]], [paths[3],paths[2]]]);
  let requests = 0;
  const read = async url => {
    requests++;
    if (url.endsWith('robots.txt')) return { status:200, html:'Sitemap: '+origin+'/sitemap.xml' };
    if (url.endsWith('sitemap.xml')) return { status:200, html:xml([origin+'/',origin+'/buscar',...paths]) };
    return { status:200, html:document(url) + (outgoing.has(url) ? '<a href="'+outgoing.get(url)+'">Abrir</a>' : '') };
  };
  const result = await checkCatalog({ all:true, read, wait:async()=>{} });
  assert.equal(result.summary.linkedCategories, 2);
  assert.equal(requests, 8);
  assert.deepEqual(result.rows.filter(r => r.warnings.includes('no-category-link-from-catalog')).map(r => r.url), paths.slice(2));
});

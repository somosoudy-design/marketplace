import Link from 'next/link';
import { canFeature, collectionHighlights } from '@kora/api';
import { HomeCollections } from '@/components/home-collections';
import { publicStorePath } from '@kora/core';
import type { Metadata } from 'next';
import { ArrowUp, ArrowUpRight, LayoutGrid, Cpu, PlugZap, Cable, BatteryCharging, Headphones, Sparkles, Heart, Sun, Brush, Toothbrush, Scissors, Package, Zap, Lamp, PawPrint, Watch, ShoppingBag, Shirt, House, Camera, Gift, Smartphone, Tag, MonitorSmartphone, type LucideIcon } from 'lucide-react';
import { categorySymbol, type CategorySymbol } from '@kora/design-tokens';
import { StoreIdentity } from '@/components/store-badge';
import { storeDisplayName } from '@/lib/store-presentation';
import { StoreAvatar } from '@/components/store-avatar';
import { publicApi, publicCategories } from '@/lib/server';
import { departmentName } from '@/lib/catalog-taxonomy';
import { populatedCategories } from '@/lib/site-index';
import { productSharePath } from '@/lib/product-link';
import { HomeCampaigns } from '@/components/home-campaigns';
import { LinkProgress } from '@/components/link-progress';
import { ProductPhoto } from '@/components/photo';
import { Failure } from '@/components/states';
import { readDiscovery } from '@/lib/discovery-server';
import { DiscoveryFeed } from '@/components/discovery-feed';
import { categoryNavigationMask } from '@/lib/category-navigation-art';
const symbols = {
  'cpu': Cpu,
  'plug-zap': PlugZap,
  'cable': Cable,
  'battery-charging': BatteryCharging,
  'headphones': Headphones,
  'sparkles': Sparkles,
  'heart': Heart,
  'sun': Sun,
  'brush': Brush,
  'toothbrush': Toothbrush,
  'scissors': Scissors,
  'package': Package,
  'zap': Zap,
  'lamp': Lamp,
  'paw-print': PawPrint,
  'watch': Watch,
  'shopping-bag': ShoppingBag,
  'shirt': Shirt,
  'house': House,
  'camera': Camera,
  'gift': Gift,
  'smartphone': Smartphone,
  'tag': Tag,
  'monitor-smartphone': MonitorSmartphone,
} satisfies Record<CategorySymbol, LucideIcon>;

const featuredTabletId = 'b1b4a794-c740-47e9-ae57-1c1e3089b80d';

export const dynamic = 'force-dynamic';
const title = 'MAYAMI · Tecnología, belleza y hogar en Venezuela';
const description = 'Encuentra tecnología, audio, belleza y artículos para el hogar en Venezuela. Compara precios, opciones disponibles y productos por encargo en MAYAMI.';
export const metadata: Metadata = {
  title: { absolute: title }, description, alternates: { canonical: '/' },
  openGraph: { type: 'website', siteName: 'MAYAMI', locale: 'es_VE', url: '/', title, description,
    images: [{ url: '/brand/pwa/icon-512.png', alt: 'MAYAMI' }] },
  twitter: { card: 'summary', title, description, images: ['/brand/pwa/icon-512.png'] },
};

const identity = JSON.stringify({
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'WebSite', name: 'MAYAMI', url: 'https://mayami.app/', inLanguage: 'es-VE',
      publisher: { '@id': 'https://mayami.app/#tienda' } },
    { '@type': 'OnlineStore', '@id': 'https://mayami.app/#tienda', name: 'MAYAMI',
      url: 'https://mayami.app/', logo: 'https://mayami.app/brand/pwa/icon-512.png',
      contactPoint: { '@type': 'ContactPoint', contactType: 'customer support', email: 'soporte@mayami.app',
        availableLanguage: 'es' },
      hasMerchantReturnPolicy: { '@type': 'MerchantReturnPolicy', merchantReturnLink: 'https://mayami.app/devoluciones' } },
  ],
});
export default async function Home() {
  const seed = crypto.randomUUID();
  let catalog;
  try { catalog = publicApi().catalog; } catch { return <Failure />; }
  // Independent reads: the recommendations must not gate browsing categories.
  const [home, tablet, discovery, taxonomy] = await Promise.all([
    catalog.home().catch(() => null),
    catalog.cardsByIds([featuredTabletId]).then(([product]) => product).catch(() => undefined),
    readDiscovery(seed, 0).catch(() => null),
    publicCategories().catch(() => null),
  ]);
  if (!home && !discovery) return <Failure />;
  const visible = discovery?.categoryIds && taxonomy ? populatedCategories(discovery.categoryIds, taxonomy) : null;
  const categories = (home?.categories ?? []).filter(c => !visible || visible.has(c.id));
  const categoryProducts = discovery?.categoryProducts ?? [];
  const highlights = collectionHighlights(home?.collections ?? []);
  const collections = highlights.length ? <HomeCollections blocks={highlights} /> : null;
  const tabletHref = tablet && canFeature(tablet)
    && /\bYQ10S\s*MAX\b/i.test(tablet.title) && /\b128\s*GB\b/i.test(tablet.title)
    ? productSharePath(tablet.slug, undefined, tablet.id)
    : undefined;
  const stores = home && home.stores.length > 0 ? (
    <section id="tiendas" className="wrap catalog-section home-stores" aria-labelledby="home-stores-title">
      <div className="section-heading">
        <h2 id="home-stores-title">Tiendas</h2><a href="#explorar" className="home-more">Volver arriba <ArrowUp size={16} aria-hidden="true" /></a>
      </div>
      <div className="store-list">
        {home.stores.map((s) => (
          <div className="store-list-entry" key={s.id}>
            <StoreAvatar id={s.id} name={storeDisplayName(s)} path={s.logo_path} />
            <div>
              <StoreIdentity store={s} as="h3" href={publicStorePath(s)} linkClassName="store-list-link" />
              {s.tagline && <p>{s.tagline}</p>}
            </div>
            <ArrowUpRight className="store-list-arrow" size={16} aria-hidden="true" />
          </div>
        ))}
      </div>
    </section>
  ) : null;
  return (
    <div className="market-home" id="explorar">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: identity }} />
      <div className="wrap">
        <HomeCampaigns categories={categories} tabletHref={tabletHref} />
        <div className="home-categories">
          <div className="home-section-title">
            <h2>{categories.length ? 'Explora por categoría' : 'Catálogo'}</h2>
            {stores && <a className="home-more" href="#tiendas">Ver tiendas <ArrowUpRight size={16} aria-hidden="true" /></a>}
          </div>
          <nav className="market-category-feature" aria-label="Categorías">
            {categories.map((c) => {
              const CategoryIcon = symbols[categorySymbol(c.icon, c.slug)];
              const product = categoryProducts.find((p) => p.image_path && p.category_id === c.id);
              const photoPath =
                product?.image_path ?? (c.image_path && !c.image_path.startsWith('demo/') ? c.image_path : null);
              return (
                <Link
                  prefetch={false}
                  key={c.id}
                  className="market-category-tile"
                  data-department={c.slug}
                  href={`/buscar?category=${encodeURIComponent(c.slug)}`}
                >
                  <div className="market-category-art" aria-hidden="true">
                    {photoPath ? (
                      <ProductPhoto
                        id={product?.id ?? c.id}
                        path={photoPath}
                        demo={product?.is_demo ?? false}
                        exact
                        title=""
                        compactArt={<CategoryIcon className="market-category-icon" size={26} aria-hidden="true" />}
                        alphaMask={categoryNavigationMask(c.slug, photoPath)}
                      />
                    ) : (
                      <CategoryIcon className="market-category-icon" size={36} aria-hidden="true" />
                    )}
                  </div>
                  <h2>{departmentName(c)}</h2><LinkProgress />
                </Link>
              );
            })}
            <Link prefetch={false} href="/buscar" className="home-all">
              <span><LayoutGrid size={23} aria-hidden="true" /></span>Ver todo<LinkProgress />
            </Link>
          </nav>
        </div>
      </div>
      {discovery ? (
        <DiscoveryFeed selections={collections} key={seed} seed={seed} initial={{
          products: discovery.products, metadata: discovery.metadata, windowIds: discovery.windowIds,
          next: discovery.next, hasMore: discovery.hasMore,
        }}>{stores}</DiscoveryFeed>
      ) : (
        <>
          <section className="wrap home-recovery" role="status">
            <p>No pudimos cargar las recomendaciones.</p>
            <Link prefetch={false} href="/buscar" className="button">Explorar el catálogo</Link>
          </section>
          {collections}
          {stores}
        </>
      )}
    </div>
  );
}

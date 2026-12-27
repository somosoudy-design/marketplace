import { StoreIdentity } from './store-badge';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import type { CatalogMetadata, ProductCard as Product } from '@kora/api';
import { productColorSummaries, publicStorePath, resolveProductSelection } from '@kora/core';
import { ProductPhoto } from './photo';
import { ColorDot } from './color-dot';
import { Favorite } from './favorite';
import { LinkProgress } from './link-progress';
import { OfferStatus } from './offer';
import { CatalogPrice } from './catalog-price';
import { catalogText, catalogSample, localExhibition } from '@/lib/photos';
import { previousPrice, reviewedSelectionInput } from '@/lib/catalog-selection';
import { productSharePath } from '@/lib/product-link';

export function ProductCard({
  product,
  metadata,
  priority = false,
}: {
  product: Product;
  metadata: CatalogMetadata;
  priority?: boolean;
}) {
  const input = reviewedSelectionInput(product, metadata);
  const selected = resolveProductSelection(input);
  const colors = productColorSummaries(input.variants);
  const href = (id?: string) => productSharePath(product.slug, id, product.id);
  const price = selected.price_usd;
  const general = selected.mediaState === 'unclassified';
  const path = !selected.variant
    ? null
    : (selected.cover?.path ?? (general ? (metadata.general_images?.[0]?.path ?? null) : null));
  const title = catalogText(product.title, product.is_demo, product.id);
  const store = {
    id: product.store_id,
    name: product.store_name,
    kind: product.store_kind,
    status: product.store_status,
  };
  const quick = selected.canBuy && !!selected.variant && !catalogSample(product.id, product.is_demo);
  const multiple = metadata.variants.filter((option) => option.active).length > 1;
  return (
    <article className="product-card" data-testid="product-card">
      <div className="product-card-content">
        <div className="product-card-media">
          <ProductPhoto
            id={product.id}
            path={path}
            demo={product.is_demo}
            title={product.title}
            priority={priority}
            exact
          />
          <OfferStatus
            overlay
            availability={product.availability}
            stock={selected.variant?.stock}
            issue={selected.variant?.active ? undefined : 'unavailable'}
          />
        </div>
        <div className="product-copy">
          <h3>
            <Link prefetch={false} href={href()} className="product-link">
              {title}
              <LinkProgress />
            </Link>
          </h3>
          <div className="product-brand">
            <StoreIdentity
              store={store}
              href={
                product.store_slug ? publicStorePath({ id: product.store_id, slug: product.store_slug }) : undefined
              }
            />
          </div>
          <div className="product-price">
            <CatalogPrice usd={price} compareAt={previousPrice(product, metadata, selected.variant?.id, price)} />
          </div>
          {selected.conditionLabel && (
            <span className="availability" data-testid="product-condition">
              {selected.conditionLabel}
            </span>
          )}
          {catalogSample(product.id, product.is_demo) && !localExhibition && (
            <span className="availability">Producto de muestra</span>
          )}
        </div>
      </div>
      {(quick || colors.length > 0) && (
        <div className="card-purchase">
          {colors.length > 0 && (
            <nav className="product-colors" aria-label={`Colores de ${product.title}`}>
              {(colors.length > 3 ? colors.slice(0, 2) : colors).map((color) => {
                const soldOut = !color.available_variant_ids.length;
                const label = `Color ${color.value}${soldOut ? ', agotado' : ''}`;
                return (
                  <Link
                    prefetch={false}
                    key={color.value}
                    title={label}
                    aria-label={label}
                    data-sold-out={soldOut || undefined}
                    href={href(color.available_variant_ids[0] ?? color.variant_ids[0])}
                  >
                    <ColorDot label={color.value} />
                    <span className="card-color-name">
                      {color.value}
                      {soldOut && ' · Agotado'}
                    </span>
                  </Link>
                );
              })}
              {colors.length > 3 && (
                <Link
                  prefetch={false}
                  href={href()}
                  className="card-more-colors"
                  aria-label={`Ver los ${colors.length} colores de ${title}`}
                >
                  +{colors.length - 2}
                </Link>
              )}
            </nav>
          )}
          {quick && (
            <a
              className="quick-trigger"
              href={href(selected.variant?.id)}
              aria-haspopup="dialog"
              data-quick-product={product.id}
              data-quick-variant={selected.variant?.id}
              data-quick-price={price}
              data-quick-store={product.store_id}
              aria-label={multiple ? `Elegir opciones de ${title}` : `Agregar ${title} al carrito`}
            >
              <Plus size={19} strokeWidth={2.3} aria-hidden="true" />
              <span>{multiple ? 'Elegir' : 'Agregar'}</span>
            </a>
          )}
          {quick && (
            <noscript>
              <a
                className="quick-trigger plain-trigger"
                href={href(selected.variant?.id)}
                aria-label={`Ver ficha de ${title}`}
              >
                Ver ficha
              </a>
            </noscript>
          )}
        </div>
      )}
      <Favorite id={product.id} title={product.title} />
    </article>
  );
}

/** Metadata may omit a product that became hidden after the first catalogue read. */
export function ProductGrid({
  products,
  metadata,
  eager = true,
}: {
  products: Product[];
  metadata: Record<string, CatalogMetadata>;
  eager?: boolean;
}) {
  return (
    <div className="product-grid">
      {products.map((p, i) =>
        metadata[p.id] ? (
          <ProductCard key={p.id} product={p} metadata={metadata[p.id]!} priority={eager && i < 2} />
        ) : null,
      )}
    </div>
  );
}

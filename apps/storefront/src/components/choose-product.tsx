import { choiceSize, type LegacyOffer } from '@kora/api';
import { ArrowRight, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { productSharePath } from '@/lib/product-link';
import { storeDisplayName } from '@/lib/store-presentation';
import { ProductPhoto } from './photo';
import { LinkProgress } from './link-progress';
import './choose-product.css';

export function ChooseProduct({
  items,
  page,
  href,
  variant,
}: {
  items: LegacyOffer[];
  page: number;
  href: string;
  variant?: string;
}) {
  const url = (p: number) => {
    const params = new URLSearchParams();
    if (p > 1) params.set('pagina', String(p));
    if (variant) params.set('variant', variant);
    return href + (params.size ? '?' + params.toString() : '');
  };
  return (
    <section className="wrap offer-choice">
      <h1>{items.length ? 'Elige la tienda' : 'No hay más coincidencias'}</h1>
      {items.length ? (
        <p>
          {variant !== undefined
            ? 'No encontramos la opción indicada en estas fichas. Revisa las opciones de la tienda antes de comprar.'
            : 'Varias tiendas usan este enlace. Elige la ficha que quieres consultar.'}
        </p>
      ) : null}
      <div className="offer-choice-list">
        {items.slice(0, choiceSize).map((p) => (
          <Link key={p.id} prefetch={false} href={productSharePath(p.slug, undefined, p.id)}>
            <div aria-hidden="true">
              <ProductPhoto id={p.id} path={p.image_path} demo={p.is_demo} title="" exact />
            </div>
            <span>
              <strong>{storeDisplayName({ id: p.store_id, name: p.store_name })}</strong>
              {p.title}
            </span>
            <ArrowRight size={18} aria-hidden="true" />
            <LinkProgress />
          </Link>
        ))}
      </div>
      {page > 1 || items.length > choiceSize ? (
        <nav className="pagination" aria-label="Tiendas con este producto">
          {page > 1 && (
            <Link prefetch={false} className="button secondary" href={url(page - 1)}>
              <ArrowLeft size={16} aria-hidden="true" /> Anterior
            </Link>
          )}
          {items.length > choiceSize && (
            <Link prefetch={false} className="button secondary" href={url(page + 1)}>
              Siguiente <ArrowRight size={16} aria-hidden="true" />
            </Link>
          )}
        </nav>
      ) : null}
      <Link prefetch={false} className="text-link" href="/buscar">
        Ver todo el catálogo
      </Link>
    </section>
  );
}

'use client';
import type { StoreIdentityData } from '@/lib/store-presentation';
import { StoreIdentity } from './store-badge';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createApi,
  createKoraClient,
  ratingPurchases,
  canEditReview as canEdit,
  type RatedItem,
  type PublicReview,
} from '@kora/api';
import { variantDisplayTitle } from '@kora/core';
import { BadgeCheck, Star } from 'lucide-react';
import { useAccount } from '@/lib/providers';
import { captureBuyerApi } from '@/lib/actor-api';
import { authHref } from '@/lib/auth-return';
import { env } from '@/lib/env';
import { QueryError } from './buyer';
import { ReviewForm } from './order-opinion';
import { ReviewOptions, OpinionControls, type OpinionMenu } from './review-safety';
import { listenToVisibility } from '@/lib/review-actions';
import { storeDisplayName } from '@/lib/store-presentation';
import './product-reviews.css';

const PAGE = 8;
const reviewKey = (productId: string, buyerId: string | null) => ['product-reviews', productId, buyerId] as const;
const ownKey = (productId: string, buyerId: string) => ['reviewable-purchases', buyerId, productId] as const;
function Rating({ value }: { value: number }) {
  return (
    <span
      className="review-stars"
      role="img"
      aria-label={`${value.toLocaleString('es-VE', { maximumFractionDigits: 1 })} de 5 estrellas`}
    >
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className="review-star">
          <Star size={16} aria-hidden="true" fill={i <= value ? 'currentColor' : 'none'} />
          {i > value && i - 1 < value && (
            <Star
              aria-hidden="true"
              size={16}
              className="review-star-part"
              fill="currentColor"
              style={{ clipPath: 'inset(0 ' + (i - value) * 100 + '% 0 0)' }}
            />
          )}
        </span>
      ))}
    </span>
  );
}
function ReviewEntry({
  review: r,
  store,
  open,
}: {
  review: PublicReview;
  store: StoreIdentityData;
  open: (menu: OpinionMenu) => void;
}) {
  const variant = variantDisplayTitle(r.variant_title);
  return (
    <article className="review-entry" data-testid={`product-review-${r.id}`}>
      <div className="review-entry-meta">
        <Rating value={r.rating} />
        <time dateTime={r.created_at}>
          {new Date(r.created_at).toLocaleDateString('es-VE', { day: 'numeric', month: 'short', year: 'numeric' })}
        </time>
        <ReviewOptions review={r} source="review" name={r.author} open={open} />
      </div>
      {r.body ? <p className="review-body">{r.body}</p> : <p className="muted">Sin comentario, solo calificación.</p>}
      <p className="review-author">
        <strong>{r.author}</strong>
        <span>
          <BadgeCheck size={15} aria-hidden="true" />
          Compra verificada
        </span>
        {variant && <span>{variant}</span>}
      </p>
      {r.reply_body && (
        <div className="review-reply">
          <div className="opinion-reply-top">
            <StoreIdentity store={store} as="strong" caption="Respuesta de" />
            <ReviewOptions review={r} source="reply" name={storeDisplayName(store)} open={open} />
          </div>
          <p>{r.reply_body}</p>
        </div>
      )}
    </article>
  );
}
type Props = { productId: string; slug: string; routePath?: string; store: StoreIdentityData };
export function ProductReviews(props: Props) {
  const { session, ready } = useAccount();
  return (
    <ProductReviewsSession
      key={`${props.productId}:${session?.user.id ?? 'guest'}`}
      {...props}
      buyerId={session?.user.id ?? null}
      ready={ready}
    />
  );
}
function ProductReviewsSession({
  productId,
  slug,
  routePath,
  store,
  buyerId,
  ready,
}: Props & { buyerId: string | null; ready: boolean }) {
  const qc = useQueryClient();
  const params = useSearchParams();
  const heading = useRef<HTMLHeadingElement>(null);
  const returned = useRef(false);
  const [editing, setEditing] = useState(false);
  const [selectedPurchase, setSelectedPurchase] = useState<RatedItem | null>(null);
  const [editorDirty, setEditorDirty] = useState(false);
  const [notice, setNotice] = useState('');
  const [menu, setMenu] = useState<OpinionMenu | null>(null);
  useEffect(() => (buyerId ? listenToVisibility(qc, buyerId) : undefined), [qc, buyerId]);
  const [editorBusy, setEditorBusy] = useState(false);
  const back = new URLSearchParams(params?.toString());
  back.set('section', 'opiniones');
  const login = authHref('/cuenta', (routePath ?? '/p/' + encodeURIComponent(slug)) + '?' + back);
  const own = useQuery({
    queryKey: ownKey(productId, buyerId ?? ''),
    enabled: ready && !!buyerId,
    staleTime: 0,
    queryFn: async () => {
      const bound = await captureBuyerApi(buyerId!);
      return ratingPurchases(bound, buyerId!, { productId });
    },
  });
  const opinions = useInfiniteQuery({
    queryKey: reviewKey(productId, buyerId),
    enabled: ready,
    refetchOnWindowFocus: buyerId ? 'always' : false,
    gcTime: buyerId ? 0 : undefined,
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      if (buyerId) {
        const bound = await captureBuyerApi(buyerId);
        const result = await bound.api.catalog.reviews(productId, PAGE, pageParam);
        await bound.assertCurrent();
        return result;
      }
      const catalog = createApi(
        createKoraClient({ url: env.url, anonKey: env.anon, accessToken: env.anon, retryReads: false }),
      ).catalog;
      return catalog.reviews(productId, PAGE, pageParam);
    },
    getNextPageParam: (last, pages) =>
      last.items.length < PAGE || pages.reduce((sum, page) => sum + page.items.length, 0) >= last.summary.count
        ? undefined
        : pages.length * PAGE,
  });
  const choices = (own.data?.items ?? []).filter((item) => {
    const review = own.data?.reviews.find((r) => r.order_item_id === item.id);
    return !review || canEdit(review);
  });
  const first = choices.find((item) => !own.data?.reviews.some((r) => r.order_item_id === item.id)) ?? choices[0];
  const selected = selectedPurchase ?? first;
  const selectedEligible = !!selected && choices.some((item) => item.id === selected.id);
  const existing = own.data?.reviews.find((r) => r.order_item_id === selected?.id);
  const freshOwn = own.isSuccess && !own.isFetching && !own.isError && own.fetchStatus !== 'paused';
  const summary = opinions.data?.pages[0]?.summary;
  const empty = ready && opinions.isSuccess && summary?.count === 0;
  const waiting = !ready || opinions.isPending;
  const compact = !buyerId && (waiting || empty);
  const items = [
    ...new Map((opinions.data?.pages.flatMap((page) => page.items) ?? []).map((item) => [item.id, item])).values(),
  ];
  const focused = menu && items.find((item) => item.id === menu.review.id);
  const fresh =
    !!focused &&
    opinions.isSuccess &&
    opinions.fetchStatus === 'idle' &&
    (menu?.source === 'reply'
      ? focused.reply_body === menu.review.reply_body && focused.reply_at === menu.review.reply_at
      : focused.mine === false &&
        focused.author === menu?.review.author &&
        focused.body === menu.review.body &&
        focused.rating === menu.review.rating);
  useEffect(() => {
    if (params?.get('section') !== 'opiniones' || returned.current || !ready || (buyerId && !own.isFetched)) return;
    returned.current = true;
    heading.current?.closest('#opiniones')?.scrollIntoView({ block: 'start', behavior: 'instant' });
    heading.current?.focus({ preventScroll: true });
  }, [params, ready, buyerId, own.isFetched]);
  return (
    <section
      className="product-reviews"
      id="opiniones"
      aria-labelledby="product-reviews-heading"
      data-testid="product-reviews"
      data-quiet={compact || undefined}
    >
      <div className="reviews-heading">
        <div>
          <h2 id="product-reviews-heading" ref={heading} tabIndex={-1}>
            Opiniones de compradores
          </h2>
          {compact && waiting ? (
            <p role="status">Cargando opiniones…</p>
          ) : empty ? (
            <p className="review-empty" data-testid="product-reviews-empty">
              Aún no hay opiniones de este producto.
            </p>
          ) : (
            <p>Calificaciones de quienes compraron y recibieron este producto.</p>
          )}
        </div>
        {ready && !buyerId ? (
          <Link prefetch={false} className="button secondary" href={login}>
            Calificar mi compra
          </Link>
        ) : ready && first && !editing ? (
          <button
            type="button"
            className="button secondary"
            disabled={!freshOwn}
            onClick={() => {
              setNotice('');
              setSelectedPurchase(first);
              setEditing(true);
            }}
          >
            {own.data?.reviews.some((r) => r.order_item_id === first.id) ? 'Editar mi opinión' : 'Calificar mi compra'}
          </button>
        ) : null}
      </div>
      {waiting ? (
        compact ? null : (
          <p className="muted" role="status">
            Cargando opiniones…
          </p>
        )
      ) : opinions.isError && !opinions.data ? (
        <QueryError error={opinions.error} retry={() => opinions.refetch()} />
      ) : summary?.count ? (
        <div className="review-summary">
          <strong>
            {Number(summary.avg).toLocaleString('es-VE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
            <span> / 5</span>
          </strong>
          <Rating value={Number(summary.avg)} />
          <span>
            {summary.count} {summary.count === 1 ? 'opinión' : 'opiniones'}
          </span>
        </div>
      ) : empty ? null : (
        <p className="review-empty" data-testid="product-reviews-empty">
          Aún no hay opiniones de este producto. Tu experiencia puede ayudar a otros compradores.
        </p>
      )}
      {buyerId && own.isPending && (
        <p className="muted" role="status">
          Comprobando tus compras…
        </p>
      )}
      {buyerId && own.isError && (
        <div>
          <p>No pudimos comprobar si puedes calificar esta compra.</p>
          <QueryError error={own.error} retry={() => own.refetch()} />
        </div>
      )}
      {buyerId && freshOwn && !first && (
        <p className="review-eligibility">
          {own.data.items.length
            ? 'Ya calificaste tus compras de este producto. El plazo de edición es de 60 días desde que publicas tu opinión.'
            : 'Podrás calificarlo cuando una compra de este producto figure como entregada en tus pedidos.'}{' '}
          <Link prefetch={false} href="/pedidos">
            Ver mis pedidos
          </Link>
        </p>
      )}
      {notice && (
        <p className="notice" role="status">
          {notice}
        </p>
      )}
      {editing && selected && freshOwn && !selectedEligible && (
        <p className="notice" role="status">
          Esta compra ya no está disponible para calificar. Conservamos tu comentario mientras revisas tus pedidos.
        </p>
      )}
      {editing && selected && buyerId && (
        <div className="review-editor">
          {choices.length > 1 && (
            <label className="review-purchase-label">
              Compra que quieres calificar
              <select
                disabled={!freshOwn || editorBusy || editorDirty}
                value={selected.id}
                onChange={(e) => setSelectedPurchase(choices.find((item) => item.id === e.target.value) ?? null)}
              >
                {choices.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.orders.number} ·{' '}
                    {new Date(item.orders.placed_at).toLocaleDateString('es-VE', { timeZone: 'America/Caracas' })} ·{' '}
                    {variantDisplayTitle(item.variant_title) ?? item.title} · {item.quantity}{' '}
                    {item.quantity === 1 ? 'unidad' : 'unidades'}
                  </option>
                ))}
              </select>
            </label>
          )}
          <ReviewForm
            key={selected.id}
            buyerId={buyerId}
            item={selected}
            existing={existing}
            fresh={freshOwn && selectedEligible}
            onBusy={setEditorBusy}
            onDirty={setEditorDirty}
            onCancel={() => setEditing(false)}
            onSaved={async (status) => {
              setEditorBusy(false);
              setEditing(false);
              setNotice(
                status === 'hidden'
                  ? 'Guardamos los cambios. Tu opinión sigue oculta por moderación.'
                  : 'Tu opinión está publicada. Gracias por compartir tu experiencia.',
              );
              await Promise.all([
                qc.invalidateQueries({ queryKey: ['purchase-ratings', buyerId] }),
                qc.invalidateQueries({ queryKey: reviewKey(productId, buyerId) }),
                qc.invalidateQueries({ queryKey: ownKey(productId, buyerId) }),
              ]);
            }}
          />
        </div>
      )}
      {menu && <OpinionControls menu={menu} actor={buyerId} login={login} fresh={fresh} close={() => setMenu(null)} />}
      {buyerId && !!summary?.count && !items.length && opinions.isSuccess && (
        <p className="review-eligibility">
          El promedio incluye todas las calificaciones. No hay opiniones visibles para tu cuenta.{' '}
          <Link prefetch={false} href="/cuenta/preferencias">
            Revisar bloqueos
          </Link>
        </p>
      )}
      <div className="review-list">
        {items.map((review) => (
          <ReviewEntry key={review.id} review={review} store={store} open={setMenu} />
        ))}
      </div>
      {opinions.isError && opinions.data && !opinions.isFetchNextPageError && (
        <QueryError error={opinions.error} retry={() => opinions.refetch()} />
      )}
      {opinions.isFetchNextPageError && <QueryError error={opinions.error} retry={() => opinions.fetchNextPage()} />}
      {opinions.hasNextPage && (
        <button
          type="button"
          className="button secondary"
          disabled={opinions.isFetchingNextPage}
          onClick={() => opinions.fetchNextPage()}
        >
          {opinions.isFetchingNextPage ? 'Cargando…' : 'Ver más opiniones'}
        </button>
      )}
    </section>
  );
}

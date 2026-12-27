'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ShoppingBag, ArrowRight, Check, Star, MessageCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import type { CatalogMetadata, ProductDetail as Product } from '@kora/api';
import {
  presentAvailability,
  presentOfferAvailability,
  publicStorePath,
  photoChoiceNotice,
  resolveProductSelection,
  variantAttributeLabel,
  variantDisplayTitle,
  offeredAtQuantity,
  productBasePreview,
  presentServerSchedule,
  withPlan,
} from '@kora/core';
import { ProductPhoto } from './photo';
import { EnlargePhoto, GalleryViewer } from './gallery-viewer';
import { storeDisplayName } from '@/lib/store-presentation';
import { CatalogPrice } from './catalog-price';
import { ColorDot, optionColorLabel } from './color-dot';
import { Favorite } from './favorite';
import { ProductShare } from './product-share';
import { ProductReviews } from './product-reviews';
import { ProductQuestions } from './product-questions';
import './product-questions.css';
import { QuantityControl } from './quantity-control';
import { OfferStatus, OptionList, SellerLink, DeliveryStage, PurchaseHelp, ProductContent } from './offer';
import { ProductGrid } from './product-card';
import { useAccount } from '@/lib/providers';
import { money } from '@/lib/format';
import { catalogText, catalogSample, localExhibition, photo } from '@/lib/photos';
import { isRedundantSingleOption, optionPresentation, previousPrice, reviewedSelectionInput } from '@/lib/catalog-selection';
import { addCatalogSelection } from '@/lib/cart-intents';
import { useGuestCartState } from '@/lib/guest-hooks';
import { storefrontDispatch } from '@/lib/dispatch';
import { encodeProductId, productSharePath, requestedProductVariant } from '@/lib/product-link';
import { publicRating, publishedColorAxis } from '@/lib/catalog-copy';
type DetailProps = {
  product: Product;
  metadata: CatalogMetadata;
  relatedMetadata: Record<string, CatalogMetadata>;
  initialVariantId?: string;
  routePath?: string;
  alternative?: { href: string; label: string };
};
export function ProductDetail({ product, metadata, relatedMetadata, initialVariantId, routePath, alternative }: DetailProps) {
  const { session } = useAccount();
  return (
    <DetailSession
      key={`${product.id}:${session?.user.id ?? 'guest'}:${initialVariantId ?? ''}`}
      product={product}
      metadata={metadata}
      relatedMetadata={relatedMetadata}
      initialVariantId={initialVariantId}
      routePath={routePath}
      alternative={alternative}
    />
  );
}
function DetailSession({ product: p, metadata, relatedMetadata, initialVariantId, routePath, alternative }: DetailProps) {
  const { session, ready, retryCartSync, cartSyncing, cartSyncError } = useAccount();
  const guest = useGuestCartState();
  const qc = useQueryClient();
  const router = useRouter();
  const input = reviewedSelectionInput(p, metadata);
  const variants = metadata.variants.filter((v) => v.active).map((v) => ({ ...v, id: v.variant_id }));
  // The router can restore a cached page while the history entry holds a newer variant.
  const params = useSearchParams();
  const requested = params ? requestedProductVariant(params.getAll('variant'), params.getAll('v')) : initialVariantId;
  const selected = requested ?? resolveProductSelection(input).selectedVariantId ?? '';
  const [quantity, setQuantity] = useState(1);
  const [viewedPhoto, setViewedPhoto] = useState({ variant: selected, index: 0 });
  const imageIndex = viewedPhoto.variant === selected ? viewedPhoto.index : 0;
  const setImageIndex = (index: number) => setViewedPhoto(previous =>
    previous.variant === selected && previous.index === index ? previous : { variant: selected, index });
  const galleryTrack = useRef<HTMLDivElement>(null);
  const [viewer, setViewer] = useState<{ variant: string; index: number } | null>(null);
  function leaveViewer(index: number) {
    setViewer(null);
    setImageIndex(index);
    const row = galleryTrack.current;
    if (!row) return;
    if (row.scrollWidth > row.clientWidth) row.scrollLeft = row.clientWidth * index;
    requestAnimationFrame(() => {
      if (row.isConnected) row.children[index]?.querySelector<HTMLButtonElement>('.gallery-open')?.focus({ preventScroll: true });
    });
  }
  useEffect(() => {
    const mobile = window.matchMedia('(max-width: 760px)');
    const alignGallery = () => {
      const track = galleryTrack.current;
      if (mobile.matches && track) track.scrollLeft = track.clientWidth * imageIndex;
    };
    mobile.addEventListener('change', alignGallery);
    return () => mobile.removeEventListener('change', alignGallery);
  }, [imageIndex]);
  const adding = useRef(false);
  const purchaseAction = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const action = purchaseAction.current;
    const shell = action?.closest<HTMLElement>('.app-shell');
    if (!action || !shell) return;
    const header = shell.querySelector(':scope > header');
    const measure = () => {
      shell.style.setProperty('--purchase-action-height', `${action.getBoundingClientRect().height}px`);
      if (header) shell.style.setProperty('--product-header-height', `${header.getBoundingClientRect().height}px`);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(action);
    if (header) observer.observe(header);
    measure();
    return () => {
      observer.disconnect();
      shell.style.removeProperty('--purchase-action-height');
      shell.style.removeProperty('--product-header-height');
    };
  }, []);
  const resolved = resolveProductSelection(input, selected);
  const variant = resolved.variant;
  const compareAt = previousPrice(p, metadata, variant?.id, resolved.price_usd);
  const availability = presentAvailability(p.availability);
  const max = resolved.maxQuantity;
  const general = resolved.mediaState === 'unclassified';
  const gallery = !variant ? [] : general ? (metadata.general_images ?? []) : resolved.gallery;
  const activeImage = Math.min(imageIndex, Math.max(0, gallery.length - 1));
  const image = gallery[activeImage]?.path ?? null;
  function showPhoto(index: number) {
    if (!gallery[index]) return;
    const track = galleryTrack.current;
    if (!track || track.scrollWidth <= track.clientWidth) {
      setImageIndex(index);
      return;
    }
    track.scrollTo({ left: track.clientWidth * index,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }
  const choicePhotoNotice = photoChoiceNotice({
    selectedVariantId: variant?.id,
    variants,
    mediaState: resolved.mediaState,
    imagePath: image,
  });
  const reference = general ? photo(p.id, image, p.is_demo) : undefined;
  const selectedMetadata = metadata.variants.find((v) => v.variant_id === selected);
  const optionName = selectedMetadata?.active && variantDisplayTitle(selectedMetadata.title, selectedMetadata.options);
  const rating = publicRating(p);
  const brand = p.brand_name && !p.title.toLowerCase().includes(p.brand_name.toLowerCase()) ? p.brand_name : null;
  const bySeller = p.related.length > 0 && p.related.every(row => row.store_id === p.store_id);
  const declaredAttribute = variantAttributeLabel(p.option_names, variants);
  const attribute = declaredAttribute !== 'Opciones' || !variants.length ? declaredAttribute
    : variants.every(v => optionColorLabel(v)) ? 'Color'
    : variants.every(v => /^tono\s+\S/i.test(v.title.trim())) ? 'Tono'
    : declaredAttribute;
  const presentation = optionPresentation(variants, attribute, publishedColorAxis(p, variants.length));
  const compact = presentation.short.get(selected);
  const optionSummary = compact ? presentation.heading + ' ' + compact : optionName;
  const singleOption = variants.length === 1 && variants[0]?.id === selected && resolved.canBuy && availability.purchasable
    ? variants[0] : null;
  const singleColor = singleOption ? optionColorLabel(singleOption) : null;
  const picker = useRef<HTMLDivElement>(null);
  const availableOption = !resolved.canBuy && availability.purchasable && variants.length > 1
    ? variants.find(v => v.id !== selected && resolveProductSelection(input, v.id).canBuy)
    : undefined;
  function focusVariant() {
    const group = picker.current;
    if (!group) return;
    const button = group.querySelector('select') ?? group.querySelector<HTMLButtonElement>('[data-available-option]') ??
      group.querySelector<HTMLButtonElement>('button[aria-pressed="true"]') ?? group.querySelector('button');
    button?.focus({ preventScroll: true });
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
    const card = group.closest<HTMLElement>('.product-information');
    if (card && window.matchMedia('(max-width: 760px) and (min-height: 461px)').matches) {
      const header = card.closest('.app-shell')?.querySelector(':scope > header');
      const bottom = purchaseAction.current?.getBoundingClientRect().top ?? window.innerHeight;
      // Show the identity and all choices together when both fit between the pinned bars.
      if (group.getBoundingClientRect().bottom - card.getBoundingClientRect().top < bottom - (header?.clientHeight ?? 64) - 24) {
        card.scrollIntoView({ block: 'start', behavior });
        return;
      }
    }
    (button ?? group).scrollIntoView({ block: 'center', behavior });
  }
  const selectVariant = (id: string) => {
    if (id === selected || adding.current || add.isPending) return;
    setQuantity(1);
    setImageIndex(0);
    add.reset();
    const url = new URL(window.location.href);
    const code = encodeProductId(id);
    url.searchParams.delete(code ? 'variant' : 'v');
    url.searchParams.set(code ? 'v' : 'variant', code ?? id);
    window.history.replaceState(null, '', url.pathname + url.search + url.hash);
  };
  const mutationKey = ['cart-write', session?.user.id ?? 'guest'];
  const add = useMutation({
    mutationKey,
    networkMode: 'always',
    retry: false,
    mutationFn: async (selection: { variantId: string; quantity: number }) => {
      if (session && !navigator.onLine) throw new Error('Sin conexión. Vuelve a conectarte para agregar el producto.');
      if (qc.isMutating({ mutationKey }) > 1) throw new Error('Estamos actualizando el carrito. Inténtalo de nuevo en un momento.');
      return addCatalogSelection(
        p, metadata, selection, session?.user.id,
        () => qc.invalidateQueries({ queryKey: ['cart', session?.user.id] }), retryCartSync,
      );
    },
  });
  const canBuy = resolved.canBuy && availability.purchasable && quantity <= max;
  // Both range and price belong to the same commercial product response. Missing offers never authorize a plan.
  const installmentOffer = p.installment_options?.find(
    (offer) => offer.variant_id === selected && offer.basis === 'products_only_excludes_shipping',
  );
  const installmentPlan =
    installmentOffer && quantity <= installmentOffer.max_quantity
      ? offeredAtQuantity(installmentOffer.plans, quantity).find((option) => option.code === 'three_parts')
      : undefined;
  const basePreview =
    canBuy && installmentOffer && installmentPlan
      ? productBasePreview(installmentOffer.unit_price_usd, quantity, installmentPlan)
      : null;
  const installmentPreview = basePreview?.schedule.length === 3 ? basePreview : null;
  const displayedPayments = installmentPreview ? presentServerSchedule(installmentPreview.schedule) : null;
  const added = add.isSuccess && add.variables.variantId === selected && add.variables.quantity === quantity;
  const addSelection = (preferredPlan?: 'three_parts') => {
    if (adding.current || add.isPending) return;
    const destination = preferredPlan ? withPlan('/carrito', preferredPlan) : undefined;
    // A repeat tap with the same confirmed selection should not add another unit.
    if (added) {
      router.push(destination ?? '/carrito');
      return;
    }
    adding.current = true;
    add.mutate(
      { variantId: selected, quantity },
      {
        onSuccess: () => {
          if (destination) router.push(destination);
        },
        onSettled: () => {
          adding.current = false;
        },
      },
    );
  };
  const stage = canBuy ? storefrontDispatch(p.availability, p.lead_min_days, p.lead_max_days) : null;
  const statusName = presentOfferAvailability(p.availability, variant?.stock, variant?.active ? undefined : 'unavailable').label;
  const status = <OfferStatus availability={p.availability} stock={variant?.stock}
    issue={variant?.active ? undefined : 'unavailable'} />;
  return (
    <div className="wrap product-page">
      <nav className="breadcrumbs" aria-label="Ruta de navegación">
        <Link prefetch={false} href="/buscar">
          Catálogo
        </Link>
        <span aria-hidden="true">/</span>
        <Link prefetch={false} href={`/buscar?category=${p.category_slug}`}>
          {p.category_name}
        </Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{p.title}</span>
      </nav>
      <div className="product-detail">
        <section className="product-gallery" aria-label="Fotografías">
          <div className="product-gallery-stage" data-many={gallery.length > 4 || undefined}>
            <div className="product-gallery-track" key={selected} ref={galleryTrack}
              onScroll={(event) => {
                const track = event.currentTarget;
                if (!track.clientWidth || track.scrollWidth <= track.clientWidth) return;
                setImageIndex(Math.min(gallery.length - 1, Math.max(0, Math.round(track.scrollLeft / track.clientWidth))));
              }}>
              {gallery.length ? gallery.map((i, index) => (
                <div className="product-gallery-slide" key={`${i.path}:${index}`}
                  data-current={activeImage === index || undefined} aria-hidden={activeImage !== index || undefined}>
                  <ProductPhoto id={p.id} path={i.path} active={activeImage === index}
                    demo={p.is_demo} title={i.alt || p.title} priority={index === 0} exact />
                  <EnlargePhoto index={index} active={activeImage === index}
                    onOpen={() => setViewer({ index, variant: selected })} />
                </div>
              )) : <div className="product-gallery-slide" data-current>
                <div className="gallery-empty" data-preserve-space={variants.some(v => v.images?.length) || undefined}>
                  <span className="gallery-empty-icon" aria-hidden="true"><ShoppingBag size={27} /></span>
                  <div role="status">
                    {optionName && !isRedundantSingleOption(variants, variant?.id) && <strong>{optionName}</strong>}
                    <p>{!variant?.active && variants.length ? 'Elige una opción para ver sus fotos.' : 'Aún no hay fotos de esta opción.'}</p>
                  </div>
                  {variants.length > 0 && (variants.length > 1 || !variant?.active) && (
                    <button className="gallery-choices" type="button" onClick={focusVariant}>
                      Ver opciones <ArrowRight size={16} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>}
            </div>
            {gallery.length > 1 && (
              <div className="product-gallery-pagination" role="group" aria-label="Elegir fotografía">
                {gallery.length > 4 ? <>
                  <button type="button" aria-label="Imagen anterior" disabled={activeImage === 0}
                    onClick={() => showPhoto(activeImage - 1)}><ChevronLeft size={18} aria-hidden="true" /></button>
                  <span aria-hidden="true">{activeImage + 1} / {gallery.length}</span>
                  <button type="button" aria-label="Imagen siguiente" disabled={activeImage === gallery.length - 1}
                    onClick={() => showPhoto(activeImage + 1)}><ChevronRight size={18} aria-hidden="true" /></button>
                </> : gallery.map((i, index) => (
                  <button key={`${i.path}:${index}`} type="button" aria-label={`Ver imagen ${index + 1} de ${gallery.length}`}
                    aria-current={activeImage === index || undefined} onClick={() => showPhoto(index)} />
                ))}
                <span className="sr-only" role="status">Imagen {activeImage + 1} de {gallery.length}</span>
              </div>
            )}
            {gallery.length > 1 && (
              <div className="thumbnails" role="group" aria-label="Elegir fotografía">
                {gallery.map((i, index) => (
                  <button
                    key={i.path}
                    type="button"
                    aria-label={`Ver imagen ${index + 1} de ${gallery.length}`}
                    aria-pressed={activeImage === index}
                    onClick={() => setImageIndex(index)}
                  >
                    <ProductPhoto id={p.id} path={i.path} demo={p.is_demo} title={i.alt || p.title} exact />
                  </button>
                ))}
              </div>
            )}
            <div className="product-auxiliary" role="group" aria-label="Acciones del producto">
              {p.slug && (
                <ProductShare
                  key={selected}
                  variantId={variants.length > 1 && variant?.active ? variant.id : undefined}
                  slug={p.slug}
                  productId={p.id}
                  title={catalogText(p.title, p.is_demo, p.id) ?? p.title}
                />
              )}
              <Favorite id={p.id} title={p.title} />
            </div>
          </div>
          {viewer && viewer.variant === selected && gallery[viewer.index] && (
            <GalleryViewer photos={gallery} initial={viewer.index} title={p.title} id={p.id} demo={p.is_demo} onClose={leaveViewer} />
          )}
          {choicePhotoNotice && (
            <p className="muted" data-testid="product-photo-notice">
              {choicePhotoNotice}
            </p>
          )}
          {reference && (
            <details className="image-credits">
              <summary>Acerca de esta imagen</summary>
              <p>{reference.disclosure}</p>
              {reference.author && (
                <p>
                  {reference.author}{' '}
                  {reference.license && (
                    <>
                      ·{' '}
                      <a href={reference.licenseUrl} target="_blank" rel="noreferrer">
                        {reference.license}
                      </a>
                    </>
                  )}
                </p>
              )}
              {reference.additionalSources?.map((source) => (
                <a key={source.url} href={source.url} target="_blank" rel="noreferrer">
                  {source.label}
                </a>
              ))}
              {reference.originUrl && (
                <a href={reference.originUrl} target="_blank" rel="noreferrer">
                  Fuente original
                </a>
              )}
            </details>
          )}
        </section>
        <section className="product-information">
          <header className="product-identity">
            <div className="identity-context">
              <span className="eyebrow" data-category-only={!brand || undefined}>{brand || p.category_name}</span>
              {rating && <a href="#opiniones" className="product-rating-link">
                <Star size={15} aria-hidden="true" />
                <span>{rating.ratingValue.toFixed(1).replace('.', ',')}</span>
                <span className="sr-only"> de 5 en </span>({rating.ratingCount})<span className="sr-only"> calificaciones</span>
              </a>}
            </div>
            <h1>{catalogText(p.title, p.is_demo, p.id)}</h1>
          </header>
          <div className="product-offer-panel">
            <div className="detail-purchase">
              <div className="detail-pricing">
                <div className="price-availability" aria-live="polite" aria-atomic="true">
                  <div className="detail-price">
                    <CatalogPrice usd={resolved.price_usd} compareAt={compareAt} />
                  </div>
                  <div className="stock-status" role="status">
                    {status}
                  </div>
                </div>
                {resolved.conditionLabel && (
                  <p className="detail-condition" data-testid="product-condition">
                    Condición: {resolved.conditionLabel}
                  </p>
                )}
                {installmentPreview && displayedPayments && (
                  <section
                    className="payment-schedule"
                    aria-label="Opción de pago del producto"
                    data-testid="product-installments"
                  >
                    <h2>{displayedPayments.title}</h2>
                    {displayedPayments.distribution && <p>{displayedPayments.distribution}</p>}
                    {displayedPayments.rows.map(({ item, label, due }) => (
                      <div key={item.seq}>
                        <span>
                          {label} · {due}
                        </span>
                        <strong>{money(Number(item.amount_usd))}</strong>
                      </div>
                    ))}
                    <p>{installmentPreview.label}</p>
                  </section>
                )}
              </div>
              {p.subtitle && <p className="product-subtitle">{p.subtitle}</p>}
              <div className="product-meta">
                <SellerLink id={p.store.id} name={p.store.name} slug={p.store.slug} logoPath={p.store.logo_path ?? null}
                  kind={p.store.kind} status={p.store_status} />
                <a href="#preguntas" className="seller-question"><MessageCircle size={16} aria-hidden="true" />Preguntar</a>
              </div>
              {!variant && (
                <p className="notice" role="alert">
                  Esta opción ya no está disponible. Elige otra opción.
                </p>
              )}
              {!isRedundantSingleOption(variants, variant?.id) && (
                singleOption && optionName ? (
                  <div className="variant-picker variant-summary" id="product-options">
                    <span>{attribute === 'Opciones' ? 'Versión' : attribute}</span>
                    <strong>{singleColor && <ColorDot label={singleColor} />}{optionName}</strong>
                  </div>
                ) : <div className="variant-picker" ref={picker} id="product-options">
                  <h2>{presentation.heading}
                    {presentation.prefix && <span className="variant-context">{presentation.prefix}</span>}
                    {presentation.mode === 'list' && <span className="variant-context">{variants.length} {presentation.heading === 'Opciones' ? 'en total' : 'opciones'}</span>}
                  </h2>
                  {presentation.mode === 'list' ? (
                    <OptionList
                      heading={presentation.heading}
                      selected={selected}
                      disabled={add.isPending}
                      onPick={selectVariant}
                      choices={variants.map((v, i) => ({
                        id: v.id,
                        label: (variantDisplayTitle(v.title, v.options) ?? 'Opción ' + (i + 1)) +
                          (v.stock != null && v.stock <= 0 ? ' · Agotado' : ''),
                      }))}
                    />
                  ) : <div role="group" aria-label={presentation.heading} data-options={presentation.mode}>
                    {variants.map((v) => (
                      <button
                        type="button"
                        key={v.id}
                        aria-pressed={v.id === selected}
                        aria-label={
                          presentation.short.has(v.id)
                            ? `${presentation.heading} ${presentation.short.get(v.id)}${v.stock != null && v.stock <= 0 ? ' Agotado' : ''}`
                            : optionColorLabel(v)
                            ? `Color ${variantDisplayTitle(v.title, v.options) ?? 'Opción'}${v.stock != null && v.stock <= 0 ? ' · Agotado' : ''}`
                            : undefined
                        }
                        data-color-choice={optionColorLabel(v) ? '' : undefined}
                        data-available-option={availableOption?.id === v.id || undefined}
                        disabled={add.isPending}
                        onClick={() => {
                          selectVariant(v.id);
                        }}
                      >
                        {optionColorLabel(v) ? <ColorDot label={optionColorLabel(v)!} /> : null}
                        {presentation.short.get(v.id) ?? variantDisplayTitle(v.title, v.options) ?? 'Opción'}{(presentation.short.has(v.id) || optionColorLabel(v)) && v.stock != null && v.stock <= 0 ? ' ' : null}
                        {v.stock != null && v.stock <= 0 && <span className="variant-stock-label">Agotado</span>}
                      </button>
                    ))}
                  </div>}
                  <noscript>
                    <nav className="plain-options" aria-label={presentation.heading}>
                      {variants.map(v => (
                        <a key={v.id} href={productSharePath(p.slug, v.id, p.id)}
                          aria-current={v.id === selected ? 'true' : undefined}>
                          {optionColorLabel(v) && <ColorDot label={optionColorLabel(v)!} />}
                          {variantDisplayTitle(v.title, v.options) ?? 'Opción'}
                          {v.stock != null && v.stock <= 0 && ' · Agotado'}
                        </a>
                      ))}
                    </nav>
                  </noscript>
                  {variant && variants.length > 1 && !gallery.length && (
                    <p className="choice-photo-hint">Sin foto de esta opción</p>
                  )}
                </div>
              )}
              {resolved.canBuy && max > 1 && <p className="mobile-limit">Hasta {max} unidades por pedido</p>}
              {(stage || p.store.shipping_info) && (
                <div className="detail-delivery">
                  <details className="shipping-details">
                    <summary>
                      <span>
                        {stage ? (
                          <>
                            <DeliveryStage inline availability={p.availability} minimum={p.lead_min_days} maximum={p.lead_max_days} />
                            <span className="dispatch-explanation">Envío y fecha de entrega según tu dirección</span>
                          </>
                        ) : 'Información de entrega'}
                      </span>
                    </summary>
                    {stage && <p>El tiempo de preparación es previo al envío. Al elegir tu dirección verás el costo y la fecha estimada de entrega.</p>}
                    {p.store.shipping_info && <p>{p.store.shipping_info}</p>}
                  </details>
                </div>
              )}
              {catalogSample(p.id, p.is_demo) && !localExhibition && (
                <p className="notice">Producto de muestra. No es una oferta comercial pública.</p>
              )}
              {quantity > max && resolved.canBuy && (
                <p className="notice" role="alert">
                  El inventario cambió. Confirma de nuevo la cantidad.
                </p>
              )}
              {installmentPreview && displayedPayments && (
                <div className="detail-installment-action">
                  <button
                    type="button"
                    className="button secondary"
                    data-testid="product-buy-three-parts"
                    disabled={!ready || (session ? cartSyncing || !!cartSyncError : !guest.ready || !!guest.error) || !canBuy || add.isPending}
                    onClick={() => addSelection('three_parts')}
                  >
                    {add.isPending ? 'Agregando…' : 'Comprar en 3 pagos'} <ArrowRight size={16} />
                  </button>
                </div>
              )}
              <noscript>
                <p className="plain-notice">Activa JavaScript para comprar, preguntar o leer las opiniones.</p>
              </noscript>
              <div className="purchase-action" ref={purchaseAction}>
                <div className="purchase-context" role="group" aria-label="Oferta seleccionada" aria-live="polite">
                  <CatalogPrice usd={resolved.price_usd} compareAt={compareAt} />
                  <div className="purchase-selection">
                    {variants.length > 1 ? (
                      <button type="button" className="purchase-option" disabled={add.isPending}
                        aria-controls="product-options" onClick={focusVariant}
                        aria-label={optionName ? `Cambiar opción, seleccionada: ${optionName}, ${statusName}` : `Elegir opción, ${statusName}`}>
                        <span className="purchase-option-label"><span>{optionSummary || 'Elegir opción'}</span></span>{' '}
                        {status}
                      </button>
                    ) : status}
                  </div>
                </div>
                {alternative && !canBuy ? (
                  <div className="purchase-controls">
                    <Link className="button" prefetch={false} href={alternative.href}>
                      {alternative.label} <ArrowRight size={18} aria-hidden="true" />
                    </Link>
                  </div>
                ) : availableOption ? (
                  <div className="purchase-controls">
                    <button type="button" className="button secondary" onClick={focusVariant} aria-controls="product-options">
                      {attribute === 'Color' ? 'Elegir otro color' : 'Elegir otra opción'} <ArrowRight size={17} aria-hidden="true" />
                    </button>
                  </div>
                ) : <div className="purchase-controls">
                  <div className="purchase-quantity">
                    <span>Cantidad {resolved.canBuy && <span className="quantity-limit">· Máx. {max}</span>}</span>
                    <QuantityControl
                      quantity={quantity}
                      maximum={max}
                      label={p.title}
                      editable={resolved.canBuy && availability.purchasable}
                      pending={add.isPending}
                      onChange={(value) => {
                        setQuantity(value);
                        add.reset();
                      }}
                    />
                  </div>
                  <button
                    className="button"
                    data-added={added || undefined}
                    aria-busy={add.isPending}
                    disabled={!added && (!ready || (session ? cartSyncing || !!cartSyncError : !guest.ready || !!guest.error) || !canBuy || add.isPending)}
                    onClick={() => addSelection()}
                  >
                    {added ? <Check size={18} aria-hidden="true" /> : <ShoppingBag size={18} aria-hidden="true" />}
                    {added ? 'Ver carrito' : add.isPending ? 'Agregando…' : cartSyncing ? 'Actualizando carrito…' : canBuy ? 'Agregar al carrito' : 'No disponible'}
                  </button>
                </div>}
                <div className="purchase-feedback">
                  {session && cartSyncError && (
                    <p role="alert" className="error">
                      Hay productos por guardar. <Link prefetch={false} href="/carrito">Revisar carrito</Link>
                    </p>
                  )}
                  {!session && guest.error && <p role="alert" className="error">{guest.error.message}</p>}
                  {add.isError && !cartSyncError && (
                    <p role="alert" className="error">
                      {add.error.message} <Link prefetch={false} href="/carrito">Revisar carrito</Link>
                    </p>
                  )}
                  {added && add.data && (add.data.quantity !== quantity || add.data.replayed)
                    ? <p role="status">{add.data.replayed ? 'Se recuperó la confirmación. ' : ''}El carrito registró {add.data.quantity} {add.data.quantity === 1 ? 'unidad' : 'unidades'} de esta opción.</p>
                    : <span className="sr-only" role="status">{added ? 'Agregado al carrito' : ''}</span>}
                </div>
              </div>
            </div>
            {selectedMetadata?.sku && (
              <p className="detail-reference muted">
                Referencia <span>{selectedMetadata.sku}</span>
              </p>
            )}
            <PurchaseHelp from={productSharePath(p.slug, variant?.id, p.id)} />
          </div>
        </section>
      </div>
      <ProductContent
        title={catalogText(p.title, p.is_demo, p.id) || undefined}
        intro={p.subtitle}
        description={catalogText(p.description ?? '', p.is_demo, p.id)}
        highlights={p.highlights?.map((h) => catalogText(h, p.is_demo) ?? h)}
        seller={storeDisplayName(p.store)}
      />
      <ProductReviews productId={p.id} slug={p.slug} routePath={routePath} store={{ ...p.store, status: p.store_status }} />
      <ProductQuestions productId={p.id} slug={p.slug} routePath={routePath} seller={storeDisplayName(p.store)} store={{ ...p.store, status: p.store_status }} />
      {p.related.length > 0 && (
        <section className="catalog-section product-suggestions" aria-labelledby="more-products">
          <div className="section-heading">
            <h2 id="more-products">{bySeller ? 'Más de ' + storeDisplayName(p.store)
              : p.category_name ? 'Más en ' + p.category_name : 'Otros productos'}</h2>
            <Link prefetch={false} href={bySeller ? publicStorePath(p.store)
              : p.category_slug ? '/buscar?category=' + encodeURIComponent(p.category_slug) : '/buscar'}>
              {bySeller ? 'Ver tienda' : p.category_slug ? 'Ver categoría' : 'Ver catálogo'} <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <ProductGrid products={p.related} metadata={relatedMetadata} eager={false} />
        </section>
      )}
    </div>
  );
}

'use client';
import { useLayoutEffect, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { CatalogMetadata, ProductDetail } from '@kora/api';
import { D, photoChoiceNotice, resolveProductSelection, variantAttributeLabel, variantDisplayTitle } from '@kora/core';
import Link from 'next/link';
import { ArrowUpRight, Check, Package, ShoppingBag } from 'lucide-react';
import { addCatalogSelection } from '@/lib/cart-intents';
import { useAccount } from '@/lib/providers';
import { useGuestCartState } from '@/lib/guest-hooks';
import { reviewedSelectionInput, previousPrice, isRedundantSingleOption, optionPresentation } from '@/lib/catalog-selection';
import { catalogText, catalogSample } from '@/lib/photos';
import { productSharePath } from '@/lib/product-link';
import { storefrontDispatch } from '@/lib/dispatch';
import { storeDisplayName } from '@/lib/store-presentation';
import { money } from '@/lib/format';
import { ProductPhoto } from './photo';
import { QuantityControl } from './quantity-control';
import { ColorDot, optionColorLabel } from './color-dot';
import { CatalogPrice } from './catalog-price';
import { OfferStatus, OptionList } from './offer';
import { publishedColorAxis } from '@/lib/catalog-copy';

function units(n: number) {
  return n === 1 ? '1 unidad' : n + ' unidades';
}

export function QuickDetail({
  product: p,
  metadata,
  preview,
  replace,
  leave,
  dismiss,
}: {
  product: ProductDetail;
  metadata: CatalogMetadata;
  preview: { price: number; variant: string };
  replace: boolean;
  leave: () => void;
  dismiss: () => void;
}) {
  const { session, ready, retryCartSync, cartSyncing, cartSyncError } = useAccount();
  const guest = useGuestCartState();
  const qc = useQueryClient();
  const [selected, select] = useState(preview.variant);
  const [quantity, change] = useState(1);
  const adding = useRef(false);
  const input = reviewedSelectionInput(p, metadata);
  const variants = metadata.variants
    .filter((option) => option.active)
    .map((option) => ({ ...option, id: option.variant_id }));
  const title = catalogText(p.title, p.is_demo, p.id) || p.title;
  const choice = resolveProductSelection(input, selected);
  const current = variants.find((v) => v.id === selected);
  const canBuy = !!current && choice.canBuy && !catalogSample(p.id, p.is_demo);
  const previous = previousPrice(p, metadata, current?.id, choice.price_usd);
  const priceChanged = canBuy && selected === preview.variant && preview.price !== choice.price_usd;
  const already = !session ? (guest.data.find((v) => v.variant_id === selected)?.quantity ?? 0) : 0;
  const max = Math.max(0, choice.maxQuantity - already);
  const full = canBuy && max === 0 && already > 0;
  const path = !current
    ? null
    : choice.mediaState === 'unclassified'
      ? (metadata.general_images?.[0]?.path ?? null)
      : (choice.cover?.path ?? null);
  const notice = photoChoiceNotice({
    selectedVariantId: current?.id,
    variants,
    mediaState: choice.mediaState,
    imagePath: path,
  });
  const detail = productSharePath(p.slug, current?.id, p.id);
  const stage = canBuy ? storefrontDispatch(p.availability, p.lead_min_days, p.lead_max_days) : null;
  const options = variants.length > 0 && !isRedundantSingleOption(variants, current?.id);
  const declared = variantAttributeLabel(p.option_names, variants);
  const attribute = declared === 'Opciones' && variants.length && variants.every((v) => optionColorLabel(v))
    ? 'Color' : declared;
  const presentation = optionPresentation(variants, attribute, publishedColorAxis(p, variants.length));
  const mutationKey = ['cart-write', session?.user.id ?? 'guest'];
  const add = useMutation({
    networkMode: 'always',
    retry: false,
    mutationKey,
    mutationFn: async (value: { quantity: number; variantId: string }) => {
      if (session && !navigator.onLine) throw new Error('Sin conexión. Vuelve a conectarte para agregar el producto.');
      if (qc.isMutating({ mutationKey }) > 1)
        throw new Error('Estamos actualizando el carrito. Inténtalo de nuevo en un momento.');
      return addCatalogSelection(
        p,
        metadata,
        value,
        session?.user.id,
        () => qc.invalidateQueries({ queryKey: ['cart', session?.user.id] }),
        retryCartSync,
      );
    },
    onSettled: () => {
      adding.current = false;
    },
  });
  const busy = add.isPending;
  const confirmed = add.isSuccess;
  const receipt = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!confirmed || !receipt.current) return;
    receipt.current.focus({ preventScroll: true });
    receipt.current.scrollIntoView({ block: 'nearest' });
  }, [confirmed]);
  const allowed =
    ready &&
    (session ? !cartSyncing && !cartSyncError : guest.ready && !guest.error) &&
    canBuy &&
    !busy &&
    quantity <= max;
  function submit() {
    if (adding.current || confirmed || !allowed) return;
    adding.current = true;
    add.mutate({ variantId: selected, quantity });
  }
  function choose(id: string) {
    if (adding.current || selected === id || !resolveProductSelection(input, id).canBuy) return;
    select(id);
    change(1);
    add.reset();
  }
  const selectedLabel = current ? variantDisplayTitle(current.title, current.options) : null;
  return (
    <>
      <div className="quick-content">
        <div className="quick-product">
          {path ? (
            <ProductPhoto id={p.id} path={path} demo={p.is_demo} priority exact title={title} variant={current?.id} />
          ) : (
            <div className="quick-no-photo">
              <Package size={24} aria-hidden />
              <span>Sin foto de esta opción</span>
            </div>
          )}
          <div className="quick-summary">
            <p>
              {storeDisplayName(p.store)}
              {choice.conditionLabel ? ' · ' + choice.conditionLabel : ''}
            </p>
            <h3>{title}</h3>
            {current && (
              <div aria-live="polite" aria-atomic="true" className="quick-price">
                <CatalogPrice usd={choice.price_usd} compareAt={previous} />
              </div>
            )}
          </div>
        </div>
        {confirmed ? (
          <div className="quick-confirmed" role="status" ref={receipt} tabIndex={-1}>
            <Check size={21} aria-hidden />
            <div>
              <b>{add.data.replayed ? 'Confirmación recuperada' : 'Carrito actualizado'}</b>
              <p>
                {selectedLabel ? selectedLabel + ' · ' : ''}
                {add.data.replayed
                  ? (add.data.quantity === 1 ? 'Se registró ' : 'Se registraron ') +
                    units(add.data.quantity) +
                    ' en ese momento.'
                  : units(add.data.quantity) + ' en el carrito.'}
              </p>
            </div>
          </div>
        ) : (
          <>
            {priceChanged && (
              <p className="quick-note" role="status">
                El precio cambió desde que abriste el listado. Antes figuraba en {money(preview.price)}.
              </p>
            )}
            {options && (
              <fieldset className="quick-options" disabled={busy}>
                <legend>{presentation.heading}
                  {presentation.prefix && <span className="variant-context">{presentation.prefix}</span>}
                  {presentation.mode === 'list' && <span className="variant-context">{variants.length} {presentation.heading === 'Opciones' ? 'en total' : 'opciones'}</span>}
                </legend>
                {presentation.mode === 'list' ? (
                  <OptionList
                    heading={presentation.heading}
                    selected={selected}
                    disabled={busy}
                    onPick={choose}
                    choices={variants.map((v, i) => {
                      const sold = !resolveProductSelection(input, v.id).canBuy;
                      return {
                        id: v.id,
                        label: (variantDisplayTitle(v.title, v.options) ?? 'Opción ' + (i + 1)) +
                          (sold ? (v.stock === 0 ? ' · Agotado' : ' · No disponible') : ''),
                        disabled: sold,
                      };
                    })}
                  />
                ) : <div data-options={presentation.mode}>
                  {variants.map((v, i) => {
                    const option = resolveProductSelection(input, v.id);
                    const name = variantDisplayTitle(v.title, v.options) ?? 'Opción ' + (i + 1);
                    const color = optionColorLabel(v);
                    const sold = !option.canBuy;
                    return (
                      <button
                        type="button"
                        key={v.id}
                        disabled={sold}
                        data-unavailable={sold || undefined}
                        aria-pressed={selected === v.id}
                        onClick={() => choose(v.id)}
                      >
                        {color ? <ColorDot label={color} /> : null}
                        <span>
                          {presentation.short.get(v.id) ?? name}
                          {sold ? ' · ' + (v.stock === 0 ? 'Agotado' : 'No disponible') : ''}
                        </span>
                      </button>
                    );
                  })}
                </div>}
              </fieldset>
            )}
            {notice && <p className="quick-note">{notice}</p>}
            {!canBuy ? (
              <p role="status" className="quick-note">
                {variants.some((v) => resolveProductSelection(input, v.id).canBuy) && !catalogSample(p.id, p.is_demo)
                  ? 'La opción del listado ya no está disponible. Elige otra para continuar.'
                  : 'Este producto no está disponible para agregar ahora.'}
              </p>
            ) : (
              <>
                <div className="quick-status">
                  <OfferStatus availability={p.availability} stock={choice.stock} />
                  {stage && <span>{stage}</span>}
                </div>
                {full && (
                  <p className="quick-note" role="status">
                    Ya tienes {units(already)} en el carrito. El máximo actual es {units(choice.maxQuantity)}.
                  </p>
                )}
                {!full && quantity > max && !busy && (
                  <p className="quick-warning" role="alert">
                    Cambió la cantidad del carrito. Puedes agregar hasta {units(max)} más.
                  </p>
                )}
              </>
            )}
            {!session && guest.error && (
              <p className="quick-warning" role="alert">
                {guest.error.message}
              </p>
            )}
          </>
        )}
        <Link className="quick-detail" prefetch={false} href={detail} replace={replace} onNavigate={leave}>
          Ver ficha completa <ArrowUpRight size={16} aria-hidden />
        </Link>
      </div>
      <div className="quick-footer">
        {(cartSyncError || add.isError) && (
          <p className="quick-warning" role="alert">
            {cartSyncError ? 'Hay productos por guardar.' : add.error?.message}{' '}
            <Link href="/carrito" prefetch={false} replace={replace} onNavigate={leave}>
              Revisar carrito
            </Link>
          </p>
        )}
        {confirmed || full ? (
          <div className="quick-success">
            <button className="button secondary" type="button" onClick={dismiss}>
              Seguir viendo
            </button>
            <Link className="button" href="/carrito" prefetch={false} replace={replace} onNavigate={leave}>
              Ver carrito
            </Link>
          </div>
        ) : canBuy ? (
          <div className="quick-order">
            <div className="quick-count">
              <span>
                Cantidad · Máx. {max}
                {already > 0 ? ' más' : ''}
              </span>
              <span aria-live="polite">
                {quantity > 1 && choice.price_usd != null
                  ? 'Subtotal ' + money(D(choice.price_usd).times(quantity).toNumber())
                  : already > 0
                    ? units(already) + ' en el carrito'
                    : ''}
              </span>
            </div>
            <QuantityControl
              label={title}
              quantity={quantity}
              editable
              maximum={max}
              pending={busy}
              onChange={(n) => {
                if (!adding.current) {
                  change(n);
                  add.reset();
                }
              }}
            />
            <button
              type="button"
              className="button"
              data-testid="quick-add"
              onClick={submit}
              disabled={!allowed}
              aria-busy={busy}
            >
              <ShoppingBag size={18} aria-hidden />
              {busy ? 'Agregando…' : cartSyncing ? 'Actualizando carrito…' : 'Agregar al carrito'}
            </button>
          </div>
        ) : (
          <button className="button secondary" onClick={dismiss} type="button">
            Seguir viendo
          </button>
        )}
      </div>
    </>
  );
}

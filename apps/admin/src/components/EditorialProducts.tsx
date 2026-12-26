'use client';
import { useState, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowUp, ArrowDown, Plus, Trash2 } from 'lucide-react';
import { MODERATION_LABEL } from '@kora/core';
import { Badge, Button, Card, ErrorBox, Field, Input, Loading, Thumb } from './ui';
import { Pagination } from './Pagination';
import { moveItem, visibleCard, type EditorialCard } from '@/lib/editorial';
import { findCards } from '@/lib/editorial-data';
import { moveCatalogPage } from '@/lib/product-filters';
import { money } from '@/lib/format';
import { catalogImage } from '@/lib/kora';

export function MoveButtons({
  title,
  index,
  ids,
  change,
  remove,
}: {
  title: string;
  index: number;
  ids: string[];
  change: (next: string[]) => void;
  remove?: () => void;
}) {
  return (
    <div className="editorial-arrows">
      <button
        type="button"
        disabled={index === 0}
        aria-label={'Subir ' + title}
        onClick={() => change(moveItem(ids, index, -1))}
      >
        <ArrowUp size={17} aria-hidden />
      </button>
      <button
        type="button"
        disabled={index === ids.length - 1}
        aria-label={'Bajar ' + title}
        onClick={() => change(moveItem(ids, index, 1))}
      >
        <ArrowDown size={17} aria-hidden />
      </button>
      {remove && (
        <button type="button" className="remove" aria-label={'Quitar ' + title} onClick={remove}>
          <Trash2 size={16} aria-hidden />
        </button>
      )}
    </div>
  );
}
export function ProductRow({ card }: { card?: EditorialCard }) {
  if (!card) return <span>Producto no disponible</span>;
  return (
    <div className="editorial-product">
      <Thumb src={catalogImage(card.image_path)} alt="" size={40} />
      <div className="min-w-0">
        <strong>{card.title}</strong>
        <p>
          {card.store_name}
          {card.price_usd != null ? ' · ' + money(card.price_usd, 'USD') : ''}
        </p>
        {!visibleCard(card) && (
          <Badge tone="warning">
            {card.store_status !== 'active'
              ? 'Tienda inactiva'
              : (MODERATION_LABEL[card.moderation_status as keyof typeof MODERATION_LABEL] ?? 'Sin publicar')}
          </Badge>
        )}
      </div>
    </div>
  );
}

export function EditorialProducts({
  actor,
  cards,
  ids,
  change,
}: {
  actor: string;
  cards: EditorialCard[];
  ids: string[];
  change: (next: string[], added?: EditorialCard) => void;
}) {
  const [input, setInput] = useState('');
  const [term, setTerm] = useState('');
  const [page, setPage] = useState(0);
  const [notice, setNotice] = useState('');
  const top = useRef<HTMLDivElement>(null);
  const query = input.trim();
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setTerm(query);
      setPage(0);
    }, 240);
    return () => clearTimeout(timer);
  }, [query]);
  const search = useQuery({
    queryKey: ['collection-search', actor, term, page],
    enabled: term.length >= 2 && query === term,
    queryFn: ({ signal }) => findCards(term, page, signal),
  });
  const byId = new Map(cards.map((c) => [c.id, c]));
  const count = ids.filter((id) => {
    const p = byId.get(id);
    return !!p && visibleCard(p);
  }).length;
  return (
    <Card title={'Productos (' + ids.length + ')'}>
      <div ref={top} tabIndex={-1} className="scroll-mt-20 outline-none">
        <Field
          label="Buscar productos para agregar"
          hint={query && query.length < 2 ? 'Escribe al menos dos caracteres.' : undefined}
        >
          <Input
            type="search"
            value={input}
            placeholder="Nombre del producto"
            onChange={(e) => {
              setInput(e.target.value);
              setNotice('');
            }}
          />
        </Field>
        {query.length >= 2 ? (
          <div className="editorial-results">
            {query !== term || search.isPending ? (
              <Loading rows={2} />
            ) : search.isError ? (
              <ErrorBox error={search.error} onRetry={() => search.refetch()} />
            ) : !search.data?.length ? (
              <p role="status">Sin resultados. Prueba con otro nombre.</p>
            ) : (
              <ul>
                {search.data.slice(0, 8).map((card) => {
                  const chosen = ids.includes(card.id);
                  return (
                    <li key={card.id}>
                      <ProductRow card={card} />
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        icon={chosen ? undefined : Plus}
                        disabled={chosen}
                        aria-label={(chosen ? 'Ya agregado · ' : 'Agregar ') + card.title}
                        onClick={() => {
                          change([...ids, card.id], card);
                          setNotice(card.title + ' se agregó al borrador.');
                        }}
                      >
                        {chosen ? 'Agregado' : 'Agregar'}
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}
            <Pagination
              label="productos para la colección"
              page={page}
              more={(search.data?.length ?? 0) > 8}
              busy={search.isFetching}
              change={(n) => moveCatalogPage(top.current, () => setPage(n))}
            />
          </div>
        ) : null}
      </div>
      <p className="editorial-status" aria-live="polite">
        {notice}
      </p>
      {ids.length ? (
        <>
          <p className="mb-1 text-[13px] text-ink-2">
            {count} de {ids.length} con ficha publicada y tienda activa. Las flechas cambian el orden del borrador.
          </p>
          <ol className="editorial-items">
            {ids.map((id, i) => {
              const card = byId.get(id);
              const title = card?.title ?? 'producto ' + (i + 1);
              return (
                <li key={id}>
                  <div className="editorial-number">{i + 1}</div>
                  <ProductRow card={card} />
                  <MoveButtons
                    title={title}
                    ids={ids}
                    index={i}
                    change={(next) => {
                      change(next);
                      setNotice(title + ' · puesto ' + (next.indexOf(id) + 1) + ' de ' + next.length);
                    }}
                    remove={() => {
                      change(ids.filter((x) => x !== id));
                      setNotice('Se quitó ' + title + ' del borrador. Sigue en el catálogo.');
                    }}
                  />
                </li>
              );
            })}
          </ol>
        </>
      ) : (
        <p className="py-3 text-sm text-ink-3">
          Agrega productos a esta colección. Podrás cambiar el orden antes de mostrarla.
        </p>
      )}
    </Card>
  );
}

import { storefrontDispatch } from '@/lib/dispatch';
import { StoreIdentity } from './store-badge';
import { storeDisplayName } from '@/lib/store-presentation';
import { StoreAvatar } from './store-avatar';
import Link from 'next/link';
import { ArrowRight, CircleHelp, Package, Store, Undo2 } from 'lucide-react';
import {
  presentOfferAvailability,
  publicStorePath,
  sourceDescriptionSections,
  type Availability,
} from '@kora/core';

export function OfferStatus({
  availability,
  stock,
  issue,
  overlay = false,
}: {
  availability: Availability;
  stock?: number | null;
  issue?: string | null;
  overlay?: boolean;
}) {
  const state = presentOfferAvailability(availability, stock, issue);
  return (
    <span
      className={overlay ? 'product-status-badge' : 'product-status-badge detail-status'}
      data-tone={state.tone}
      data-testid="product-availability"
    >
      {state.label}
    </span>
  );
}

export function SellerLink({ id, name, slug, kind, status, logoPath }: {
  id?: string; name: string; slug: string; kind?: string; status?: string | null; logoPath?: string | null;
}) {
  return (
    <div className="seller-link">
      {logoPath !== undefined ? <StoreAvatar id={id} name={storeDisplayName({ id, name })} path={logoPath} /> : <Store size={17} aria-hidden="true" />}
      <StoreIdentity store={{ id, name, kind, status }} href={publicStorePath({ id, slug })}
        caption={logoPath !== undefined ? <>Vendido por<span className="sr-only"> · Ver tienda </span></>
          : <span className="sr-only">Ver tienda </span>} as="strong" linkClassName="seller-profile-link"
        trailing={<ArrowRight className="seller-profile-arrow" size={15} aria-hidden="true" />} />
    </div>
  );
}

export function DeliveryStage({
  availability,
  minimum,
  maximum,
  inline,
}: {
  inline?: boolean;
  availability: Availability;
  minimum?: number | null;
  maximum?: number | null;
}) {
  const stage = storefrontDispatch(availability, minimum, maximum);
  const Tag = inline ? 'span' : 'p';
  return stage ? (
    <Tag className="dispatch-stage">
      <Package size={16} aria-hidden="true" />
      <span>{stage}</span>
    </Tag>
  ) : null;
}

export function PurchaseHelp({ from }: { from?: string } = {}) {
  const context = from ? '?desde=' + encodeURIComponent(from) : '';
  return (
    <nav className="purchase-help" aria-label="Ayuda para tu compra">
      <Link prefetch={false} href={'/devoluciones' + context}>
        <Undo2 size={16} aria-hidden="true" />
        <span>Devoluciones<span className="help-extra"> y garantías</span></span>
      </Link>
      <Link prefetch={false} href={'/contacto' + context}>
        <CircleHelp size={16} aria-hidden="true" />
        <span>Ayuda<span className="help-extra"> con tu compra</span></span>
      </Link>
    </nav>
  );
}

const featureKey = (value: string) => value.trim().replace(/^[•\-–]\s+/, '').replace(/\s+/g, ' ')
  .replace(/\.$/, '').normalize('NFC').toLowerCase();

export function ProductContent({
  title,
  intro,
  description,
  highlights,
  seller,
}: {
  title?: string;
  intro?: string | null;
  description?: string | null;
  highlights?: string[] | null;
  seller: string;
}) {
  // Keep seller statements in full. Only identical standalone features can be
  // combined. A measurement in a table or a condition in a policy has context.
  const seen = new Set([featureKey(intro ?? ''), '']);
  const keep = (text: string) => {
    const key = featureKey(text);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  };
  const headingKey = (value: string) => featureKey(value).replace(/\s+[-–—·]\s+/g, ' ');
  const features = (highlights ?? []).filter(keep);
  const prose: string[] = [];
  const topics = [];
  for (const section of sourceDescriptionSections(description)) {
    if (!section.heading) {
      const lines = title && section.lines[0] && headingKey(section.lines[0]) === headingKey(title)
        ? section.lines.slice(1) : section.lines;
      if (lines.length && lines.every(line => /^[•\-–]\s+/.test(line))) {
        for (const line of lines) if (keep(line)) features.push(line.replace(/^[•\-–]\s+/, ''));
      } else prose.push(...lines.filter(line => !seen.has(featureKey(line))));
    } else if (/^características/i.test(section.heading) && section.lines.length &&
      section.lines.every(line => /^[•\-–]\s+/.test(line))) {
      for (const line of section.lines) if (keep(line)) features.push(line.replace(/^[•\-–]\s+/, ''));
    } else {
      topics.push(section);
    }
  }
  const preview = features.slice(0, features.length === 4 ? 4 : 3);
  const rest = features.slice(preview.length);
  if (!preview.length && !prose.length && !topics.length) return null;
  const long = rest.length > 0 || prose.join(' ').length > 240 || prose.length > 3;
  const text = (
    <>
      {prose.length > 0 && <DescriptionLines lines={prose} specifications={false} />}
      {rest.length > 0 && <ul className="description-list">{rest.map((value, i) => <li key={i}>{value}</li>)}</ul>}
    </>
  );
  return (
    <section className="detail-description" id="product-content" aria-labelledby="product-content-title">
      <header>
        <h2 id="product-content-title">Sobre este producto</h2>
        <p>Información publicada por {seller}</p>
      </header>
      {preview.length > 0 && (
        <ul className="product-highlights">
          {preview.map((value, i) => <li key={i}>{value}</li>)}
        </ul>
      )}
      {!long && prose.length > 0 && <div className="description-intro">{text}</div>}
      {(long || topics.length > 0) && (
        <div className="description-sections">
          {long && <details className="description-section">
            <summary>{prose.length ? 'Descripción completa' : 'Más características'}</summary>
            <div className="description-intro">{text}</div>
          </details>}
          {topics.map(({ heading, lines }, index) => {
            const specs = /^(especificaciones|ficha técnica)/i.test(heading!);
            const content = <DescriptionLines lines={lines} specifications={specs} />;
            return lines.length && (long || preview.length || prose.length || topics.length > 1 || lines.length > 4) ? (
              <details className="description-section" key={index}>
                <summary>{heading}</summary>
                {content}
              </details>
            ) : (
              <section className="description-section" key={index}>
                <h3>{heading}</h3>
                {content}
              </section>
            );
          })}
        </div>
      )}
    </section>
  );
}

function DescriptionLines({ lines, specifications }: { lines: string[]; specifications: boolean }) {
  const blocks: { list: boolean; lines: string[] }[] = [];
  for (const line of lines) {
    const list = /^[•\-–]\s+/.test(line);
    const text = list ? line.replace(/^[•\-–]\s+/, '') : line;
    const previous = blocks[blocks.length - 1];
    if (list && previous?.list) previous.lines.push(text);
    else blocks.push({ list, lines: [text] });
  }
  return blocks.map((block, index) => {
    if (!block.list) return <p key={index}>{block.lines[0]}</p>;
    if (specifications && block.lines.every((text) => text.indexOf(':') > 0)) {
      return (
        <dl key={index} className="specifications">
          {block.lines.map((text, row) => {
            const separator = text.indexOf(':');
            return (
              <div className="specification" key={row}>
                <dt>{text.slice(0, separator)}</dt>
                <dd>{text.slice(separator + 1).trim()}</dd>
              </div>
            );
          })}
        </dl>
      );
    }
    return (
      <ul key={index} className="description-list">
        {block.lines.map((text, row) => (
          <li key={row}>{text}</li>
        ))}
      </ul>
    );
  });
}

/** Keep long option lists keyboard and touch accessible with the platform picker. */
export function OptionList({ heading, selected, choices, disabled, onPick }: {
  heading: string;
  selected: string;
  choices: { id: string; label: string; disabled?: boolean }[];
  disabled: boolean;
  onPick: (id: string) => void;
}) {
  const current = choices.find((v) => v.id === selected);
  return (
    <label className="variant-list">
      <span aria-hidden="true">{current?.label ?? 'Elige una opción'}</span>
      <select
        aria-label={heading}
        disabled={disabled}
        value={current?.id ?? ''}
        onChange={(event) => {
          const next = choices.find((v) => v.id === event.currentTarget.value);
          if (next && !next.disabled && !disabled) onPick(next.id);
        }}
      >
        {!current && <option disabled value="">Elige una opción</option>}
        {choices.map((v) => (
          <option key={v.id} value={v.id} disabled={v.disabled}>{v.label}</option>
        ))}
      </select>
    </label>
  );
}

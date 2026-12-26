import Link from 'next/link';
import type { CSSProperties } from 'react';
import { photoTones, type PhotoTone } from '@kora/design-tokens';
import { ArrowRight, ChevronDown, Layers3 } from 'lucide-react';
import type { CollectionBlock } from '@kora/api';
import { ProductPhoto } from './photo';
import { LinkProgress } from './link-progress';
import './home-collections.css';

export function HomeCollections({ blocks }: { blocks: CollectionBlock[] }) {
  if (!blocks.length) return null;
  function tile(block: CollectionBlock) {
    const tone = Object.hasOwn(photoTones, block.tone) ? photoTones[block.tone as PhotoTone] : photoTones.lilac;
    const photo = block.products.find((p) => p.image_path && !p.image_path.startsWith('demo/'));
    return (
      <Link
        key={block.id}
        prefetch={false}
        className="selection-link"
        style={{ '--selection-light': tone.bg, '--selection-dark': tone.dark } as CSSProperties}
        href={'/buscar?collection=' + encodeURIComponent(block.slug)}
      >
        <span className="selection-picture" aria-hidden="true">
          {photo ? (
            <ProductPhoto id={photo.id} path={photo.image_path} demo={false} exact title="" />
          ) : (
            <Layers3 size={24} />
          )}
        </span>
        <span className="selection-caption">
          <strong>{block.title}</strong>
          {block.subtitle && <span>{block.subtitle}</span>}
        </span>
        <ArrowRight className="selection-arrow" size={19} aria-hidden="true" />
        <LinkProgress />
      </Link>
    );
  }
  return (
    <section className="wrap catalog-section home-selections" id="colecciones" aria-labelledby="selections-title">
      <div className="section-heading">
        <h2 id="selections-title">Colecciones</h2>
      </div>
      <div className="selection-list">{blocks.slice(0, 3).map(tile)}</div>
      {blocks.length > 3 && (
        <details>
          <summary>
            <span className="selections-expand">
              {blocks.length === 4 ? 'Ver una colección más' : `Ver ${blocks.length - 3} colecciones más`}
            </span>
            <span className="selections-collapse">Mostrar menos</span>
            <ChevronDown size={17} aria-hidden="true" />
          </summary>
          <div className="selection-list">{blocks.slice(3).map(tile)}</div>
        </details>
      )}
    </section>
  );
}

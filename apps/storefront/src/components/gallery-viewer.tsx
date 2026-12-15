'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, X, ZoomIn, ZoomOut } from 'lucide-react';
import { ProductPhoto } from './photo';

type ViewerProps = {
  id: string;
  demo: boolean;
  title: string;
  photos: readonly { path: string; alt?: string | null }[];
  initial: number;
  onClose: (index: number) => void;
};

export function EnlargePhoto({ index, active, onOpen }: { index: number; active: boolean; onOpen: () => void }) {
  return <button type="button" className="gallery-open" aria-label={`Ampliar imagen ${index + 1}`}
    tabIndex={active ? 0 : -1} aria-haspopup="dialog" onClick={onOpen}>
    <span aria-hidden="true"><Maximize2 size={17} /><span>Ampliar</span></span>
  </button>;
}

export function GalleryViewer({ id, demo, title, photos, initial, onClose }: ViewerProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(initial);
  const index = useRef(initial);
  const [zoomed, setZoomed] = useState(false);
  useLayoutEffect(() => {
    const modal = dialog.current;
    const row = track.current;
    if (!row || !modal) return;
    modal.showModal();
    let alignedWidth = 0;
    const align = () => {
      // The first observer delivery can arrive after the user starts a swipe
      // or taps Next. Never cancel that movement when only the height changed.
      const width = row.clientWidth;
      if (!width || width === alignedWidth) return;
      alignedWidth = width;
      row.scrollLeft = width * index.current;
    };
    align();
    const observer = new ResizeObserver(align);
    observer.observe(row);
    return () => {
      observer.disconnect();
      if (modal.open) modal.close();
    };
  }, []);
  useLayoutEffect(() => {
    const frame = track.current?.children[current] as HTMLElement | undefined;
    if (!frame) return;
    frame.scrollTo({
      left: zoomed ? (frame.scrollWidth - frame.clientWidth) / 2 : 0,
      top: zoomed ? (frame.scrollHeight - frame.clientHeight) / 2 : 0,
      behavior: 'instant',
    });
    if (zoomed) frame.focus({ preventScroll: true });
  }, [current, zoomed]);

  function move(offset: number) {
    const row = track.current;
    if (!row || zoomed) return;
    const target = Math.min(photos.length - 1, Math.max(0, current + offset));
    row.scrollTo({ left: row.clientWidth * target,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }

  return <dialog className="gallery-viewer" ref={dialog} aria-label={`Fotos de ${title}`}
    onClose={event => { if (!event.currentTarget.open) onClose(index.current); }}
    onKeyDown={event => {
      if (zoomed || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
      event.preventDefault();
      move(event.key === 'ArrowLeft' ? -1 : 1);
    }}>
    <header>
      <button type="button" aria-label="Cerrar galería" onClick={() => dialog.current?.close()}><X size={23} /></button>
      <strong>{title}</strong>
      <button type="button" aria-label={zoomed ? 'Restablecer tamaño' : 'Acercar foto'}
        onClick={() => setZoomed(value => !value)}>
        {zoomed ? <ZoomOut size={23} /> : <ZoomIn size={23} />}
      </button>
    </header>
    <div className="viewer-track" ref={track} data-zoomed={zoomed || undefined}
      onScroll={event => {
        const row = event.currentTarget;
        if (!row.clientWidth || zoomed) return;
        const next = Math.max(0, Math.min(photos.length - 1, Math.round(row.scrollLeft / row.clientWidth)));
        index.current = next;
        setCurrent(next);
      }}>
      {photos.map((photo, i) => <div key={photo.path + ':' + i} className="viewer-frame"
        tabIndex={zoomed && i === current ? 0 : undefined} aria-hidden={i !== current || undefined}
        onLoadCapture={event => {
          const photo = event.target;
          if (photo instanceof HTMLImageElement && photo.naturalHeight > 0 && photo.naturalWidth > 0) {
            event.currentTarget.style.setProperty('--photo-ratio', String(photo.naturalWidth / photo.naturalHeight));
          }
        }}
        data-zoomed={zoomed && i === current || undefined} onDoubleClick={() => setZoomed(value => !value)}>
        <ProductPhoto id={id} path={photo.path} demo={demo} exact title={photo.alt || title} active={current === i} priority={i === initial} />
      </div>)}
    </div>
    <footer>
      {photos.length > 1 && <button type="button" aria-label="Imagen anterior" disabled={zoomed || current === 0}
        onClick={() => move(-1)}><ChevronLeft size={24} /></button>}
      <span role="status">{zoomed ? 'Desliza para explorar' : `Imagen ${current + 1} de ${photos.length}`}</span>
      {photos.length > 1 && <button type="button" aria-label="Imagen siguiente" disabled={zoomed || current === photos.length - 1}
        onClick={() => move(1)}><ChevronRight size={24} /></button>}
    </footer>
  </dialog>;
}

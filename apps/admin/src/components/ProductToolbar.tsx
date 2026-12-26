'use client';
import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Camera, Check, FileText, Layers3, Tags, Wallet } from 'lucide-react';
import { Button, Select } from './ui';
import { useUnsavedDraft } from './DraftBoundary';

const targets = [
  ['product-info', 'Información', FileText],
  ['product-variants', 'Variantes', Tags],
  ['product-costs', 'Costos', Wallet],
  ['product-photos', 'Fotos', Camera],
  ['product-media', 'Por variante', Layers3],
] as const;

function reveal(section: string, control?: HTMLElement | null) {
  const card = document.getElementById(section);
  const node = control ?? card?.querySelector<HTMLElement>('h2') ?? card;
  if (!node) return;
  if (!control) node.tabIndex = -1;
  node.focus({ preventScroll: true });
  (control ?? card)?.scrollIntoView({ block: control ? 'center' : 'start', behavior: 'instant' });
}

interface Props {
  editing: boolean;
  dirty: boolean;
  mediaDirty: boolean;
  busy: boolean;
  saving: boolean;
  canSave: boolean;
  firstIssue?: string | null;
  variantIssue?: string;
  showIssue: boolean;
  onSave: () => void;
}

/** One action for the general form. Condition and assigned photos keep their own confirmations. */
export function ProductToolbar({
  editing,
  dirty,
  mediaDirty,
  busy,
  saving,
  canSave,
  firstIssue,
  variantIssue,
  showIssue,
  onSave,
}: Props) {
  const [current, setCurrent] = useState('');
  const [jumping, setJumping] = useState(false);
  const bar = useRef<HTMLDivElement>(null);
  useUnsavedDraft(dirty || mediaDirty);
  const options = targets.filter(([id]) => editing || (id !== 'product-costs' && id !== 'product-media'));
  const mediaOnly = mediaDirty && !dirty;
  useEffect(() => {
    if (!jumping) return;
    const raf = requestAnimationFrame(() => {
      const firstInfo = document.querySelector<HTMLElement>('#product-info [aria-invalid="true"]:enabled');
      const variant = variantIssue ? document.querySelector<HTMLElement>('#product-variants ' + variantIssue) : null;
      const other = document.querySelector<HTMLElement>(
        '#product-variants [aria-invalid="true"]:enabled,#product-costs [aria-invalid="true"]:enabled',
      );
      const control = firstInfo ?? variant ?? other;
      const id = control?.closest('section')?.id || (variantIssue ? 'product-variants' : 'product-costs');
      reveal(id, control);
      setJumping(false);
    });
    return () => cancelAnimationFrame(raf);
  }, [jumping, variantIssue]);
  useEffect(() => {
    const update = () => {
      if (!bar.current) return;
      const min = bar.current.getBoundingClientRect().bottom + 4;
      // Two columns can begin at the same point. Prefer the focused card when both are visible.
      const focused = document.activeElement?.closest('section[id^="product-"]');
      if (
        focused &&
        focused.getBoundingClientRect().top < window.innerHeight &&
        focused.getBoundingClientRect().bottom > min
      ) {
        setCurrent(focused.id);
        return;
      }
      const visible = targets.find(([id]) => {
        const rect = document.getElementById(id)?.getBoundingClientRect();
        return rect && rect.top <= min + 36 && rect.bottom > min;
      });
      setCurrent(visible?.[0] ?? '');
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    document.addEventListener('focusin', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      document.removeEventListener('focusin', update);
    };
  }, [editing]);
  return (
    <div className="product-tools" ref={bar}>
      <div className="product-tools-row">
        <nav aria-label="Secciones del producto" className="product-jumps">
          {options.map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              aria-current={id === current ? 'location' : undefined}
              onClick={() => reveal(id)}
            >
              <Icon size={16} aria-hidden />
              {label}
            </button>
          ))}
        </nav>
        <div className="product-jump-select">
          <Select
            aria-label="Ir a sección del producto"
            value=""
            onChange={(e) => {
              if (e.target.value) reveal(e.target.value);
            }}
          >
            <option value="" disabled>
              Sección
            </option>
            {options.map(([id, label]) => (
              <option key={id} value={id}>
                {id === 'product-variants'
                  ? 'Variantes, precio e inventario'
                  : id === 'product-media'
                    ? 'Condición y fotos por variante'
                    : label}
              </option>
            ))}
          </Select>
        </div>
        <Button
          className="product-save"
          type="button"
          loading={saving}
          disabled={busy || mediaOnly}
          onClick={() => {
            onSave();
            if (!canSave) setJumping(true);
          }}
        >
          {editing ? 'Guardar cambios' : 'Crear producto'}
        </Button>
      </div>
      {showIssue && !canSave && firstIssue ? (
        <p className="product-issue" role="alert">
          <AlertCircle size={16} aria-hidden />
          {firstIssue}
        </p>
      ) : mediaOnly ? (
        <button type="button" className="media-reminder" onClick={() => reveal('product-media')}>
          Revisar condición o fotos sin guardar
        </button>
      ) : dirty ? (
        <span role="status" className="product-draft">
          <span aria-hidden />
          {mediaDirty ? 'Cambios generales y por variante sin guardar' : 'Cambios sin guardar'}
        </span>
      ) : saving ? (
        <span role="status" className="product-draft">
          <Check size={14} aria-hidden />
          Guardando…
        </span>
      ) : null}
    </div>
  );
}

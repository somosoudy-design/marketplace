export type FieldDef = {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'int' | 'decimal' | 'select' | 'checks' | 'toggle' | 'json';
  options?: { value: string; label: string }[];
  hint?: string;
  required?: boolean;
  /** empty input is stored as null */
  nullable?: boolean;
  wide?: boolean;
  /** only shown when creating */
  createOnly?: boolean;
};
export type Form = Record<string, string | string[] | boolean>;

const DECIMAL = /^\d{1,8}([.,]\d{1,2})?$/;

export function toForm(fields: FieldDef[], row: Record<string, unknown>): Form {
  const f: Form = {};
  for (const d of fields) {
    const v = row[d.key];
    if (d.type === 'checks') f[d.key] = Array.isArray(v) ? v.map(String) : [];
    else if (d.type === 'toggle') f[d.key] = v === true;
    else if (d.type === 'json') f[d.key] = v == null ? '' : JSON.stringify(v, null, 2);
    else f[d.key] = v == null ? '' : String(v);
  }
  return f;
}

export function fromForm(
  fields: FieldDef[],
  f: Form,
  creating: boolean,
): { values: Record<string, unknown>; error: string | null; key?: string } {
  const values: Record<string, unknown> = {};
  for (const d of fields) {
    if (d.createOnly && !creating) continue;
    const raw = f[d.key];
    if (d.type === 'checks') {
      const arr = raw as string[];
      if (d.required && !arr.length) return { values, key: d.key, error: `Elige al menos una opción en «${d.label}».` };
      values[d.key] = arr;
      continue;
    }
    if (d.type === 'toggle') {
      values[d.key] = raw === true;
      continue;
    }
    const s = String(raw ?? '').trim();
    if (!s) {
      if (d.required) return { values, key: d.key, error: `Completa «${d.label}».` };
      values[d.key] = d.nullable || d.type !== 'text' ? null : '';
      continue;
    }
    if (d.type === 'select' && !d.options?.some((o) => o.value === s))
      return { values, key: d.key, error: 'Elige una opción disponible en «' + d.label + '».' };
    if (d.type === 'int') {
      if (!/^\d{1,6}$/.test(s)) return { values, key: d.key, error: `«${d.label}» debe ser un número entero.` };
      values[d.key] = Number(s);
    } else if (d.type === 'decimal') {
      if (!DECIMAL.test(s))
        return { values, key: d.key, error: `«${d.label}» debe ser un monto con hasta 2 decimales.` };
      if (d.key === 'max_weight_kg' && (Number(s.replace(',', '.')) <= 0 || Number(s.replace(',', '.')) >= 1000000))
        return { values, key: d.key, error: 'Usa un peso mayor que 0 y menor que 1.000.000 kg o deja el campo vacío.' };
      values[d.key] = s.replace(',', '.');
    } else if (d.type === 'json') {
      try {
        values[d.key] = JSON.parse(s);
      } catch {
        return { values, key: d.key, error: `«${d.label}» no es un JSON válido.` };
      }
    } else values[d.key] = s;
  }
  return { values, error: null };
}

export function fieldText(def: FieldDef, value: unknown) {
  if (value === null || value === undefined || value === '') return 'Sin definir';
  if (def.type === 'json') return JSON.stringify(value);
  if (def.type === 'toggle') return value ? 'Sí' : 'No';
  if (def.type === 'checks' || def.type === 'select')
    return (Array.isArray(value) ? value : [value])
      .map((v) => def.options?.find((o) => o.value === String(v))?.label ?? 'Opción sin acceso')
      .join(', ');
  if (def.type === 'decimal') return String(value).replace('.', ',');
  return String(value);
}
export function sameField(def: FieldDef, a: unknown, b: unknown) {
  if ((def.type === 'decimal' || def.type === 'int') && a != null && b != null && a !== '' && b !== '')
    return Number(a) === Number(b);
  return JSON.stringify(a) === JSON.stringify(b);
}
export function configLabel(row: Record<string, unknown>, fields: FieldDef[], fallback: string) {
  const direct = row.name ?? row.label ?? row.description ?? row.key;
  if (typeof direct === 'string' && direct.trim()) return direct;
  const keys = ['zone_id', 'method_id', 'store_id', 'category_id', 'availability', 'origin'];
  return (
    fields
      .filter((d) => keys.includes(d.key) && row[d.key] != null)
      .map((d) => fieldText(d, row[d.key]))
      .join(' · ') || fallback
  );
}
export function methodDataError(rows: ReadonlyArray<{ k: string; v: string }>, required: boolean) {
  if (required && !rows.length) return 'Agrega los datos para recibir pagos o desactiva el método primero.';
  const keys = new Set<string>();
  for (const row of rows) {
    if (!row.k.trim() || !row.v.trim()) return 'Completa o quita las filas vacías de los datos de pago.';
    const key = row.k.trim().normalize('NFC').toLocaleLowerCase('es');
    if (keys.has(key)) return 'Se repite el nombre de un dato de pago. Elige un nombre distinto para cada uno.';
    keys.add(key);
  }
  return null;
}
export function durationText(minutes: number) {
  if (minutes < 60) return minutes + ' min';
  return Math.floor(minutes / 60) + ' h' + (minutes % 60 ? ' ' + (minutes % 60) + ' min' : '');
}

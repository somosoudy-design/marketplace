'use client';

import { useTransition, type FormEvent } from 'react';
import { catalogAmount } from './catalog-price-range';
import { useRouter } from 'next/navigation';

export function catalogDestination(path: string, fields: Iterable<[string, FormDataEntryValue]>) {
  const params = new URLSearchParams();
  for (const [key, raw] of fields) {
    if (typeof raw !== 'string') continue;
    const value = raw.trim();
    if (!value || (key === 'sort' && value === 'relevance')) continue;
    const amount = key === 'min' || key === 'max' ? catalogAmount(value) : undefined;
    params.set(key, amount == null ? value : String(amount));
  }
  return params.size ? path + '?' + params.toString() : path;
}

/** Native GET still works before hydration. Keep the header and cart mounted after it. */
export function useCatalogSubmit() {
  const router = useRouter();
  const [pending, start] = useTransition();
  function submit(event: FormEvent<HTMLFormElement>, replace = false) {
    const form = event.currentTarget;
    const target = new URL(form.action);
    if (event.defaultPrevented || target.origin !== window.location.origin) return;
    const href = catalogDestination(target.pathname, new FormData(form));
    event.preventDefault();
    const field = form.querySelector<HTMLInputElement>('input[type="search"]');
    if (field) {
      field.value = field.value.trim();
      field.blur();
    }
    if (href === window.location.pathname + window.location.search && !window.location.hash) {
      if (!replace) window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }
    start(() => (replace ? router.replace(href) : router.push(href)));
    return true;
  }
  return { pending, submit };
}

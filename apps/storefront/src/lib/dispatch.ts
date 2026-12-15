import { describeDispatchStage, type Availability } from '@kora/core';

/** A preparation window is distinct from the buyer's delivery date. */
export function storefrontDispatch(availability: Availability, min?: number | null, max?: number | null) {
  const stage = describeDispatchStage(availability, min, max);
  if (!stage || min == null || max == null || (availability !== 'available' && availability !== 'on_order')) return stage;
  if (max === 0) return 'Preparación estimada para el mismo día';
  const span = min === max ? String(max) : min === 0 ? 'hasta ' + max : min + ' a ' + max;
  return 'Preparación estimada de ' + span + (max === 1 ? ' día' : ' días');
}

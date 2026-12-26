import { describeDispatchStage, type Availability } from '@kora/core';

/** Web and app present the same preparation window, separate from delivery. */
export function storefrontDispatch(availability: Availability, min?: number | null, max?: number | null) {
  return describeDispatchStage(availability, min, max);
}

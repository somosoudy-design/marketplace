import { publicApi } from '@/lib/server';
import { referenceRateResponse } from '@/lib/public-endpoints';

export async function GET() {
  return referenceRateResponse(pair => publicApi().catalog.rate(pair));
}

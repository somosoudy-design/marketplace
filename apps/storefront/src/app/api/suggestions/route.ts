import { publicApi } from '@/lib/server';
import { suggestionsResponse } from '@/lib/public-endpoints';

export async function POST(request: Request) {
  return suggestionsResponse(request, args => publicApi().catalog.search(args));
}

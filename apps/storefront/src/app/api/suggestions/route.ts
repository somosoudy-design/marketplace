import { NextResponse } from 'next/server';
import { publicApi } from '@/lib/server';
import { canSuggest } from '@/lib/search-suggestions';

const headers = { 'Cache-Control': 'no-store' };

export async function POST(request: Request) {
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json' ||
      Number(request.headers.get('content-length')) > 1024) {
    return NextResponse.json([], { status: 400, headers });
  }
  const body = await request.json().catch(() => null);
  const query = typeof body?.term === 'string' ? body.term.trim() : '';
  if (!canSuggest(query)) return NextResponse.json([], { status: 400, headers });

  try {
    const rows = await publicApi().catalog.search({ query, limit: 6 });
    return NextResponse.json(rows.filter(p => !p.is_demo).map(({ title, slug }) => ({ title, slug })), { headers });
  } catch {
    return NextResponse.json([], { status: 503, headers });
  }
}

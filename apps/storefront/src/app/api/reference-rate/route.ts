import { publicApi } from '@/lib/server';

const headers = { 'Cache-Control': 'no-store' };

// Display only. Checkout always obtains its own server quote.
export async function GET() {
  try {
    const status = await publicApi().catalog.rate('USD/VES');
    const value = status.available ? Number(status.rate) : 0;
    const rate = status.available && status.source !== 'demo' && Number.isFinite(value) && value > 0 ? value : null;
    return Response.json({ rate }, { headers });
  } catch {
    return Response.json({ rate: null }, { status: 503, headers });
  }
}

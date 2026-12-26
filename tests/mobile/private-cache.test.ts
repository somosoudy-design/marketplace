import { describe, expect, it } from 'vitest';
import { offlineQueries, canKeepOffline } from '../../apps/mobile/src/lib/private-cache';

const row = (queryKey: string[], data: unknown) => ({ queryKey, state: { data } });
describe('offline buyer cache', () => {
  it('discards unscoped copies and mismatched profiles, keeping named buyers and shared info', () => {
    const retained = [
      row(['home', 'guest'], {}),
      row(['profile', 'a'], { id: 'a' }),
      row(['orders', 'a'], []),
      row(['addresses', 'b'], []),
      row(['order', 'o', 'a'], {}),
      row(['categories'], []),
      row(['favorites', 'a'], []),
    ];
    expect(
      offlineQueries([
        ...retained,
        row(['profile', 'b'], { id: 'a' }),
        row(['profile'], { id: 'a' }),
        row(['claims'], []),
        row(['home'], {}),
        row(['order', 'o'], {}),
        row(['notifications'], []),
        row(['reviews', 'a'], {}),
      ]),
    ).toEqual(retained);
  });
  it('never replays orders, quotes, drafts or payments', () => {
    for (const name of [
      'checkout',
      'cart',
      'quotes',
      'rate',
      'pricing-today',
      'payment-methods',
      'auth',
      'pending-deletion',
      'ugc-state',
      'my-reviews',
    ]) {
      expect(canKeepOffline([name, 'a'])).toBe(false);
    }
  });
  it('protects older review excerpts inside paginated notices, leaving payment data intact', () => {
    const id = 'a0a00000-0000-4000-8000-000000000950';
    const payment = { kind: 'payment', body: 'Comprobante', data: { order_id: id } };
    const review = { kind: 'system', body: 'fragmento retirado', data: { review_id: id, reply: 'fragmento retirado' } };
    const [next] = offlineQueries([row(['notifications', 'a', 'pages'], { pages: [{ items: [payment, review] }] })]);
    expect(JSON.stringify(next)).not.toContain('fragmento retirado');
    expect(next!.state.data).toEqual({
      pages: [
        {
          items: [
            payment,
            {
              kind: 'system',
              title: 'La tienda respondió tu opinión',
              body: 'Consulta la respuesta desde la ficha del producto.',
              data: { review_id: id },
            },
          ],
        },
      ],
    });
  });
});

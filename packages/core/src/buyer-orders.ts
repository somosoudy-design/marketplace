import { ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL } from './labels';

type BuyerOrder = {
  number: string;
  status: string;
  payment_status: string;
  order_items: ReadonlyArray<{ title: string; quantity: number }>;
  payments?: ReadonlyArray<{ status: string }>;
};

function plain(text: string) {
  return text
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

/** Local to the signed-in buyer. No private order numbers or searches enter a URL. */
export function matchesBuyerOrder(order: BuyerOrder, input: string) {
  const query = plain(input);
  if (!query) return !input.trim();
  if (plain(order.number).replace(/ /g, '').includes(query.replace(/ /g, ''))) return true;
  const words = plain(order.number + ' ' + order.order_items.map((i) => i.title).join(' '));
  return query.split(' ').every((word) => words.includes(word));
}

export function buyerOrderSummary(order: BuyerOrder) {
  const review = order.payments?.some((p) => p.status === 'pending_verification' || p.status === 'processing') ?? false;
  const cancelled = order.status === 'cancelled';
  const payment = review
    ? 'Pago en revisión'
    : cancelled && order.payment_status === 'unpaid'
      ? null
      : (PAYMENT_STATUS_LABEL[order.payment_status] ?? 'Pago por confirmar');
  const count = order.order_items.reduce((sum, row) => sum + row.quantity, 0);
  const units = count === 1 ? '1 unidad' : count + ' unidades';
  const titles = order.order_items.map((i) => i.title.trim()).filter(Boolean);
  const preview = titles.length > 1 ? titles[0] + ' y ' + (titles.length - 1) + ' más' : titles[0];
  const status = ORDER_STATUS_LABEL[order.status] ?? 'Estado por confirmar';
  return { review, cancelled, payment, status, units, preview };
}

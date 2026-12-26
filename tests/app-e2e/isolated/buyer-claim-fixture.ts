import type { Page } from '@playwright/test';
const api = 'http://127.0.0.1:54832/rest/v1/';
export const claimKey = (n: number) => 'a0a00000-0000-4000-8000-' + String(n).padStart(12, '0');
export async function buyerSupport(page: Page, existing = false) {
  const order = claimKey(existing ? 803 : 802);
  const delivery = claimKey(existing ? 787 : 786);
  const buyer = claimKey(990);
  const state = {
    existing,
    status: existing ? 'seller_responded' : 'open',
    blocked: false,
    own: false,
    accepted: true,
    deadline: 48,
    actor: 'buyer',
    fail: '',
    foreign: false,
    history: false,
    ready: true,
    openBody: 'El cable no vino en la caja.',
    version: 'local',
    reason: 'missing_parts',
  };
  const calls: { method: string; payload: Record<string, unknown> }[] = [];
  const now = '2026-12-24T12:00:00.000Z';
  const row = () => ({
    id: claimKey(830),
    number: 'R-2026',
    order_id: order,
    buyer_id: state.foreign ? claimKey(999) : buyer,
    fulfillment_id: delivery,
    store_id: claimKey(950),
    status: state.status,
    reason: state.reason,
    created_at: now,
    updated_at: now,
    resolution: state.status === 'resolved' ? 'La pieza llegó.' : null,
  });
  const version = () => ({ actor_role: state.actor, enabled: true, blocked: state.blocked, own_block: state.own });
  const policy = () => ({
    enabled: true,
    accepted: state.accepted,
    version: state.version,
    blocks: [],
    policy: { title: 'Normas de la comunidad', paragraphs: ['Mantén el respeto y protege tus datos.'] },
  });
  const messages = [
    {
      id: 11,
      author_role: 'buyer',
      body: state.openBody,
      created_at: now,
      claim_id: row().id,
      audience: 'participants',
      hidden: false,
    },
  ];
  if (existing)
    messages.push(
      { ...messages[0]!, id: 12, author_role: 'seller', body: 'Ya revisamos el empaque.' },
      { ...messages[0]!, id: 13, author_role: 'admin', body: 'Privado del vendedor', audience: 'store_admin' },
      { ...messages[0]!, id: 14, author_role: 'seller', body: 'Texto retirado', hidden: true },
    );
  await page.route(api + 'claims?**', (r) => {
    const q = new URL(r.request().url()).searchParams;
    if (q.get('buyer_id') !== 'eq.' + buyer) return r.fulfill({ status: 403, json: {} });
    const rows = state.existing ? [row()] : [];
    if (state.history)
      rows.push({
        ...row(),
        id: claimKey(829),
        number: 'R-2025',
        status: 'resolved',
        resolution: 'La primera consulta quedó resuelta.',
      });
    return r.fulfill({
      headers: { 'Content-Range': '*/' + rows.length, 'Access-Control-Expose-Headers': 'Content-Range' },
      json: rows.filter(
        (e) =>
          (!q.get('id') || q.get('id') === 'eq.' + e.id) && (!q.get('order_id') || q.get('order_id') === 'eq.' + order),
      ),
    });
  });
  await page.route(api + 'claim_messages?**', (r) =>
    r.fulfill({
      json: messages,
      headers: {
        'Content-Range': '0-' + (messages.length - 1) + '/' + messages.length,
        'Access-Control-Expose-Headers': 'Content-Range',
      },
    }),
  );
  await page.route(api + 'app_settings?**', (r) =>
    new URL(r.request().url()).searchParams.get('key') === 'eq.claims.seller_response_hours'
      ? r.fulfill({ json: [{ value: state.deadline }] })
      : r.fallback(),
  );
  await page.route(api + 'rpc/*', (r) => {
    const name = new URL(r.request().url()).pathname.split('/').pop()!;
    const data = r.request().postDataJSON() ?? {};
    if (name === 'ugc_status') return r.fulfill({ json: policy() });
    if (name === 'claim_ugc_status') return r.fulfill({ json: version() });
    if (
      ![
        'open_claim',
        'post_claim_message',
        'escalate_claim',
        'claim_ugc_set_block',
        'ugc_accept_policy',
        'mark_notifications_read',
        'claim_ugc_report',
      ].includes(name)
    )
      return r.fallback();
    calls.push({ method: name, payload: data });
    if (!state.ready) return r.abort();
    if (name === 'ugc_accept_policy') state.accepted = true;
    if (name === 'open_claim') {
      state.existing = true;
      state.openBody = data.p_description;
      state.reason = data.p_reason;
      messages[0]!.body = state.openBody;
    }
    if (name === 'post_claim_message')
      messages.push({
        ...messages[0]!,
        id: messages.length + 31,
        body: data.p_body,
        audience: state.blocked ? 'buyer_admin' : 'participants',
      });
    if (name === 'escalate_claim') state.status = 'escalated';
    if (name === 'claim_ugc_set_block') {
      state.blocked = data.p_blocked;
      state.own = data.p_blocked;
    }
    if (name === state.fail) return r.abort();
    return r.fulfill({
      json:
        name === 'open_claim'
          ? row().id
          : name === 'mark_notifications_read'
            ? 1
            : name === 'claim_ugc_set_block'
              ? version()
              : {},
    });
  });
  return { state, calls, order, delivery, messages, claim: row().id };
}

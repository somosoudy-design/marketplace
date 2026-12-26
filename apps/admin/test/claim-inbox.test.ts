import { describe, expect, it } from 'vitest';
import type { ClaimUgcStatus } from '@kora/api';
import {
  claimLookup,
  sameClaim,
  sameConversation,
  sameDeliveryControls,
  recipientOptions,
} from '../src/lib/claim-inbox';

describe('atención de reclamos', () => {
  const version = {
    status: 'open',
    id: 'id',
    buyer_id: 'buyer',
    store_id: 'store',
    order_id: 'order',
    fulfillment_id: 'item',
    updated_at: 'uno',
  } as const;
  const entry = {
    id: 5,
    author_role: 'buyer',
    created_at: 'hoy',
    body: '¿Cómo va?',
    content_version: 1,
    hidden: false,
  };
  const status = { enabled: true, blocked: false, own_block: false, actor_role: 'admin' } as ClaimUgcStatus;
  it('busca el número de reclamo por defecto y reconoce prefijos de pedido', () => {
    expect(claimLookup('  #R-25 ')).toEqual({ byOrder: false, term: 'R-25', invalid: false });
    expect(claimLookup('  25 ')).toEqual({ byOrder: false, term: '25', invalid: false });
    expect(claimLookup('MAY-103')).toEqual({ byOrder: true, term: 'MAY-103', invalid: false });
    expect(claimLookup('p-103').byOrder).toBe(true);
  });
  it('los comodines no se convierten en búsquedas de todos los pedidos', () => {
    for (const input of ['%', '*', '_', 'R-0,1', 'P-1)']) expect(claimLookup(input).invalid).toBe(true);
  });
  it('requiere el mismo caso, participantes y estado', () => {
    expect(sameClaim(version, { ...version })).toBe(true);
    expect(sameClaim(version, null)).toBe(false);
    for (const field of Object.keys(version)) expect(sameClaim(version, { ...version, [field]: 'otro' })).toBe(false);
  });
  it('rechaza una conversación ampliada o moderada', () => {
    expect(sameConversation([entry], [{ ...entry }])).toBe(true);
    expect(sameConversation([entry], [entry, entry])).toBe(false);
    for (const field of ['id', 'author_role', 'body', 'audience', 'content_version', 'hidden'])
      expect(sameConversation([entry], [{ ...entry, [field]: 'otro' }])).toBe(false);
  });
  it('al bloquear el contacto sólo quedan destinos privados de administración', () => {
    expect(recipientOptions(status)).toEqual(['participants', 'buyer_admin', 'store_admin']);
    expect(recipientOptions({ ...status, blocked: true })).toEqual(['buyer_admin', 'store_admin']);
    expect(recipientOptions({ ...status, enabled: false })).toEqual(['participants']);
    expect(recipientOptions({ ...status, enabled: false, blocked: true })).toEqual([]);
    expect(recipientOptions({ ...status, actor_role: 'seller' })).toEqual([]);
  });
  it('un cambio de identidad o bloqueo exige revisar el envío', () => {
    expect(sameDeliveryControls(status, { ...status })).toBe(true);
    for (const field of ['enabled', 'blocked', 'own_block', 'actor_role'])
      expect(sameDeliveryControls(status, { ...status, [field]: 'otro' })).toBe(false);
  });
});

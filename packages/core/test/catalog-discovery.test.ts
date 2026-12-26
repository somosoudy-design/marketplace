import { it, expect } from 'vitest';
import { buyerDeliveryLabel } from '../src/labels';
import { catalogTerms } from '../src/catalog-terms';

it('shares the exact query tokens for a cable, a model or a seller with the app', () => {
  expect(catalogTerms(' USB‑C / 100_W ')).toBe('USB C 100 W');
  expect(catalogTerms('RØDE-NT1')).toBe('RØDE NT1');
  expect(catalogTerms(' @tienda-ve ')).toBe('@tienda-ve');
  expect(catalogTerms('---')).toBe('---');
});

it('never guesses progress when delivery labels are missing', () => {
  expect(buyerDeliveryLabel('pending')).toBe('Entrega por coordinar');
  expect(buyerDeliveryLabel('local_test', '   ')).toBe('Estado de entrega por confirmar');
  expect(buyerDeliveryLabel('in_transit')).toBe('En camino');
  expect(buyerDeliveryLabel('dispatched', '  Recibido por el transportista  ')).toBe('Recibido por el transportista');
  expect(buyerDeliveryLabel('delivered')).toBe('Entregado');
  expect(buyerDeliveryLabel('cancelled')).toBe('Entrega cancelada');
});

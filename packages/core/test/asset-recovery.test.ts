import { runInNewContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';
import { assetRecovery } from '../src/asset-recovery';

type Node = {
  tagName: string;
  style: Record<string, string>;
  children: Node[];
  append: (...ns: Node[]) => void;
  setAttribute: (name: string, v: string) => void;
  remove: () => void;
  onclick: () => Promise<void>;
  disabled: boolean;
  textContent: string;
};
function header() {
  const events = new Map<string, (e?: unknown) => void>();
  let card: Node | undefined;
  const dom = (kind: string) => {
    const node = {
      tagName: kind,
      style: {},
      children: [] as Node[],
      setAttribute() {},
      remove() {
        card = undefined;
      },
    } as unknown as Node;
    node.append = (...children) => node.children.push(...children);
    return node;
  };
  const network = { onLine: true };
  const fetch = vi.fn(async (_url: string, _init: RequestInit) => ({
    ok: true,
    arrayBuffer: async () => new ArrayBuffer(0),
  }));
  const reload = vi.fn();
  const e = {
    addEventListener: (key: string, fn: () => void) => events.set(key, fn),
    removeEventListener: (key: string) => events.delete(key),
  };
  const sheets: unknown[] = [];
  runInNewContext(assetRecovery, {
    document: {
      ...e,
      readyState: 'loading',
      createElement: dom,
      getElementById: () => card,
      body: {
        append: (n: Node) => {
          card = n;
        },
      },
      querySelectorAll: () => sheets,
    },
    navigator: network,
    window: e,
    location: { href: 'https://mayami.app/cuenta?volver=%2Fcarrito', origin: 'https://mayami.app', reload },
    URL,
    fetch,
    AbortController,
    setTimeout,
    clearTimeout,
  });
  const emit = (name: string, value?: unknown) => events.get(name)?.(value);
  const fail = (src: string, tagName = 'SCRIPT') => emit('error', { target: { tagName, src } });
  return { network, sheets, emit, fetch, reload, fail, card: () => card };
}
describe('recuperación ante una versión incompleta', () => {
  it('no interviene en fotos, consultas, enlaces ajenos ni archivos con parámetros', () => {
    const b = header();
    for (const name of [
      '/api/contacto',
      'https://otro.example/_next/static/chunks/example.js',
      '/_next/static/chunks/example.js?token=private',
      '/carrito',
      '/_next/static/media/foto.webp',
    ])
      b.fail(name);
    b.fail('/_next/static/chunks/example.js', 'IMG');
    b.emit('DOMContentLoaded');
    expect(b.card()).toBeUndefined();
    expect(b.reload).not.toHaveBeenCalled();
    expect(b.fetch).not.toHaveBeenCalled();
  });
  it('un único aviso con varios recursos, sin peticiones hasta que lo elija la persona', async () => {
    const b = header();
    for (const name of ['a.js', 'a.js', 'b.js']) b.fail('/_next/static/chunks/' + name);
    b.emit('DOMContentLoaded');
    const refresh = b.card()!.children[3]!;
    b.network.onLine = false;
    b.emit('offline');
    await refresh.onclick();
    expect(b.fetch).not.toHaveBeenCalled();
    b.network.onLine = true;
    b.emit('online');
    expect(b.reload).not.toHaveBeenCalled();
    await Promise.all([refresh.onclick(), refresh.onclick()]);
    expect(b.fetch).toHaveBeenCalledTimes(2);
    expect(b.reload).toHaveBeenCalledTimes(1);
    for (const [url, options] of b.fetch.mock.calls) {
      expect(url).toMatch(/^https:\/\/mayami\.app\/_next\/static\/chunks\/[ab]\.js$/);
      expect(options).toMatchObject({
        mode: 'same-origin',
        credentials: 'omit',
        cache: 'reload',
        redirect: 'error',
        referrerPolicy: 'no-referrer',
      });
    }
  });
  it('al cerrar el aviso no se recarga la vista ni se reanuda una acción', () => {
    const b = header();
    b.sheets.push({ tagName: 'LINK', rel: 'stylesheet', href: '/_next/static/chunks/f.css', sheet: null });
    b.emit('load');
    b.emit('DOMContentLoaded');
    b.card()!.children[2]!.onclick();
    expect(b.card()).toBeUndefined();
    b.emit('online');
    expect(b.reload).not.toHaveBeenCalled();
    expect(b.fetch).not.toHaveBeenCalled();
  });
  it('si la red se cae durante la recuperación, respeta el contenido de la pestaña', async () => {
    const b = header();
    b.fail('/_next/static/chunks/a.js');
    b.emit('DOMContentLoaded');
    const button = b.card()!.children[3]!;
    b.fetch.mockImplementationOnce(async () => {
      b.network.onLine = false;
      throw Error('sin conexión');
    });
    await button.onclick();
    expect(button.disabled).toBe(true);
    expect(b.reload).not.toHaveBeenCalled();
    b.network.onLine = true;
    b.emit('online');
    await button.onclick();
    expect(b.reload).toHaveBeenCalledOnce();
  });
});

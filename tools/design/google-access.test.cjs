// Exercise the native UI with local ports. Never launch an OAuth provider or a browser.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const js = ts.transpileModule(
  fs.readFileSync(path.join(__dirname, '../../apps/mobile/src/components/account/GoogleAccessButton.tsx'), 'utf8'),
  {
    compilerOptions: { target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS },
  },
).outputText;
function ui() {
  const slots = [],
    navigations = [],
    calls = [];
  let cursor = 0,
    dirty = false,
    retries = 0,
    tree = [];
  const auth = {
    ready: true,
    googleEnabled: true,
    googleBusy: false,
    user: null,
    cancelGoogle() {},
    signInWithGoogle: async (...args) => {
      calls.push(args);
      return { status: 'accepted', returnTo: '/cart' };
    },
    claimGoogleNavigation: async (result, current) => current(),
  };
  const provider = { isPending: false, data: true, isFetching: false, refetch: () => retries++ };
  const connection = { online: true };
  const jsx = (type, props) => ({ type, props });
  const modules = {
    'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'Fragment' },
    react: {
      useState(initial) {
        const idx = cursor++;
        if (!(idx in slots)) slots[idx] = initial;
        return [
          slots[idx],
          (v) => {
            const next = typeof v === 'function' ? v(slots[idx]) : v;
            dirty ||= next !== slots[idx];
            slots[idx] = next;
          },
        ];
      },
      useRef(initial) {
        const idx = cursor++;
        return (slots[idx] ??= { current: initial });
      },
      useEffect(run) {
        run();
      },
    },
    '@kora/api': {},
    '@tanstack/react-query': { useQuery: () => provider },
    'react-native': {
      ActivityIndicator: 'ActivityIndicator',
      Image: 'Image',
      Text: 'Text',
      StyleSheet: { create: (x) => x },
    },
    '@/lib/auth': { useAuth: () => auth },
    '@/lib/env': { env: { supabaseUrl: 'http://127.0.0.1:54832' }, isConfigured: true },
    '@/lib/auth-navigation': { finishAuth: (x) => navigations.push(x) },
    '@/theme': { useTheme: () => ({ colors: {} }) },
    '@/lib/query': { isConnected: () => connection.online },
    '../../../assets/images/auth/google-g.png': {},
  };
  for (const name of ['Pressable', 'Icon', 'Button', 'Text', 'States']) {
    const prop = { Pressable: 'ScalePressable', States: 'Banner' }[name] ?? name;
    modules['@/components/ui/' + name] = { [prop]: prop };
  }
  const exp = {};
  new Function('require', 'exports', js)((k) => {
    if (!(k in modules)) throw Error('Unexpected import ' + k);
    return modules[k];
  }, exp);
  return {
    auth,
    connection,
    provider,
    calls,
    navigations,
    retries: () => retries,
    render(extra = {}) {
      for (let n = 0; n < 4; n++) {
        cursor = 0;
        dirty = false;
        tree = exp
          .GoogleAccessButton({
            purpose: 'login',
            returnTo: '/cart',
            children: jsx('Form', { testID: 'fields' }),
            ...extra,
          })
          .props.children.filter(Boolean);
        if (!dirty) return;
      }
      throw Error('Render cycle');
    },
    find(id) {
      return tree.find((x) => x.props.testID === id || x.type === id)?.props;
    },
  };
}
test('Google first in both modes, explicit email choice and correct return', async () => {
  for (const purpose of ['login', 'register']) {
    const h = ui();
    h.render({ purpose });
    assert.ok(h.find('google-access'));
    assert.ok(!h.find('fields'));
    h.find('email-choice').onPress();
    h.render({ purpose });
    assert.ok(h.find('fields'));
    assert.ok(h.find('email-choice').accessibilityState.expanded);
    h.find('email-choice').onPress();
    h.render({ purpose });
    assert.ok(!h.find('fields'));
    await Promise.all([h.find('google-access').onPress(), h.find('google-access').onPress()]);
    assert.deepEqual(h.calls, [[purpose, '/cart']]);
    assert.deepEqual(h.navigations, ['/cart']);
  }
});
test('email stays open after retry, slow provider or interrupted check', () => {
  for (const state of [
    { data: undefined, isError: true },
    { data: undefined, isPending: true, isFetching: true },
    { data: false },
  ]) {
    const h = ui();
    Object.assign(h.provider, state);
    h.render();
    assert.ok(!h.find('google-access'));
    if (state.isFetching) {
      h.find('email-choice').onPress();
      h.render();
    }
    assert.ok(h.find('fields'));
    if (state.isError) {
      h.find('Button').onPress();
      assert.equal(h.retries(), 1);
    }
    h.provider.data = true;
    h.render();
    assert.ok(h.find('fields'));
    assert.ok(h.find('google-access'));
  }
});
test('unavailable platform and blocked Google never initiate access', async () => {
  const h = ui();
  h.auth.googleEnabled = false;
  h.render();
  assert.ok(h.find('fields'));
  assert.ok(!h.find('google-access'));
  h.auth.googleEnabled = true;
  h.auth.googleBusy = true;
  h.render();
  assert.ok(h.find('google-access').disabled);
  await h.find('google-access').onPress();
  assert.deepEqual(h.calls, []);
  assert.deepEqual(h.navigations, []);
});
test('a cancelled or uncertain result cannot navigate on its own', async () => {
  for (const status of ['cancelled', 'uncertain', 'failed']) {
    const h = ui();
    h.auth.signInWithGoogle = async () => ({ status });
    h.render();
    await h.find('google-access').onPress();
    h.render();
    assert.deepEqual(h.navigations, []);
    assert.equal(Boolean(h.find('Banner')), status !== 'cancelled');
  }
});

test('no OAuth when disconnected and no automatic retry after reconnecting', async () => {
  for (const purpose of ['login', 'register']) {
    const h = ui();
    h.connection.online = false;
    h.render({ purpose });
    await h.find('google-access').onPress();
    h.render({ purpose });
    assert.ok(h.find('fields'));
    assert.match(h.find('Banner').body, /Conéctate/);
    h.connection.online = true;
    h.render({ purpose });
    assert.deepEqual(h.calls, []);
    assert.deepEqual(h.navigations, []);
    await h.find('google-access').onPress();
    assert.equal(h.calls.length, 1);
    assert.deepEqual(h.navigations, ['/cart']);
  }
});

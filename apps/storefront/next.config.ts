import type { NextConfig } from 'next';
const config: NextConfig = {
  transpilePackages: ['@kora/api', '@kora/core', '@kora/design-tokens'],
  reactStrictMode: true,
  poweredByHeader: false,
  devIndicators: false,
  agentRules: false,
  allowedDevOrigins: ['127.0.0.1'],
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
      {
        source: '/auth/callback',
        headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }],
      },
      ...['/cuenta/:path*', '/registro', '/recuperar', '/carrito', '/favoritos', '/checkout', '/direcciones',
        '/notificaciones', '/pedidos/:path*', '/pagar/:path*', '/auth/:path*', '/api/:path*'].map(source => ({
        source,
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      })),
    ];
  },
};
export default config;

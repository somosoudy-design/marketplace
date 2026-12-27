import type { Metadata, Viewport } from 'next';
import { assetRecovery } from '@kora/core/asset-recovery';
import localFont from 'next/font/local';
import { Providers } from '@/lib/providers';
import { QuickChoice } from '@/components/quick-choice';
import { Shell } from '@/components/shell';
import { brand } from '@/lib/format';
import './globals.css';
import '@/components/commerce.css';
import '@/components/information.css';
import '@/components/quick-choice.css';
const jakarta = localFont({
  variable: '--font-jakarta',
  display: 'swap',
  src: [
    { path: '../fonts/PlusJakartaSans_400Regular.ttf', weight: '400' },
    { path: '../fonts/PlusJakartaSans_500Medium.ttf', weight: '500' },
    { path: '../fonts/PlusJakartaSans_600SemiBold.ttf', weight: '600' },
    { path: '../fonts/PlusJakartaSans_700Bold.ttf', weight: '700' },
    { path: '../fonts/PlusJakartaSans_800ExtraBold.ttf', weight: '800' },
  ],
});
export const metadata: Metadata = {
  title: { default: `${brand.name} · Encuentra lo que buscas`, template: `%s · ${brand.name}` },
  description: brand.tagline,
  applicationName: 'MAYAMI',
  icons: {
    icon: { url: '/icon.svg', type: 'image/svg+xml', sizes: 'any' },
    apple: { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
  },
  appleWebApp: { capable: true, title: 'MAYAMI', statusBarStyle: 'black' },
  other: { 'apple-mobile-web-app-capable': 'yes' },
  metadataBase: new URL('https://mayami.app'),
  robots: { index: true, follow: true },
};
export const viewport: Viewport = { themeColor: '#5700d9', viewportFit: 'cover' };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html data-scroll-behavior="smooth" lang="es-VE" className={jakarta.variable}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: assetRecovery }} />
      </head>
      <body>
        <noscript>
          <style>{`
          .app-shell .favorite, .app-shell .product-back, .app-shell .product-search-toggle,
          .app-shell .product-share-trigger, .app-shell .store-share-trigger,
          .app-shell .card-purchase > .quick-trigger, .app-shell .product-auxiliary,
          .app-shell .gallery-open, .app-shell .gallery-choices, .app-shell .product-gallery-pagination,
          .app-shell .product-gallery .thumbnails, .app-shell .variant-picker button, .app-shell .variant-picker .variant-list,
          .app-shell .product-page .purchase-action, .app-shell .mobile-limit, .app-shell .detail-installment-action,
          .app-shell .product-reviews, .app-shell .product-questions,
          .app-shell .product-rating-link, .app-shell .seller-question { display:none; }
          .app-shell .product-page .price-availability { display:flex; flex-wrap:wrap; margin-top:12px; }
          .app-shell .card-purchase noscript { flex:1 0 auto; }
          .app-shell .plain-trigger { width:100%; padding-inline:8px; }
          .app-shell .product-gallery-stage { --gallery-bar:0px; display:block; }
          .app-shell .product-gallery-track { display:flex; overflow-x:auto; scroll-snap-type:x mandatory; }
          .app-shell .product-gallery .product-gallery-slide { display:block; flex:0 0 100%; min-width:0; padding:0; scroll-snap-align:start; }
          .app-shell .plain-options { display:flex; flex-wrap:wrap; gap:8px; }
          .app-shell .plain-options a {
            display:inline-flex; align-items:center; gap:8px; color:var(--text); font-weight:600;
            border-radius:12px; border:1px solid var(--border-strong); min-height:44px;
            padding:8px 14px; font-size:14px; overflow-wrap:anywhere; max-width:100%;
          }
          .app-shell .plain-options [aria-current] { background:var(--brand-soft); border-color:var(--brand); color:var(--brand-pressed); }
          .app-shell .plain-access { display:flex; padding-inline:8px; align-items:center; color:white; font-weight:600; }
          .app-shell .plain-access a { display:inline-flex; min-height:44px; align-items:center; }
          .app-shell .plain-notice { line-height:1.55; font-size:14px; margin-block:14px; }
          .app-shell-product main { padding-bottom:16px; }
          .app-shell #contenido:has(> noscript .plain-help) > :not(noscript) { display:none; }
          .app-shell .plain-help { padding-block: 36px; }
          .app-shell .plain-help h1 { font-size: clamp(22px,4vw,32px); }
          .app-shell .plain-help .button { margin: 10px 12px 0 0; }
          @media (min-width: 701px) { .app-shell .plain-access { display:none; } }
        `}</style>
        </noscript>
        <Providers>
          <Shell>
            {children}
            <QuickChoice />
          </Shell>
        </Providers>
      </body>
    </html>
  );
}

import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'MAYAMI',
    short_name: 'MAYAMI',
    lang: 'es-VE',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    description: 'Explora el catálogo de MAYAMI, guarda tus favoritos y sigue tus pedidos.',
    shortcuts: [
      { name: 'Buscar productos', short_name: 'Buscar', url: '/buscar' },
      { name: 'Favoritos', url: '/favoritos' },
      { name: 'Carrito', url: '/carrito' },
      { name: 'Mis pedidos', short_name: 'Pedidos', url: '/pedidos' },
    ],
    theme_color: '#5700d9',
    background_color: '#5700d9',
    icons: [
      { src: '/brand/pwa/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/brand/pwa/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
}

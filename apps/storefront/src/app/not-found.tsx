import Link from 'next/link';
import { SearchX } from 'lucide-react';

export default function NotFound() {
  return <section className="state state-empty recovery-page" aria-labelledby="missing-title">
    <SearchX size={34} aria-hidden="true" />
    <h1 id="missing-title">No encontramos esta página</h1>
    <p>El enlace puede haber cambiado. Busca el producto por nombre o vuelve al inicio.</p>
    <form action="/buscar">
      <input name="q" type="search" placeholder="Nombre del producto" aria-label="Nombre del producto" enterKeyHint="search" />
      <button type="submit" className="button">Buscar</button>
    </form>
    <Link className="text-link" href="/" prefetch={false}>Volver al inicio</Link>
  </section>;
}

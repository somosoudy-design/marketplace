'use client';
import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowUp, ArrowRight } from 'lucide-react';
import type { CatalogMetadata, ProductCard } from '@kora/api';
import { DISCOVERY_BATCH, DISCOVERY_WINDOW, discoveryGroups, discoveryPriority } from '@/lib/discovery';
import { ProductGrid } from './product-card';
import { ProductBanner, selectBannerProduct } from './product-banner';
type Batch = {windowIds:string[];products:ProductCard[];metadata:Record<string,CatalogMetadata>;next:number;hasMore:boolean};
function prepareSections(batches: Batch[], exclude: string[]) {
  const seen = new Set(exclude);
  const sections = [];
  let previousCategory: string | null | undefined;
  for (const [index, batch] of batches.entries()) {
    const products = batch.products.filter(product => {
      if (seen.has(product.id) || !batch.metadata[product.id]) return false;
      seen.add(product.id);
      return true;
    });
    const banner = index % 2 === 1 ? selectBannerProduct(products, batch.metadata, previousCategory) : undefined;
    if (banner) previousCategory = banner.product.category_slug;
    const groups = discoveryGroups(products.filter(product => product.id !== banner?.product.id));
    const priorities = new Map(products.map(product => [product.id, discoveryPriority(product, batch.metadata[product.id])]));
    // Category grouping and spotlights can move cards ahead of one another. Keep the existing
    // order of those sections within each priority without letting a banner jump the stock line.
    const tiers = [0, 1].map(priority => ({
      banner: banner && priorities.get(banner.product.id) === priority ? banner : undefined,
      groups: groups.map(group => ({
        ...group,
        products: group.products.filter(product => priorities.get(product.id) === priority)
      })).filter(group => group.products.length > 0),
    }));
    sections.push({ batch, tiers });
  }
  return sections;
}

export function DiscoveryFeed({initial,seed,exclude=[],selections,children}:{initial:Batch;seed:string;exclude?:string[];selections?:React.ReactNode;children?:React.ReactNode}) {
  const [batches,setBatches] = useState<Batch[]>([initial]);
  const [loading,setLoading] = useState(false);
  const [error,setError] = useState(false);
  const [announced,setAnnounced] = useState('');
  const busy = useRef(false), sentinel = useRef<HTMLDivElement>(null), alive=useRef(true);
  const last = batches[batches.length-1]!;
  useEffect(()=>{alive.current=true;return ()=>{alive.current=false;};},[]);
  const load = useCallback(async()=>{
    if(busy.current || !last.hasMore) return;
    busy.current=true;setLoading(true);setError(false);
    try {
      const query=new URLSearchParams({seed,offset:String(last.next)});
      if(last.next%DISCOVERY_WINDOW!==0)query.set('ids',last.windowIds.join(','));
      const response=await fetch(`/api/discovery?${query}`,{cache:'no-store'});
      if(!response.ok) throw new Error('load');
      const data:Batch=await response.json();
      if(!Array.isArray(data.windowIds)||!Array.isArray(data.products)||!data.metadata||data.next!==last.next+DISCOVERY_BATCH||typeof data.hasMore!=='boolean') throw new Error('response');
      if(alive.current){setBatches(previous=>[...previous,data]);setAnnounced(data.hasMore?'Hay más productos para descubrir.':'Llegaste al final de esta selección.');}
    } catch { if(alive.current)setError(true); }
    finally {busy.current=false;if(alive.current)setLoading(false);}
  },[last,seed]);
  useEffect(()=>{
    if(batches.length > 1 || error || !last.hasMore || !sentinel.current || !('IntersectionObserver' in window)) return;
    const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)) void load();},{rootMargin:'300px'});
    observer.observe(sentinel.current);return ()=>observer.disconnect();
  },[load,error,last.hasMore,batches.length]);
  const sections = prepareSections(batches, exclude);
  return <div className="discovery-feed" role="region" aria-label="Sigue descubriendo productos">
    {sections.map(({ batch, tiers }, index) => {
      const first = index === 0 ? tiers.find(t => t.groups.length)?.groups[0] : null;
      return <div className="discovery-batch" key={index}>
        {index === 0 && !first && selections}
        {tiers.map(({banner, groups}, tier) => <Fragment key={tier}>
          {banner&&<div className="discovery-spotlight" data-discovery-id={banner.product.id}><ProductBanner chosen={banner} /></div>}
          {groups.map(group=><Fragment key={group.slug || 'mixed'}><section className="wrap catalog-section discovery-group">
            <div className="section-heading">
              <h2>{group.title}</h2>
              {group.slug && <Link prefetch={false} className="discovery-category-link"
                href={`/buscar?category=${encodeURIComponent(group.slug)}`}
                aria-label={`Ver categoría ${group.title}`}>
                <span>Ver categoría</span><ArrowRight size={16} aria-hidden="true" />
              </Link>}
            </div>
            <ProductGrid products={group.products} metadata={batch.metadata} eager={false}/>
          </section>{group === first && selections}</Fragment>)}
        </Fragment>)}
        {index === 0 && children}
      </div>;
    })}
    <noscript><p><a href="/buscar">Explorar todos los productos</a></p></noscript>
    <div ref={sentinel} className="discovery-more">
      {last.hasMore?<><button className="button" disabled={loading} onClick={()=>void load()}>{loading?'Cargando productos…':error?'Reintentar':'Descubrir más'}</button>{error&&<p role="alert">No pudimos cargar el siguiente grupo. Tus productos siguen aquí.</p>}</>:<nav className="discovery-end" aria-label="Fin de la selección">
        <Link className="button secondary" prefetch={false} href="/buscar">Ver todo el catálogo <ArrowRight size={16} aria-hidden="true" /></Link>
        <a className="home-more" href="#explorar">Volver arriba <ArrowUp size={16} aria-hidden="true" /></a>
      </nav>}
    </div><span className="sr-only" role="status" aria-live="polite">{announced}</span>
  </div>;
}

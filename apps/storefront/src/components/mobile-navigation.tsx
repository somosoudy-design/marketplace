'use client';
import Link from 'next/link';
import { LinkProgress } from './link-progress';
import { House, Search, ShoppingBag, UserRound } from 'lucide-react';
const destinations=[{href:'/',label:'Inicio',Icon:House},{href:'/buscar',label:'Buscar',Icon:Search},{href:'/carrito',label:'Carrito',Icon:ShoppingBag},{href:'/cuenta',label:'Cuenta',Icon:UserRound}];
export function MobileNavigation({pathname,cartUnits,cartKnown}:{pathname:string;cartUnits:number;cartKnown:boolean}) {
  return <nav className="mobile-navigation" aria-label="Navegación principal">
    {destinations.map(({href,label,Icon})=>{
      const current=pathname===href;
      const account=href==='/cuenta'&&['/cuenta','/pedidos','/direcciones','/favoritos','/notificaciones'].some(route=>pathname===route||pathname.startsWith(route+'/'));
      const store=href==='/buscar' && pathname.startsWith('/tienda/');
      const section=account||store;
      const isCart=href==='/carrito';
      return <Link key={href} prefetch={false} href={href} aria-current={current?'page':section?'location':undefined} data-active={current||section?true:undefined} aria-label={isCart&&cartKnown?`Carrito, ${cartUnits} ${cartUnits===1?'unidad':'unidades'}`:label}
        onClick={event => {
          if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          if (href === '/buscar') {
            const input = document.querySelector<HTMLInputElement>('#header-search input[type="search"]');
            if (input?.getClientRects().length && !input.disabled) {
              // Focus during the tap so mobile browsers can open the keyboard.
              input.focus();
              if (document.activeElement === input) {
                event.preventDefault();
                input.select();
                return;
              }
            }
          }
          if (current) {
            event.preventDefault();
            window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
          }
        }}>
        <span>{label}</span>{' '}
        <span className="mobile-navigation-icon"><Icon size={23} aria-hidden="true"/>{isCart&&cartKnown&&cartUnits>0&&<b className="mobile-navigation-count" aria-hidden="true">{cartUnits>99?'99+':cartUnits}</b>}</span>
        <LinkProgress />
      </Link>;
    })}
  </nav>;
}

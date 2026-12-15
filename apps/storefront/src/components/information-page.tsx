import type { ComponentType, ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Mail } from 'lucide-react';
import Link from 'next/link';
import policies from '@/data/policies.json';

export type InformationSlug = 'terminos' | 'privacidad' | 'devoluciones' | 'contacto' | 'eliminar-cuenta';
export function information(slug: InformationSlug) {
  const page = policies.pages.find(page => page.slug === slug);
  if (!page) throw new Error('Information page unavailable');
  return page;
}
function StandardIntro({ children }: { children: ReactNode }) {
  return <>
    <Link prefetch={false} className="text-link" href="/"><ChevronLeft size={17} aria-hidden="true" />Volver a MAYAMI</Link>
    {children}
  </>;
}

export function InformationPage({ slug, Intro = StandardIntro }: {
  slug: InformationSlug;
  Intro?: ComponentType<{ children: ReactNode }>;
}) {
  const page = information(slug);
  const updatedAt = ('updatedAt' in page && page.updatedAt) || policies.updatedAt;
  return (
    <article className="wrap information-page">
      <Intro>
        <header className="information-heading">
          <h1>{page.title}</h1>
          <p>{page.lead}</p>
          <small className="muted">Actualizado el {updatedAt}</small>
        </header>
      </Intro>
      {page.sections.map((section, index) => (
        <section key={section.heading}>
          <h2>{section.heading}</h2>
          {section.paragraphs?.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
          {'bullets' in section && section.bullets && <ul>{section.bullets.map(item => <li key={item}>{item}</li>)}</ul>}
          {'links' in section && !!section.links?.length && !(slug === 'contacto' && Intro !== StandardIntro && index === 0) && (
            <div className="information-actions">
              {section.links.map(link => (
                <Link prefetch={false} key={link.href} href={link.href}>
                  {link.href.startsWith('mailto:') ? (
                    <><Mail size={18} aria-hidden="true" />{link.href.slice(7)}</>
                  ) : (
                    <>{link.label}<ChevronRight size={17} aria-hidden="true" /></>
                  )}
                </Link>
              ))}
            </div>
          )}
        </section>
      ))}
    </article>
  );
}

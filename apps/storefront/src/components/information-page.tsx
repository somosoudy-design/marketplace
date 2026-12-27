import type { Metadata } from 'next';
import type { ComponentType, ReactNode } from 'react';
import { ArrowUp, ChevronDown, ChevronLeft, ChevronRight, List, Mail } from 'lucide-react';
import Link from 'next/link';
import policies from '@/data/policies.json';

export type InformationSlug = 'terminos' | 'privacidad' | 'devoluciones' | 'contacto' | 'eliminar-cuenta';
export function information(slug: InformationSlug) {
  const page = policies.pages.find((page) => page.slug === slug);
  if (!page) throw new Error('Information page unavailable');
  return page;
}
export function informationMetadata(slug: Exclude<InformationSlug, 'eliminar-cuenta'>): Metadata {
  const { title, lead: description } = information(slug);
  const url = '/' + slug;
  const images = [{ url: '/brand/pwa/icon-512.png', alt: 'MAYAMI' }];
  return {
    title, description, alternates: { canonical: url },
    openGraph: { type: 'website', siteName: 'MAYAMI', locale: 'es_VE', url, title, description, images },
    twitter: { card: 'summary', title, description, images },
  };
}

function StandardIntro({ children }: { children: ReactNode }) {
  return (
    <>
      <Link prefetch={false} className="text-link" href="/">
        <ChevronLeft size={17} aria-hidden="true" />
        Volver a MAYAMI
      </Link>
      {children}
    </>
  );
}

function topicId(heading: string) {
  return heading
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function TopicIndex({ sections }: { sections: { heading: string }[] }) {
  const links = (
    <div className="information-links">
      {sections.map((section) => (
        <a href={'#' + topicId(section.heading)} key={section.heading}>
          {section.heading}
        </a>
      ))}
    </div>
  );
  return (
    <nav id="temas" aria-label="Temas de esta página" tabIndex={-1} className="information-index">
      <div className="index-desktop">
        <p>
          <List aria-hidden size={18} />
          En esta página
        </p>
        {links}
      </div>
      <details className="index-mobile">
        <summary>
          <List aria-hidden size={18} />
          Ir a un tema
          <ChevronDown aria-hidden size={17} />
        </summary>
        {links}
      </details>
    </nav>
  );
}

export function InformationPage({
  slug,
  Intro = StandardIntro,
}: {
  slug: InformationSlug;
  Intro?: ComponentType<{ children: ReactNode }>;
}) {
  const page = information(slug);
  const updatedAt = ('updatedAt' in page && page.updatedAt) || policies.updatedAt;
  const indexed = page.sections.length > 3;
  const help = Intro !== StandardIntro;
  return (
    <article
      className={'wrap information-page' + (indexed ? ' information-indexed' : '') + (help ? ' information-help' : '')}
    >
      <Intro>
        <header className="information-heading">
          <h1>{page.title}</h1>
          <p>
            {slug === 'contacto' && help
              ? 'Consulta un pedido o escríbenos si necesitas ayuda con una compra.'
              : page.lead}
          </p>
          {!help && <small className="muted">Actualizado el {updatedAt}</small>}
        </header>
      </Intro>
      <div className="information-body">
        {indexed && <TopicIndex sections={page.sections} />}
        <div className="information-copy">
          {page.sections.map((section, index) => (
            <section
              key={section.heading}
              id={topicId(section.heading)}
              tabIndex={-1}
              aria-labelledby={'titulo-' + index}
            >
              <h2 id={'titulo-' + index}>{section.heading}</h2>
              {section.paragraphs?.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
              {'bullets' in section && section.bullets && (
                <ul>
                  {section.bullets.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}
              {'links' in section &&
                !!section.links?.length &&
                !(slug === 'contacto' && Intro !== StandardIntro && index === 0) && (
                  <div className="information-actions">
                    {section.links.map((link) => (
                      <Link prefetch={false} key={link.href} href={link.href}>
                        {link.href.startsWith('mailto:') ? (
                          <>
                            <Mail size={18} aria-hidden="true" />
                            {link.href.slice(7)}
                          </>
                        ) : (
                          <>
                            {link.label}
                            <ChevronRight size={17} aria-hidden="true" />
                          </>
                        )}
                      </Link>
                    ))}
                  </div>
                )}
              {indexed && (
                <a className="topic-up" href="#temas">
                  <ArrowUp size={15} aria-hidden />
                  Volver a los temas
                </a>
              )}
            </section>
          ))}
          {help && <small className="muted information-updated">Actualizado el {updatedAt}</small>}
        </div>
      </div>
    </article>
  );
}

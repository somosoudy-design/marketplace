import './search.css';
import { priceRange } from '@/lib/catalog-price-range';
import Link from 'next/link';
import { ArrowRight, ChevronDown, X } from 'lucide-react';
import type { SearchSort, Store } from '@kora/api';
import { publicStorePath } from '@kora/core';
import { catalogTerms } from '@/lib/search-suggestions';
import { categoryPath, siteOrigin } from '@/lib/site-index';
import { jsonLd } from '@/lib/structured-data';
import { catalogCategoryGroups, departmentName, filterCategories } from '@/lib/catalog-taxonomy';
import { StoreProfile } from '@/components/store-profile';
import { storeDisplayName } from '@/lib/store-presentation';
import { publicApi, publicCatalogMetadata, publicCategories, publicCollection, publicListing } from '@/lib/server';
import { ProductGrid } from '@/components/product-card';
import { Empty } from '@/components/states';
import { Failure } from '@/components/catalog-failure';
import { SearchFilters } from '@/components/search-filters';
import { SearchSortControl } from '@/components/search-sort';
import { EditHeaderQuery, SearchRetry } from '@/components/search-retry';
const sorts = {
  relevance: 'Relevancia',
  newest: 'Más recientes',
  price_asc: 'Menor precio',
  price_desc: 'Mayor precio',
  popular: 'Más populares',
};
const availabilities = {
  available: 'Disponible',
  on_order: 'Por encargo',
  in_transit: 'En camino',
  reservable: 'Preventa',
};
const single = (value: string | string[] | undefined) => (typeof value === 'string' ? value : '');
const amountLabel = (value?: number) => value == null ? '' : value.toLocaleString('es-VE', { useGrouping: false, maximumFractionDigits: 2 });
export type CatalogQuery = Record<string, string | string[] | undefined>;

export function catalogHref(path: string, params: URLSearchParams): string {
  const clean = new URLSearchParams(params);
  for (const [key, value] of params) {
    if (!value.trim() || (key === 'sort' && value === 'relevance') || (key === 'page' && value === '1')) clean.delete(key, value);
  }
  return clean.size ? path + '?' + clean.toString() : path;
}

export function storeQueryParams(query: CatalogQuery): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (key === 'store' || value === undefined) continue;
    for (const item of Array.isArray(value) ? value : [value]) params.append(key, item);
  }
  return params;
}

export default async function CatalogResults({ query: s, profile }: { query: CatalogQuery; profile?: Store }) {
  const routePath = profile ? publicStorePath(profile) : '/buscar';
  const q = single(s.q);
  const category = single(s.category);
  const store = profile?.slug ?? single(s.store);
  const collection = single(s.collection);
  const showStoreAbout = Boolean(store) && single(s.vista) === 'tienda';
  const sort = Object.hasOwn(sorts, single(s.sort)) ? (single(s.sort) as SearchSort) : 'relevance';
  const availability = Object.hasOwn(availabilities, single(s.availability))
    ? (single(s.availability) as keyof typeof availabilities)
    : undefined;
  const { minimum, maximum, issue, field, invalid: invalidRange } = priceRange(s.min, s.max);
  const page = Math.max(1, Math.min(1000, Number.parseInt(single(s.page), 10) || 1));
  const noCollection = <div className="wrap search-page"><Empty primary title="Esta colección no está disponible"
    text="Puedes seguir explorando los productos del catálogo." href={routePath} action={profile ? 'Ver productos de la tienda' : 'Ver todo el catálogo'} /></div>;
  if (Array.isArray(s.collection)) return noCollection;
  let products, taxonomy, storeDetails, covered, selection;
  try {
    const api = publicApi();
    if (collection && !showStoreAbout) {
      selection = await publicCollection(collection);
      if (!selection) return noCollection;
    }
    [products, taxonomy, storeDetails, covered] = await Promise.all([
      invalidRange || showStoreAbout ? Promise.resolve([]) :
        !q && !collection && !availability && minimum == null && maximum == null && sort === 'relevance'
        ? publicListing(category, store, page) : api.catalog.search({
        query: catalogTerms(q),
        category: category || null,
        store: store || null,
        collection: collection || null,
        sort,
        availability: availability ? [availability] : null,
        minPrice: minimum,
        maxPrice: maximum,
        limit: 25,
        offset: (page - 1) * 24,
      }),
      showStoreAbout ? Promise.resolve([]) : publicCategories().catch(() => null),
      profile ? Promise.resolve(profile) : store ? api.catalog.store(store) : Promise.resolve(null),
      showStoreAbout ? null : api.catalog.categoryCoverage(store || undefined).catch(() => null),
    ]);
  } catch {
    return <Failure href={routePath} message="No pudimos cargar los productos." />;
  }
  if (store && (!storeDetails || storeDetails.status !== 'active')) return <Empty kind="store" title="Esta tienda no está disponible" text="Puedes seguir explorando otras ofertas de MAYAMI." href="/" action="Ir al inicio" />;
  const paramsFor = () => profile ? storeQueryParams(s) :
    new URLSearchParams(Object.entries(s).flatMap(([k, v]) => typeof v === 'string' ? [[k, v]] : []));
  const tabParams = paramsFor();
  tabParams.delete('vista');
  const productsTab = catalogHref(routePath, tabParams);
  tabParams.set('vista', 'tienda');
  const aboutTab = catalogHref(routePath, tabParams);
  if (showStoreAbout && storeDetails) return (
    <div className="search-page" data-store-page>
      <StoreProfile store={storeDetails} catalogHref={productsTab} aboutHref={aboutTab} showAbout />
    </div>
  );
  // Losing the filter menu must not discard the results, store or active category.
  const categories = (taxonomy ?? []).map(c => ({ ...c, name: departmentName(c) }));
  // An unfiltered miss shouldn't leave the customer sorting an empty grid.
  const priceFilter = invalidRange || minimum != null || maximum != null;
  const canClear = !!availability || priceFilter;
  const collectionHeading = !!selection && !q && !category && !storeDetails;
  const editorial = collectionHeading && !canClear;
  if (!products.length && page === 1 && editorial) return noCollection;
  if (!products.length && page === 1 && !canClear && !store && !collection && (!!q !== !!category)) {
    const selected = categories.find(c => c.slug === category);
    const ids = new Set(covered);
    const alternatives = catalogCategoryGroups(filterCategories(categories, covered, category))
      .filter(({parent, children}) => parent.slug !== category &&
        (ids.has(parent.id) || children.some(child => ids.has(child.category.id))))
      .slice(0, 4);
    return <div className="wrap search-page">
      <div className="search-empty search-miss">
        <Empty primary title={q ? 'No encontramos productos' : selected ? `Aún no hay productos en ${selected.name}` : !taxonomy ? 'No encontramos productos' : 'Esta categoría no está disponible'}
          text={q ? 'Prueba con la marca o con menos palabras.' : alternatives.length ? 'Busca en todo el catálogo o elige otra categoría.' : 'Busca por nombre o marca en todo el catálogo.'}
          href="/buscar" action="Ver todo el catálogo">
          {q ? <EditHeaderQuery /> : <SearchRetry action={routePath} query="" label="Buscar en todo el catálogo">{null}</SearchRetry>}
          {alternatives.length > 0 && <nav className="empty-departments" aria-label="Otras categorías con productos">
            {alternatives.map(({parent}) => <Link key={parent.id} prefetch={false} href={categoryPath(parent.slug)}>
              {departmentName(parent)} <ArrowRight size={15} aria-hidden="true" />
            </Link>)}
          </nav>}
        </Empty>
      </div>
    </div>;
  }
  const hasMore = products.length > 24;
  products = products.slice(0, 24);
  let metadata;
  try { metadata = await publicCatalogMetadata(products.map(p => p.id)); } catch { return <Failure href={routePath} message="No pudimos cargar las opciones del catálogo." />; }
  const visibleProducts = products.filter(product => metadata[product.id]);
  const count = visibleProducts.length;
  const resultsSummary = `${count} ${count === 1 ? 'producto' : 'productos'}${hasMore || page > 1 ? ' en esta página' : ''}`;
  const selectedCategory = categories.find(c => c.slug === category);
  const match = !taxonomy && category && visibleProducts.find(p => p.category_slug === category);
  const categoryLabel = selectedCategory?.name || (match && match.category_name
    ? departmentName({ name: match.category_name, slug: category }) : category);
  const sectionTitle = selectedCategory?.name || (selection ? selection.title : availability === 'on_order' ? 'Por encargo' : sort === 'newest' ? 'Novedades' : 'Catálogo');
  const storeName = storeDetails && storeDisplayName(storeDetails);
  const title = q ? <>Resultados<span className="search-query-name"> para “{q}”</span></> : storeName ? `Productos de ${storeName}` : sectionTitle;
  const contextTitle = storeName || sectionTitle;
  const ResultsTitle = storeDetails ? 'h2' : 'h1';
  const groups = catalogCategoryGroups(filterCategories(categories, covered, category));
  const pagination = (n: number) => {
    const params = paramsFor();
    if (n === 1) params.delete('page');
    else params.set('page', String(n));
    return catalogHref(routePath, params);
  };
  const filteredUrl = (remove: string[]) => {
    const params = paramsFor();
    for (const key of [...remove, 'page']) params.delete(key);
    return catalogHref(routePath, params);
  };
  const availableParams = paramsFor();
  availableParams.delete('page');
  availableParams.set('availability', 'available');
  const showAvailable = !availability && !invalidRange && count > 0 &&
    (hasMore || page > 1 || (visibleProducts.some(item => item.availability === 'available') &&
      visibleProducts.some(item => item.availability !== 'available')));
  const clearUrl = filteredUrl(['availability', 'min', 'max', 'sort']);
  const removeRestrictions = availability && priceFilter ? 'Quitar precio y disponibilidad'
    : availability ? 'Quitar filtro de disponibilidad' : 'Quitar rango de precios';
  const widenCategory = !!q && !!category && !canClear;
  const emptyHint = canClear
    ? availability && priceFilter ? 'Prueba sin el rango de precios ni el filtro de disponibilidad.'
      : availability ? 'Prueba con cualquier disponibilidad.' : 'Prueba sin el rango de precios.'
    : widenCategory ? 'Prueba en todas las categorías o cambia las palabras de tu búsqueda.'
    : 'Prueba otras palabras o explora otra categoría.';
  const storeIndex = !!storeDetails && !q && !category && !collection && !canClear && page === 1;
  const storeEmpty = storeIndex && !products.length;
  const compactStore = storeIndex && products.length <= 3 && sort === 'relevance';
  const onlyMatch = products.length === 1 && page === 1 && !store && !category && !!q && !collection &&
    !canClear && sort === 'relevance' ? visibleProducts[0] : undefined;
  const matchCategory = onlyMatch && categories.find(c => c.slug === onlyMatch.category_slug);
  const showTools = !storeEmpty && !compactStore && !onlyMatch;
  const categoryHeading = !!selectedCategory && !q && !storeDetails;
  const onlyAvailable = availability === 'available';
  const browsing = !store && !q && !collection && !canClear && sort === 'relevance' && page === 1 && count > 0;
  const parent = browsing && selectedCategory && categories.find(c => c.id === selectedCategory.parent_id && c.id !== selectedCategory.id);
  const shortcuts = !browsing || !covered?.length ? [] : category
    ? groups.find(group => group.parent.id === selectedCategory?.id)?.children.map(entry => entry.category) ?? []
    : groups.map(group => group.parent);
  const primaryLinks = selectedCategory ? 3 : 4;
  const trail = browsing && selectedCategory ? [
    { title: 'Inicio', href: '/' }, { title: 'Catálogo', href: '/buscar' },
    ...(parent ? [{ title: parent.name, href: categoryPath(parent.slug) }] : []),
    { title: selectedCategory.name, href: categoryPath(selectedCategory.slug) },
  ] : null;
  const orderHeading = availability === 'on_order' && !q && !category && !collection && !storeDetails;
  const activeFilters = [
    ...(selection && !collectionHeading ? [{ label: selection.title, remove: ['collection'] }] : []),
    ...(category && !categoryHeading ? [{ label: categoryLabel, remove: ['category'] }] : []),
    ...(availability && !onlyAvailable && !orderHeading ? [{ label: availabilities[availability], remove: ['availability'] }] : []),
    ...(priceFilter && !invalidRange ? [{
      label: minimum != null && maximum != null ? `USD ${amountLabel(minimum)}–${amountLabel(maximum)}` : minimum != null ? `Desde USD ${amountLabel(minimum)}` : `Hasta USD ${amountLabel(maximum)}`,
      remove: ['min', 'max'],
    }] : []),
  ];
  return (
    <div className={storeDetails ? 'search-page' : 'wrap search-page'} data-store-page={!!storeDetails || undefined}>
      {trail && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({
        '@context': 'https://schema.org', '@type': 'BreadcrumbList',
        itemListElement: trail.map(({ title, href }, index) => ({
          '@type': 'ListItem', position: index + 1, name: title, item: siteOrigin + href,
        })),
      }) }} />}
      {storeDetails ? <StoreProfile store={storeDetails} catalogHref={productsTab} aboutHref={aboutTab} showAbout={false} /> : <nav className="breadcrumbs" aria-label="Ruta de navegación">
        <Link prefetch={false} href="/">
          Inicio
        </Link>
        {trail?.slice(1, -1).map(step => <span key={step.href} className="breadcrumb-step">
          <span aria-hidden="true">/</span><Link prefetch={false} href={step.href}>{step.title}</Link>
        </span>)}
        <span aria-hidden="true">/</span>
        <span aria-current="page">{q ? 'Búsqueda' : contextTitle}</span>
      </nav>}
      {shortcuts.length > 0 && <nav className="category-rail" key={category}
        aria-label={selectedCategory ? 'Subcategorías de ' + selectedCategory.name : 'Explorar categorías'}>
        <div className="rail-main">
          {shortcuts.map((c, index) => <Link key={c.id} href={categoryPath(c.slug)} prefetch={false}
            className={index >= primaryLinks ? 'rail-wide' : undefined}>{c.name}</Link>)}
        </div>
        <details className="rail-more">
          <summary>Más <ChevronDown size={16} aria-hidden="true" /></summary>
          <div className="rail-options">
            {shortcuts.slice(primaryLinks).map(c => <Link key={c.id} href={categoryPath(c.slug)} prefetch={false}>{c.name}</Link>)}
            <Link prefetch={false} href="/favoritos">Favoritos</Link>
            <Link prefetch={false} href="/buscar?sort=newest">Novedades</Link>
            <Link prefetch={false} href="/buscar?availability=on_order">Por encargo</Link>
          </div>
        </details>
      </nav>}
      <div id={storeDetails ? "productos" : undefined} className={storeDetails ? 'wrap search-layout' : 'search-layout'} data-compact-layout={!showTools || undefined} data-only-match={!!onlyMatch || undefined}>
        <header className="search-heading" data-selection={collectionHeading || undefined}>
          <div>
            {collectionHeading && <Link className="category-back" prefetch={false} href={filteredUrl(['collection'])}
              aria-label="Salir de la colección"><ArrowRight size={19} aria-hidden="true" /></Link>}
            {categoryHeading && <Link className="category-back" prefetch={false} href={parent ? categoryPath(parent.slug) : filteredUrl(['category'])}
              aria-label={parent ? 'Volver a ' + parent.name : 'Ver todas las categorías'}><ArrowRight size={19} aria-hidden="true" /></Link>}
            <ResultsTitle>{onlyMatch ? <>1 resultado<span className="sr-only"> para “{q}”</span></>
              : storeIndex && !hasMore && count ? count === 1 ? '1 producto' : `${count} productos` : title}</ResultsTitle>
            {!onlyMatch && !storeDetails && !invalidRange && <p className="results-count" data-paginated={hasMore && page === 1 || undefined} role="status">
              {resultsSummary}{page > 1 ? ` · Página ${page}` : ''}
              {q && !selection && !category && !availability && contextTitle !== 'Catálogo' && <span> · {contextTitle}</span>}
            </p>}
            {collectionHeading && selection?.subtitle && page === 1 && <p className="selection-intro">{selection.subtitle}</p>}
          </div>
            {onlyMatch && <EditHeaderQuery inline />}
            {onlyAvailable && <Link className="available-shortcut selected-availability stock-filter" prefetch={false}
              href={filteredUrl(['availability'])} aria-label="Quitar filtro Disponible">
              <span className="stock-track" aria-hidden="true" /> Disponible <X size={15} aria-hidden="true" />
            </Link>}
            {orderHeading && <Link className="available-shortcut" prefetch={false}
              href={filteredUrl(['availability'])} aria-label="Ver todos, quitar filtro Por encargo">
              Ver todos <ArrowRight size={15} aria-hidden="true" />
            </Link>}
            {showTools && showAvailable && !collectionHeading && <Link className="available-shortcut stock-filter" prefetch={false}
              href={catalogHref(routePath, availableParams)} aria-label="Solo disponibles">
              <span className="stock-track stock-filter-empty" aria-hidden="true" /> Solo disponibles
            </Link>}
        </header>
        {showTools && <div className="catalog-tools"><SearchFilters action={routePath} resultsSummary={resultsSummary}
            categoryLabel={categoryLabel || 'Todas las categorías'} categories={
            <fieldset className="filter-categories">
              <legend>Categoría</legend>
              <div className="filter-category-list">
                <label><input type="radio" name="category" value="" defaultChecked={!category} />Todas las categorías</label>
                {category && !selectedCategory && <label>
                  <input type="radio" name="category" value={category} defaultChecked />{categoryLabel}
                </label>}
                {groups.map(({ parent, children }) => (
                  <div className="category-family" key={parent.id}>
                    <label>
                      <input type="radio" name="category" value={parent.slug} defaultChecked={category === parent.slug} />
                      {parent.name}
                    </label>
                    {children.length > 0 && <details open={children.some(item => item.category.slug === category) || undefined}>
                      <summary aria-label={`Subcategorías de ${parent.name}`}><ChevronDown size={17} aria-hidden="true" /></summary>
                      <div className="category-children">
                        {children.map(({ category: child, depth }) => <label key={child.id} style={depth > 1 ? { paddingInlineStart: (Math.min(depth, 3) - 1) * 10 } : undefined}>
                          <input type="radio" name="category" value={child.slug} defaultChecked={category === child.slug} />
                          {child.name}
                        </label>)}
                      </div>
                    </details>}
                  </div>
                ))}
              </div>
              {!taxonomy && <p className="category-reload">
                No cargaron todas las categorías. <a className="text-link" href={productsTab}>Volver a intentar</a>
              </p>}
            </fieldset>
            } initialProblem={issue ? { message: issue, field } : undefined} key={`filters-${JSON.stringify(s)}`} active={activeFilters.filter(filter => !filter.remove.includes('collection')).length + Number(onlyAvailable)} clearHref={canClear ? clearUrl : undefined} applied={[category, availability ?? '', single(s.min), single(s.max)]}>
            {q && <input type="hidden" name="q" value={q} />}
            {store && !profile && <input type="hidden" name="store" value={store} />}
            {collection && <input type="hidden" name="collection" value={collection} />}
            <input type="hidden" name="sort" value={sort} />
            <fieldset className="filter-section">
              <legend>Disponibilidad</legend>
              <div className="availability-choices">
                {Object.entries({ '': 'Todas', ...availabilities }).map(([value, label]) => (
                  <label key={value}>
                    <input type="radio" name="availability" value={value} defaultChecked={(availability ?? '') === value} />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset className="filter-section">
              <legend>Precio en USD</legend>
              <div className="price-inputs">
                <label>
                  Desde
                  <input type="text" inputMode="decimal" enterKeyHint="done" name="min" autoComplete="off" aria-describedby="price-hint" defaultValue={single(s.min)} placeholder="Mínimo" />
                </label>
                <label>
                  Hasta
                  <input type="text" inputMode="decimal" enterKeyHint="done" name="max" autoComplete="off" aria-describedby="price-hint" defaultValue={single(s.max)} placeholder="Máximo" />
                </label>
              </div>
              <p id="price-hint" className="muted">Puedes usar 19,90 o 19.90.</p>
            </fieldset>
        </SearchFilters>
        {!invalidRange && <SearchSortControl editorial={editorial} action={routePath} value={sort} key={`sort-${JSON.stringify(s)}`}>
          {Object.entries({ q, store: profile ? undefined : store, collection, category, availability, min: single(s.min), max: single(s.max) })
            .filter(([, value]) => value).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
        </SearchSortControl>}
        </div>}
        <section id="catalog-results" aria-label="Resultados" className="search-results">
          {activeFilters.length > 0 && <nav className="active-filters" aria-label="Filtros activos">
            {activeFilters.map(filter => <Link key={filter.remove[0]} prefetch={false} href={filteredUrl(filter.remove)} aria-label={`Quitar filtro ${filter.label}`}>
              {filter.label}<X size={14} aria-hidden="true" />
            </Link>)}
          </nav>}
          {invalidRange ? <p className="notice price-range-notice" role="alert">
            <strong>Revisa el rango de precios.</strong> {issue} <Link prefetch={false} className="text-link" href={filteredUrl(['min', 'max'])}>Quitar rango de precios</Link>
          </p> : products.length ? (
            <>
              {count ? <>{!storeDetails && <h2 className="sr-only">Productos encontrados</h2>}<ProductGrid products={visibleProducts} metadata={metadata} /></> : (
                <Empty title="No hay productos en esta página" text="Vuelve al catálogo para seguir buscando." />
              )}
              {matchCategory && <Link prefetch={false} className="more-in-category text-link" href={categoryPath(matchCategory.slug)}>
                Explorar {matchCategory.name} <ArrowRight size={16} aria-hidden="true" />
              </Link>}
              {(page > 1 || hasMore) && <nav className="pagination" aria-label="Páginas de resultados">
                {page > 1 && (
                  <Link prefetch={false} className="button secondary" href={pagination(page - 1)}>
                    Anterior
                  </Link>
                )}
                <span>Página {page}</span>
                {hasMore && (
                  <Link prefetch={false} className="button secondary" href={pagination(page + 1)}>
                    Siguiente <ArrowRight size={17} />
                  </Link>
                )}
              </nav>}
            </>
          ) : (
            <div className="search-empty">
              <Empty kind={storeEmpty ? 'store' : 'search'}
                title={page > 1 ? 'No hay más productos en esta página' : storeEmpty ? `${storeName} aún no tiene productos publicados`
                  : 'No encontramos productos'}
                text={page > 1 ? 'Vuelve a los resultados anteriores sin cambiar tu búsqueda.' : storeEmpty ? 'Puedes volver más adelante o explorar las otras tiendas de MAYAMI.' : emptyHint}
                href={page > 1 ? pagination(page - 1) : storeEmpty ? '/' : canClear ? filteredUrl(['availability', 'min', 'max']) : widenCategory ? filteredUrl(['category']) : filteredUrl(store && collection ? ['q', 'category', 'collection'] : ['q', 'category'])}
                action={page > 1 ? 'Volver a la página anterior' : storeEmpty ? 'Explorar MAYAMI' : canClear ? removeRestrictions : widenCategory ? 'Buscar en todas las categorías' : store ? 'Ver productos de la tienda' : collection ? 'Ver colección' : 'Ver todo el catálogo'}
              >
                {!storeEmpty && page === 1 && <SearchRetry action={routePath} query={q}
                  label="Editar búsqueda">
                  {Object.entries({ store: profile ? undefined : store, category, collection, availability, min: single(s.min), max: single(s.max), sort: sort === 'relevance' ? undefined : sort })
                    .filter(([, value]) => value).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
                </SearchRetry>}
              </Empty>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

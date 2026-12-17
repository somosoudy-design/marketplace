import './search.css';
export default function LoadingCatalog() {
  return <div className="wrap catalog-loading" role="status" aria-label="Cargando productos">
    <div className="skeleton loading-heading" />
    <div className="loading-layout" aria-hidden="true">
      <div className="loading-controls"><div className="skeleton" /><div className="skeleton" /></div>
      <div className="search-page">
        <div className="search-results">
          <div className="product-grid">
            {Array.from({ length: 8 }, (_, i) => <div key={i} className="loading-product">
              <div className="skeleton" /><div className="skeleton" /><div className="skeleton" />
            </div>)}
          </div>
        </div>
      </div>
    </div>
  </div>;
}

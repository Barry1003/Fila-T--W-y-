/**
 * Shown while the shop's catalogue query runs — so a cold database start shows a
 * branded skeleton grid rather than a blank page.
 */
export default function ShopLoading() {
  return (
    <div className="route-loading" role="status" aria-label="Loading products">
      <div aria-hidden="true">
        <div className="promo-carousel">
          <div className="skeleton shop-promo-skeleton" style={{ borderRadius: 12 }} />
        </div>
        <div className="shop-heading page-gutter max-w-[1440px] mx-auto pt-12 pb-10">
          <div className="skeleton" style={{ height: 40, width: 200, marginBottom: '1rem' }} />
          <div className="skeleton" style={{ height: 16, width: 100 }} />
        </div>
        <div className="shop-layout page-gutter max-w-[1440px] mx-auto pt-10 pb-24 flex items-start">
          <div className="shop-sidebar w-[220px] shrink-0">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="skeleton" style={{ height: 100, marginBottom: '2rem' }} />
            ))}
          </div>
          <div className="shop-grid flex-1 grid grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i}>
                <div className="skeleton aspect-[3/4]" style={{ marginBottom: '1rem' }} />
                <div className="skeleton" style={{ height: 14, width: '80%', marginBottom: '0.5rem' }} />
                <div className="skeleton" style={{ height: 14, width: '40%' }} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

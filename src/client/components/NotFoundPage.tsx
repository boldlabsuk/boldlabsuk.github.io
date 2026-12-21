/** Gives visitors a way home from a missing page. */
export function NotFoundPage() {
  return (
    <section className="section-band not-found-page">
      <div>
        <p className="eyebrow">404</p>
        <h1>Page not found.</h1>
        <p>The page you requested does not exist on this site.</p>
        <a className="button button-primary" href="/">
          Return home
        </a>
      </div>
    </section>
  )
}

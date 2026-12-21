'use client'

/** Offers a fresh request if the directory or a profile fails to load. */
export default function PeopleError() {
  return (
    <section className="section-band not-found-page">
      <div>
        <h1>People are temporarily unavailable</h1>
        <p>We couldn’t load the directory. Please try again in a moment.</p>
        <button
          className="button button-primary"
          type="button"
          onClick={() => window.location.reload()}
        >
          Try again
        </button>
      </div>
    </section>
  )
}

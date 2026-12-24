/**
 * Displays the high-priority vector wordmark at its original aspect ratio.
 *
 * @param props The sizing class for the header or homepage.
 * @returns A decorative image beside the accessible brand name.
 */
export function SiteLogo({ className }: { className: string }) {
  // Sharing the URL lets the browser reuse the header image in the hero.
  return (
    // biome-ignore lint/performance/noImgElement: The vector logo needs no raster optimisation.
    <img
      className={className}
      src="/bold_full_vector_logo.svg"
      width="1995"
      height="788"
      loading="eager"
      decoding="sync"
      fetchPriority="high"
      alt=""
    />
  )
}

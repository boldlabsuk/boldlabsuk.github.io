import { connection } from 'next/server'
import PhdPage from '@/client/opportunities/PhdPage'
import {
  getApplicationStatus,
  phdAdvertMeta,
} from '@/shared/opportunities/opportunities'

export const metadata = {
  alternates: { canonical: '/opportunities/phd' },
  ...phdAdvertMeta,
  openGraph: phdAdvertMeta,
}

/** Render the PhD advert for the current application window. */
export default async function PhdAdvert() {
  // A build can outlive either application window.
  await connection()
  return <PhdPage status={getApplicationStatus()} />
}

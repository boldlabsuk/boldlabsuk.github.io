import { connection } from 'next/server'
import { OpportunitiesPage } from '@/client/opportunities/OpportunitiesPage'
import {
  getApplicationStatus,
  opportunitiesMeta,
} from '@/shared/opportunities/opportunities'

export const metadata = {
  alternates: { canonical: '/opportunities' },
  ...opportunitiesMeta,
  openGraph: opportunitiesMeta,
}

/** Offer the application and enquiry routes open at the time of the visit. */
export default async function Opportunities() {
  // Check the deadlines on each visit so a closing date needs no rebuild.
  await connection()
  return <OpportunitiesPage status={getApplicationStatus()} />
}

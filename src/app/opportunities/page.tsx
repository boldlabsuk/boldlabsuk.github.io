import { connection } from 'next/server'
import { OpportunitiesPage } from '@/client/features/opportunities/OpportunitiesPage'
import {
  getApplicationStatus,
  opportunitiesMeta,
} from '@/shared/content/opportunities'

export const metadata = {
  alternates: { canonical: '/opportunities' },
  ...opportunitiesMeta,
  openGraph: opportunitiesMeta,
}

export default async function Opportunities() {
  await connection()
  return <OpportunitiesPage status={getApplicationStatus()} />
}

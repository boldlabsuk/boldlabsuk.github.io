import { connection } from 'next/server'
import PhdPage from '@/client/features/opportunities/PhdPage'
import {
  getApplicationStatus,
  phdAdvertMeta,
} from '@/shared/content/opportunities'

export const metadata = {
  alternates: { canonical: '/opportunities/phd' },
  ...phdAdvertMeta,
  openGraph: phdAdvertMeta,
}

export default async function PhdAdvert() {
  await connection()
  return <PhdPage status={getApplicationStatus()} />
}

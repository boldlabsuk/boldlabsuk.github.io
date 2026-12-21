import { NotFoundPage } from '@/client/components/NotFoundPage'
import { siteMeta } from '@/shared/site'

export const metadata = {
  title: `Page Not Found | ${siteMeta.name}`,
  description: 'The requested page could not be found.',
  openGraph: null,
  alternates: null,
}

export default NotFoundPage

import { NotFoundPage } from '@/client/features/not-found/NotFoundPage'
import { siteMeta } from '@/shared/content/site'

export const metadata = {
  title: `Page Not Found | ${siteMeta.name}`,
  description: 'The requested page could not be found.',
  openGraph: null,
  alternates: null,
}

export default NotFoundPage

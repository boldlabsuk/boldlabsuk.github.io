import { Firestore } from '@google-cloud/firestore'
import { getVercelOidcToken } from '@vercel/oidc'
import { IdentityPoolClient } from 'google-auth-library'
import { publicPeopleSchema } from '../src/shared/people/contract.ts'

// Each Google trust policy also checks the immutable Vercel team and project IDs.
const databases = {
  prj_FeghyO1886T4LT4qcui04i9coYxS: ['bold-people-stage-26f6', '564379683657'],
  prj_Krx1sMzbMs4OZ5aqCNI70dPbcv7v: ['bold-people-prod-26f6', '583844264254'],
}

/** Connects this content server to its own private, read-only Firestore document. */
function publishedDirectory() {
  const target = databases[process.env.VERCEL_PROJECT_ID]
  if (!target) throw new Error('Unknown content server')
  const [projectId, number] = target

  // The Google client renews short-lived credentials without a service key.
  const auth = new IdentityPoolClient({
    audience: `//iam.googleapis.com/projects/${number}/locations/global/workloadIdentityPools/bold-api/providers/vercel`,
    subject_token_type: 'urn:ietf:params:oauth:token-type:jwt',
    token_url: 'https://sts.googleapis.com/v1/token',
    subject_token_supplier: { getSubjectToken: () => getVercelOidcToken() },
  })
  const database = new Firestore({ projectId, preferRest: true, auth })
  return database.doc('publicContent/people-v1')
}

let directory

/** Serves the current approved roster or fails closed on missing or invalid data. */
export default async function people(request, response) {
  if (!['GET', 'HEAD'].includes(request.method)) {
    response.setHeader('Allow', 'GET, HEAD')
    return response.status(405).end()
  }

  try {
    // Reuse the connection, but read and validate the publication on every request.
    directory ??= publishedDirectory()
    const snapshot = await directory.get()
    const people = publicPeopleSchema.parse(snapshot.get('people'))
    return response.status(200).json(people)
  } catch (error) {
    // Never report record values, credentials or validation details in logs.
    console.error('Public directory unavailable', error.name, error.code)
    return response
      .status(503)
      .json({ error: 'People are temporarily unavailable' })
  }
}

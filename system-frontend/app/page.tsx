import { redirect } from 'next/navigation'

/**
 * Root page — handles SSO redirect from landing website.
 *
 * Landing-backend redirects users to:
 *   https://oioption.com/app/?sso_code=<code>
 *
 * We forward the code to /login?code=<code> so the AuthProvider
 * can exchange it before protected dashboard hooks start firing.
 */
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ sso_code?: string; code?: string }>
}) {
  const params = await searchParams
  const code = params.sso_code || params.code
  if (code) {
    redirect(`/login?code=${encodeURIComponent(code)}`)
  }
  redirect('/dashboard')
}

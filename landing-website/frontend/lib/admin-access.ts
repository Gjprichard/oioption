const PRIMARY_ADMIN_EMAIL = 'richard@heidegger.com'

type AdminSessionLike = {
  email?: string | null
  is_admin?: boolean | null
  is_active?: boolean | null
}

export function isPrimaryAdminEmail(email: string | null | undefined) {
  return (email || '').trim().toLowerCase() === PRIMARY_ADMIN_EMAIL
}

export function isAllowedAdminSession(session: AdminSessionLike | null | undefined) {
  return !!session?.is_admin && !!session?.is_active && isPrimaryAdminEmail(session.email)
}

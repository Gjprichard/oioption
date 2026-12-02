import { DEFAULT_LOCALE, LOCALE_TAGS, isSupportedLocale } from './locales/config'
import {
  normalizeSystemUrl,
  redirectToBackupOrigin,
  shouldFailoverNetworkError,
  shouldFailoverStatus,
} from './domain'

/**
 * API 客户端
 *
 * 新会话优先使用 HttpOnly Cookie。localStorage token 仅保留为旧会话兼容，
 * 并在成功刷新为 Cookie 会话后自动清理。
 */

const SESSION_ONLY_HEADER = 'X-Session-Only'

// API 基础路径
// - 浏览器环境：使用相对路径 /api/v1（由 Nginx 代理到后端）
// - 服务端环境：使用环境变量或本地开发地址
function getApiBaseUrl(): string {
  if (typeof window !== 'undefined') {
    return '/api/v1'
  }

  if (typeof process !== 'undefined' && process.env && process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL
  }

  return 'http://localhost:8000/api/v1'
}

interface ApiResponse<T> {
  data?: T
  error?: string
}

function getLegacyAccessToken(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem('access_token')
}

function getLegacyRefreshToken(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem('refresh_token')
}

function hasLegacyTokens(): boolean {
  return !!(getLegacyAccessToken() || getLegacyRefreshToken())
}

function withSessionOnlyHeaders(headers: Record<string, string> = {}) {
  return {
    ...headers,
    [SESSION_ONLY_HEADER]: '1',
  }
}

function getLocaleHeader(): string {
  if (typeof window === 'undefined') return LOCALE_TAGS.en
  const stored = window.localStorage.getItem('locale')
  const locale = isSupportedLocale(stored) ? stored : DEFAULT_LOCALE
  return LOCALE_TAGS[locale]
}

let bootstrappingCookieSession: Promise<boolean> | null = null

function availabilityFailoverMessage(): string {
  return redirectToBackupOrigin()
    ? '主域名不可用，正在切换到备用域名...'
    : '服务暂时不可用'
}

async function refreshAccessToken(refreshToken?: string | null): Promise<ApiResponse<LoginResponse>> {
  try {
    const apiBaseUrl = getApiBaseUrl()
    const response = await fetch(`${apiBaseUrl}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
      headers: withSessionOnlyHeaders({
        'Content-Type': 'application/json',
        'Accept-Language': getLocaleHeader(),
      }),
      body: JSON.stringify(refreshToken ? { refresh_token: refreshToken } : {}),
    })

    if (shouldFailoverStatus(response.status)) {
      return { error: availabilityFailoverMessage() }
    }

    if (!response.ok) {
      return { error: '刷新令牌已过期' }
    }

    const data = await response.json().catch(() => ({}))
    clearTokens()
    return { data }
  } catch (error) {
    if (shouldFailoverNetworkError(error)) {
      return { error: availabilityFailoverMessage() }
    }
    return { error: '刷新令牌失败' }
  }
}

async function bootstrapCookieSession(): Promise<boolean> {
  const refreshToken = getLegacyRefreshToken()
  if (!refreshToken) return false

  if (!bootstrappingCookieSession) {
    bootstrappingCookieSession = refreshAccessToken(refreshToken)
      .then((result) => !!result.data)
      .finally(() => {
        bootstrappingCookieSession = null
      })
  }

  return bootstrappingCookieSession
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {},
  retry = true
): Promise<ApiResponse<T>> {
  try {
    const apiBaseUrl = getApiBaseUrl()
    const legacyAccessToken = getLegacyAccessToken()

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Accept-Language': getLocaleHeader(),
      ...(options.headers as Record<string, string>),
    }

    if (legacyAccessToken) {
      headers.Authorization = `Bearer ${legacyAccessToken}`
    }

    const response = await fetch(`${apiBaseUrl}${endpoint}`, {
      ...options,
      credentials: 'include',
      headers,
    })

    if (shouldFailoverStatus(response.status)) {
      return { error: availabilityFailoverMessage() }
    }

    if (response.status === 401 && retry && typeof window !== 'undefined') {
      const recovered = getLegacyRefreshToken()
        ? await bootstrapCookieSession()
        : !!(await refreshAccessToken()).data

      if (recovered) {
        return request<T>(endpoint, options, false)
      }

      clearTokens()
    }

    let data
    try {
      const contentType = response.headers.get('content-type')
      if (contentType && contentType.includes('application/json')) {
        data = await response.json()
      } else {
        const text = await response.text()
        throw new Error(`服务器返回非JSON响应: ${text.substring(0, 100)}`)
      }
    } catch (parseError: any) {
      if (parseError.message && parseError.message.includes('服务器返回')) {
        throw parseError
      }
      throw new Error(`响应解析失败: ${parseError.message}`)
    }

    if (!response.ok) {
      if (response.status === 401) {
        return { error: data.detail || '认证已过期，请重新登录' }
      }
      if (response.status === 403) {
        return { error: data.detail || '无权限访问' }
      }
      if (response.status === 429) {
        return { error: data.detail || '请求过于频繁，请稍后重试' }
      }
      return { error: data.detail || '请求失败' }
    }

    if (typeof window !== 'undefined' && hasLegacyTokens()) {
      void bootstrapCookieSession()
    }

    return { data }
  } catch (error: any) {
    if (shouldFailoverNetworkError(error)) {
      return { error: availabilityFailoverMessage() }
    }
    const errorMessage = error.message || '网络错误'
    console.error('API Request Error:', {
      endpoint,
      apiBaseUrl: getApiBaseUrl(),
      error: errorMessage,
      stack: error.stack,
    })
    return {
      error: errorMessage === 'Failed to fetch' ? '无法连接到服务器，请检查网络连接' : errorMessage,
    }
  }
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {},
  retry = true
): Promise<ApiResponse<T>> {
  return request<T>(endpoint, options, retry)
}

// ========== Auth API ==========

export interface LoginRequest {
  email: string
  password: string
}

export interface RegisterRequest {
  email: string
  name: string
  password: string
  phone?: string
  verification_code: string
  captcha_id: string
  captcha_answer: string
}

export interface LoginResponse {
  session_established?: boolean
  access_token?: string
  refresh_token?: string
  token_type: string
  expires_in: number
}

export async function register(data: RegisterRequest) {
  return apiRequest<{ message: string; success: boolean }>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function sendRegistrationVerification(data: { email: string; name: string; captcha_id: string; captcha_answer: string }) {
  return apiRequest<{ success: boolean; message: string; expires_in?: number; retry_after?: number }>('/auth/register/verification/send', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function getRegistrationCaptcha() {
  return apiRequest<{ captcha_id: string; image_data_url: string; expires_in: number }>('/payment/captcha', {
    method: 'POST',
    body: JSON.stringify({}),
  })
}

export interface UserInfo {
  id: number
  email: string
  name: string
  phone?: string
  is_verified: boolean
  created_at: string
}

export interface LicenseInfo {
  id: number
  plan_type: string
  billing_cycle: string
  start_date: string
  end_date: string
  is_active: boolean
  days_remaining: number
}

export interface UserWithLicense {
  user: UserInfo
  license?: LicenseInfo
}

export interface DashboardSessionInfo {
  email: string
  name: string
  current_plan: string | null
  plan_expires_at: string | null
  is_active: boolean
  is_admin: boolean
  has_active_license: boolean
  system_url: string
  access_token: string | null
}

export async function login(data: LoginRequest) {
  try {
    const apiBaseUrl = getApiBaseUrl()
    const response = await fetch(`${apiBaseUrl}/auth/login`, {
      method: 'POST',
      credentials: 'include',
      headers: withSessionOnlyHeaders({
        'Content-Type': 'application/json',
        'Accept-Language': getLocaleHeader(),
      }),
      body: JSON.stringify(data),
    })

    if (shouldFailoverStatus(response.status)) {
      return { error: availabilityFailoverMessage() }
    }

    const payload = await response.json().catch(() => ({}))
    if (!response.ok) {
      return { error: payload.detail || '登录失败' }
    }

    clearTokens()
    return { data: payload as LoginResponse }
  } catch (error: any) {
    if (shouldFailoverNetworkError(error)) {
      return { error: availabilityFailoverMessage() }
    }
    return { error: error.message || '网络错误' }
  }
}

export async function getMe() {
  return request<UserWithLicense>('/auth/me')
}

export async function getDashboardSession() {
  return request<DashboardSessionInfo>('/user/dashboard')
}

export async function verifyAccess() {
  return request<{
    allowed: boolean
    plan_type: string
    expires_at: string
    system_url: string
  }>('/auth/verify-access')
}

export async function logoutSession() {
  try {
    const apiBaseUrl = getApiBaseUrl()
    await fetch(`${apiBaseUrl}/auth/logout`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'Accept-Language': getLocaleHeader(),
      },
    })
  } finally {
    clearTokens()
  }
}

// ========== SSO API ==========

export interface SSOCodeResponse {
  code: string
  expires_in: number
  redirect_url: string
}

export async function generateSSOCode(targetUrl?: string) {
  return request<SSOCodeResponse>('/auth/generate-sso-code', {
    method: 'POST',
    body: JSON.stringify({ target_url: normalizeSystemUrl(targetUrl) }),
  })
}

// ========== Payment API ==========

export interface CreateOrderRequest {
  email: string
  name: string
  phone?: string
  plan_type: 'basic' | 'professional' | 'enterprise'
  billing_cycle: '7days' | '1month' | '3months' | '6months' | '1year' | 'onetime'
  payment_method: 'btc' | 'eth' | 'usdt_erc20' | 'usdt_trc20'
  email_verification_token: string
  captcha_id: string
  captcha_answer: string
  service_terms_accepted: true
  risk_disclosure_accepted: true
  privacy_accepted: true
  refund_policy_accepted: true
  legal_terms_version: string
}

export interface PaymentSecurityConfig {
  captcha_required: boolean
  email_code_ttl_minutes: number
  email_code_cooldown_seconds: number
  captcha_ttl_minutes: number
}

export interface PaymentVerificationResponse {
  success: boolean
  message: string
  expires_in?: number
  retry_after?: number
  email_verification_token?: string
}

export interface PaymentCaptchaResponse {
  captcha_id: string
  image_data_url: string
  expires_in: number
}

export interface PaymentAddress {
  currency: string
  address: string
  network: string
  amount: number
  amount_usd: number
}

export interface OrderResponse {
  order_no: string
  email: string
  plan_type: string
  billing_cycle: string
  amount_usd: number
  payment_method: string
  payment: PaymentAddress
  status: string
  created_at: string
  expires_at: string
  refund_fee_rate?: number
  refund_fee_amount_usd?: number
  refund_net_amount_usd?: number
}

export interface OrderStatus {
  order_no: string
  status: string
  payment_confirmed: boolean
  tx_hash?: string
  created_at: string
  paid_at?: string
}

export async function createOrder(data: CreateOrderRequest) {
  return request<OrderResponse>('/payment/create-order', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function getPaymentSecurityConfig() {
  return request<PaymentSecurityConfig>('/payment/security-config')
}

export async function getPaymentCaptcha() {
  return request<PaymentCaptchaResponse>('/payment/captcha', {
    method: 'POST',
    body: JSON.stringify({}),
  })
}

export async function sendPaymentVerificationCode(email: string, name: string) {
  return request<PaymentVerificationResponse>('/payment/verification/send', {
    method: 'POST',
    body: JSON.stringify({ email, name }),
  })
}

export async function verifyPaymentEmailCode(email: string, code: string) {
  return request<PaymentVerificationResponse>('/payment/verification/verify', {
    method: 'POST',
    body: JSON.stringify({ email, code }),
  })
}

export async function confirmPayment(order_no: string, tx_hash: string, email: string) {
  return request<{ message: string; success: boolean }>('/payment/confirm', {
    method: 'POST',
    body: JSON.stringify({ order_no, tx_hash, email }),
  })
}

export async function getOrderStatus(order_no: string, email: string) {
  const encodedEmail = encodeURIComponent(email)
  return request<OrderStatus>(`/payment/order/${order_no}?email=${encodedEmail}`)
}

export async function getPricing() {
  return request<any>('/payment/pricing')
}

// ========== Utils ==========

export function setTokens(accessToken: string, refreshToken: string) {
  void accessToken
  void refreshToken
  clearTokens()
}

export function clearTokens() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
  }
}

export function isLoggedIn() {
  if (typeof window !== 'undefined') {
    return !!getLegacyAccessToken()
  }
  return false
}

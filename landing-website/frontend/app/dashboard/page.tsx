'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import {
  User,
  Key,
  Settings,
  ExternalLink,
  CheckCircle,
  XCircle,
  AlertCircle,
  Loader2,
  Eye,
  EyeOff,
  TestTube2,
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import { isAllowedAdminSession } from '@/lib/admin-access'
import { apiRequest, generateSSOCode } from '@/lib/api'
import { normalizeSystemUrl } from '@/lib/domain'
import { useI18n } from '@/lib/i18n'

interface DashboardInfo {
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

interface APIConfig {
  exchange: 'okx' | 'deribit' | 'binance'
  api_key: string
  api_secret: string
  api_passphrase?: string
}

type SupportedPageLocale = 'zh' | 'en' | 'ko' | 'ja' | 'es' | 'fr' | 'ru' | 'pt'
type PlanKey = 'basic' | 'professional' | 'enterprise'

type FeatureItem = {
  name: string
  enabled: boolean
}

type PageTranslations = {
  loadFailed: string
  backToLogin: string
  title: string
  backHome: string
  active: string
  inactive: string
  currentPlan: string
  none: string
  expiryDate: string
  accountStatus: string
  statusNormal: string
  statusDisabled: string
  renewUpgrade: string
  featureAccess: string
  inactivePlan: string
  adminBadge: string
  noPlanMessage: string
  viewPlans: string
  upgradeTitle: string
  upgradeDescription: string
  upgradeNow: string
  apiConfig: string
  notConfigured: string
  configureApi: string
  securityTitle: string
  securityTip1: string
  securityTip2: string
  securityTip3: string
  enterSystemTitle: string
  enterSystemDescription: string
  redirecting: string
  enterSystem: string
  needLicense: string
  modalTitle: string
  apiKeyPlaceholder: string
  apiSecretPlaceholder: string
  passphrasePlaceholder: string
  showSecrets: string
  hideSecrets: string
  testConnection: string
  save: string
  cancel: string
  apiHelp: string
  apiHelpLink: string
  fillApiInfo: string
  okxPassphraseRequired: string
  apiSaved: string
  saveFailed: string
  testFailed: string
  ssoFailed: string
  redirectFailed: string
  loading: string
  planFeatures: Record<PlanKey, { name: string; features: FeatureItem[] }>
}

const DASHBOARD_TRANSLATIONS: Record<SupportedPageLocale, PageTranslations> = {
  en: {
    loadFailed: 'Failed to load',
    backToLogin: 'Back to login',
    title: 'Account Center',
    backHome: 'Back to home',
    active: 'Active',
    inactive: 'Inactive',
    currentPlan: 'Current Plan',
    none: 'None',
    expiryDate: 'Expiry Date',
    accountStatus: 'Account Status',
    statusNormal: 'Normal',
    statusDisabled: 'Disabled',
    renewUpgrade: 'Renew / Upgrade',
    featureAccess: 'Feature Access',
    inactivePlan: 'Inactive',
    adminBadge: 'Admin',
    noPlanMessage: 'No active plan yet. Purchase a subscription to unlock product access.',
    viewPlans: 'View Plans',
    upgradeTitle: 'Upgrade to Professional',
    upgradeDescription: 'Unlock Gamma monitor, IV surface analysis, and advanced decision tools.',
    upgradeNow: 'Upgrade Now',
    apiConfig: 'API Configuration',
    notConfigured: 'Not configured',
    configureApi: 'Configure API',
    securityTitle: 'Security Notes',
    securityTip1: 'API keys are stored encrypted.',
    securityTip2: 'Use read-only permissions only. Never grant withdrawal or trading permissions here.',
    securityTip3: 'Rotate API keys regularly to reduce key exposure risk.',
    enterSystemTitle: 'Enter Authorized Trading Workspace',
    enterSystemDescription: 'After setup is complete, launch the main system to use the workflows enabled for your account.',
    redirecting: 'Redirecting...',
    enterSystem: 'Enter System',
    needLicense: 'Purchase or renew a plan first to activate system access.',
    modalTitle: 'Configure {exchange} API',
    apiKeyPlaceholder: 'Enter API Key',
    apiSecretPlaceholder: 'Enter API Secret',
    passphrasePlaceholder: 'Enter Passphrase',
    showSecrets: 'Show secrets',
    hideSecrets: 'Hide secrets',
    testConnection: 'Test Connection',
    save: 'Save',
    cancel: 'Cancel',
    apiHelp: 'How do I get API keys?',
    apiHelpLink: 'Create an API key on {exchange} ->',
    fillApiInfo: 'Please fill in all required API fields',
    okxPassphraseRequired: 'OKX requires a passphrase',
    apiSaved: 'API configuration saved',
    saveFailed: 'Failed to save',
    testFailed: 'Connection test failed',
    ssoFailed: 'Failed to generate SSO code',
    redirectFailed: 'Redirect failed',
    loading: 'Loading...',
    planFeatures: {
      basic: {
        name: 'Basic',
        features: [
          { name: 'Dashboard Overview', enabled: true },
          { name: 'Data Monitoring Center', enabled: true },
          { name: 'Signal System (Monitoring)', enabled: true },
          { name: 'Net Position Analysis (Basic)', enabled: true },
          { name: 'Data Visualization', enabled: true },
          { name: 'System Configuration', enabled: true },
          { name: 'Eagle AI Decision', enabled: false },
          { name: '3D Surface / Gamma Monitor', enabled: false },
          { name: 'Quant Trading Module', enabled: false },
          { name: 'Telegram Bot Alerts', enabled: false },
        ],
      },
      professional: {
        name: 'Professional',
        features: [
          { name: 'Dashboard Overview', enabled: true },
          { name: 'Data Monitoring Center', enabled: true },
          { name: 'Signal System (Full)', enabled: true },
          { name: 'Net Position (3D / Gamma / Breakeven)', enabled: true },
          { name: 'Eagle AI Decision', enabled: true },
          { name: 'Quant Trading Module', enabled: true },
          { name: 'Data Visualization', enabled: true },
          { name: 'Control Center · Risk Guard', enabled: true },
          { name: 'Telegram Bot Alerts', enabled: true },
          { name: 'System Configuration', enabled: true },
        ],
      },
      enterprise: {
        name: 'Enterprise',
        features: [
          { name: 'All Professional Features', enabled: true },
          { name: 'Multi-account / Team Management', enabled: true },
          { name: 'Private Deployment + Source Delivery', enabled: true },
          { name: 'Custom Feature Development', enabled: true },
          { name: 'SLA Service Coverage', enabled: true },
          { name: 'Dedicated 1-on-1 Support', enabled: true },
          { name: 'Unlimited Exchange Expansion', enabled: true },
          { name: 'Training and Consulting', enabled: true },
        ],
      },
    },
  },
  zh: {
    loadFailed: '加载失败',
    backToLogin: '返回登录',
    title: '用户中心',
    backHome: '返回首页',
    active: '已激活',
    inactive: '未激活',
    currentPlan: '当前套餐',
    none: '无',
    expiryDate: '到期时间',
    accountStatus: '账户状态',
    statusNormal: '正常',
    statusDisabled: '已禁用',
    renewUpgrade: '续费 / 升级',
    featureAccess: '功能权限',
    inactivePlan: '未激活',
    adminBadge: '管理员',
    noPlanMessage: '暂无有效套餐，请先购买以解锁功能。',
    viewPlans: '查看套餐',
    upgradeTitle: '升级到专业版',
    upgradeDescription: '解锁 Gamma 监控、IV 曲面分析等高级功能。',
    upgradeNow: '立即升级',
    apiConfig: 'API 配置',
    notConfigured: '未配置',
    configureApi: '配置 API',
    securityTitle: '安全提示',
    securityTip1: 'API 密钥将加密存储。',
    securityTip2: '这里只需要只读权限，不要授予提币或交易权限。',
    securityTip3: '请定期轮换 API 密钥，降低泄露风险。',
    enterSystemTitle: '进入交易系统',
    enterSystemDescription: '配置完成后，点击下方按钮进入主系统，使用账户已获授权的工作流。',
    redirecting: '正在跳转...',
    enterSystem: '进入主系统',
    needLicense: '请先购买或续费套餐以激活访问权限。',
    modalTitle: '配置 {exchange} API',
    apiKeyPlaceholder: '输入 API Key',
    apiSecretPlaceholder: '输入 API Secret',
    passphrasePlaceholder: '输入 Passphrase',
    showSecrets: '显示密钥',
    hideSecrets: '隐藏密钥',
    testConnection: '测试连接',
    save: '保存',
    cancel: '取消',
    apiHelp: '如何获取 API 密钥？',
    apiHelpLink: '前往 {exchange} 创建 API 密钥 ->',
    fillApiInfo: '请填写完整的 API 信息',
    okxPassphraseRequired: 'OKX 需要填写 Passphrase',
    apiSaved: 'API 配置已保存',
    saveFailed: '保存失败',
    testFailed: '测试失败',
    ssoFailed: '生成授权码失败',
    redirectFailed: '跳转失败',
    loading: '加载中...',
    planFeatures: {
      basic: {
        name: '基础版',
        features: [
          { name: 'Dashboard 全局总览', enabled: true },
          { name: '数据监控中心', enabled: true },
          { name: '信号系统（信号监控）', enabled: true },
          { name: '净头寸分析（基础）', enabled: true },
          { name: '数据可视化', enabled: true },
          { name: '系统配置管理', enabled: true },
          { name: 'Eagle 智能决策', enabled: false },
          { name: '3D 曲面 / Gamma 监控', enabled: false },
          { name: '量化交易模块', enabled: false },
          { name: 'Telegram Bot 推送', enabled: false },
        ],
      },
      professional: {
        name: '高级版',
        features: [
          { name: 'Dashboard 全局总览', enabled: true },
          { name: '数据监控中心', enabled: true },
          { name: '信号系统（完整）', enabled: true },
          { name: '净头寸（3D 曲面 / Gamma / 盈亏平衡）', enabled: true },
          { name: 'Eagle 智能决策', enabled: true },
          { name: '量化交易模块', enabled: true },
          { name: '数据可视化', enabled: true },
          { name: '控制中心 · 风险守卫', enabled: true },
          { name: 'Telegram Bot 推送', enabled: true },
          { name: '系统配置管理', enabled: true },
        ],
      },
      enterprise: {
        name: '定制版',
        features: [
          { name: '全部高级版功能', enabled: true },
          { name: '多账户 / 团队管理', enabled: true },
          { name: '私有化部署 + 源代码交付', enabled: true },
          { name: '定制功能开发', enabled: true },
          { name: 'SLA 服务保障', enabled: true },
          { name: '专属 1 对 1 客服', enabled: true },
          { name: '无限交易所扩展', enabled: true },
          { name: '培训和咨询服务', enabled: true },
        ],
      },
    },
  },
  ko: {
    loadFailed: '로드 실패',
    backToLogin: '로그인으로 돌아가기',
    title: '계정 센터',
    backHome: '홈으로 돌아가기',
    active: '활성화됨',
    inactive: '비활성',
    currentPlan: '현재 플랜',
    none: '없음',
    expiryDate: '만료일',
    accountStatus: '계정 상태',
    statusNormal: '정상',
    statusDisabled: '비활성화됨',
    renewUpgrade: '갱신 / 업그레이드',
    featureAccess: '기능 권한',
    inactivePlan: '미활성',
    adminBadge: '관리자',
    noPlanMessage: '활성 플랜이 없습니다. 상품 접근 권한을 열려면 먼저 구매하세요.',
    viewPlans: '플랜 보기',
    upgradeTitle: '프로 플랜으로 업그레이드',
    upgradeDescription: 'Gamma 모니터, IV 표면 분석, 고급 의사결정 기능을 해제합니다.',
    upgradeNow: '지금 업그레이드',
    apiConfig: 'API 설정',
    notConfigured: '미설정',
    configureApi: 'API 설정',
    securityTitle: '보안 안내',
    securityTip1: 'API 키는 암호화되어 저장됩니다.',
    securityTip2: '읽기 전용 권한만 사용하고, 출금 또는 거래 권한은 부여하지 마세요.',
    securityTip3: '키 유출 위험을 줄이기 위해 API 키를 주기적으로 교체하세요.',
    enterSystemTitle: '거래 시스템 입장',
    enterSystemDescription: '설정이 끝나면 아래 버튼으로 메인 시스템에 들어가 거래를 시작하세요.',
    redirecting: '이동 중...',
    enterSystem: '시스템 입장',
    needLicense: '시스템 접근 권한을 활성화하려면 먼저 구매하거나 갱신하세요.',
    modalTitle: '{exchange} API 설정',
    apiKeyPlaceholder: 'API Key 입력',
    apiSecretPlaceholder: 'API Secret 입력',
    passphrasePlaceholder: 'Passphrase 입력',
    showSecrets: '키 표시',
    hideSecrets: '키 숨기기',
    testConnection: '연결 테스트',
    save: '저장',
    cancel: '취소',
    apiHelp: 'API 키는 어떻게 발급하나요?',
    apiHelpLink: '{exchange} 에서 API 키 만들기 ->',
    fillApiInfo: '필수 API 정보를 모두 입력하세요',
    okxPassphraseRequired: 'OKX 는 Passphrase 가 필요합니다',
    apiSaved: 'API 설정이 저장되었습니다',
    saveFailed: '저장 실패',
    testFailed: '테스트 실패',
    ssoFailed: 'SSO 코드 생성 실패',
    redirectFailed: '이동 실패',
    loading: '로딩 중...',
    planFeatures: {
      basic: {
        name: '기본 플랜',
        features: [
          { name: '대시보드 개요', enabled: true },
          { name: '데이터 모니터링 센터', enabled: true },
          { name: '시그널 시스템 (모니터링)', enabled: true },
          { name: '순포지션 분석 (기본)', enabled: true },
          { name: '데이터 시각화', enabled: true },
          { name: '시스템 설정 관리', enabled: true },
          { name: 'Eagle AI 의사결정', enabled: false },
          { name: '3D 곡면 / 감마 모니터', enabled: false },
          { name: '퀀트 트레이딩 모듈', enabled: false },
          { name: 'Telegram Bot 알림', enabled: false },
        ],
      },
      professional: {
        name: '프로 플랜',
        features: [
          { name: '대시보드 개요', enabled: true },
          { name: '데이터 모니터링 센터', enabled: true },
          { name: '시그널 시스템 (전체)', enabled: true },
          { name: '순포지션 (3D / 감마 / 손익분기)', enabled: true },
          { name: 'Eagle AI 의사결정', enabled: true },
          { name: '퀀트 트레이딩 모듈', enabled: true },
          { name: '데이터 시각화', enabled: true },
          { name: '제어 센터 · 리스크 가드', enabled: true },
          { name: 'Telegram Bot 알림', enabled: true },
          { name: '시스템 설정 관리', enabled: true },
        ],
      },
      enterprise: {
        name: '엔터프라이즈 플랜',
        features: [
          { name: '프로 플랜 전체 기능', enabled: true },
          { name: '멀티 계정 / 팀 관리', enabled: true },
          { name: '프라이빗 배포 + 소스 전달', enabled: true },
          { name: '맞춤 기능 개발', enabled: true },
          { name: 'SLA 서비스 보장', enabled: true },
          { name: '전담 1:1 지원', enabled: true },
          { name: '무제한 거래소 확장', enabled: true },
          { name: '교육 및 컨설팅', enabled: true },
        ],
      },
    },
  },
  ja: {
    loadFailed: '読み込みに失敗しました',
    backToLogin: 'ログインへ戻る',
    title: 'アカウントセンター',
    backHome: 'ホームへ戻る',
    active: '有効',
    inactive: '未有効',
    currentPlan: '現在のプラン',
    none: 'なし',
    expiryDate: '有効期限',
    accountStatus: 'アカウント状態',
    statusNormal: '正常',
    statusDisabled: '無効化済み',
    renewUpgrade: '更新 / アップグレード',
    featureAccess: '機能権限',
    inactivePlan: '未有効',
    adminBadge: '管理者',
    noPlanMessage: '有効なプランがありません。機能を解放するには先に購入してください。',
    viewPlans: 'プランを見る',
    upgradeTitle: 'プロプランへアップグレード',
    upgradeDescription: 'Gamma 監視、IV サーフェス分析、高度な意思決定機能を解放します。',
    upgradeNow: '今すぐアップグレード',
    apiConfig: 'API 設定',
    notConfigured: '未設定',
    configureApi: 'API 設定',
    securityTitle: 'セキュリティ注意',
    securityTip1: 'API キーは暗号化して保存されます。',
    securityTip2: '読み取り専用権限のみを使い、出金や売買権限は付与しないでください。',
    securityTip3: '漏えいリスク低減のため API キーは定期的に更新してください。',
    enterSystemTitle: '取引システムへ進む',
    enterSystemDescription: '設定完了後、下のボタンから本番システムへ入り取引を開始します。',
    redirecting: '移動中...',
    enterSystem: 'システムへ進む',
    needLicense: 'アクセス権を有効にするには先に購入または更新してください。',
    modalTitle: '{exchange} API を設定',
    apiKeyPlaceholder: 'API Key を入力',
    apiSecretPlaceholder: 'API Secret を入力',
    passphrasePlaceholder: 'Passphrase を入力',
    showSecrets: 'キーを表示',
    hideSecrets: 'キーを非表示',
    testConnection: '接続テスト',
    save: '保存',
    cancel: 'キャンセル',
    apiHelp: 'API キーの取得方法',
    apiHelpLink: '{exchange} で API キーを作成 ->',
    fillApiInfo: '必須の API 情報をすべて入力してください',
    okxPassphraseRequired: 'OKX では Passphrase が必要です',
    apiSaved: 'API 設定を保存しました',
    saveFailed: '保存に失敗しました',
    testFailed: 'テストに失敗しました',
    ssoFailed: 'SSO コード生成に失敗しました',
    redirectFailed: '移動に失敗しました',
    loading: '読み込み中...',
    planFeatures: {
      basic: {
        name: 'ベーシック',
        features: [
          { name: 'ダッシュボード概要', enabled: true },
          { name: 'データ監視センター', enabled: true },
          { name: 'シグナルシステム (監視)', enabled: true },
          { name: 'ネットポジション分析 (基本)', enabled: true },
          { name: 'データ可視化', enabled: true },
          { name: 'システム設定管理', enabled: true },
          { name: 'Eagle AI 判断', enabled: false },
          { name: '3D サーフェス / ガンマ監視', enabled: false },
          { name: 'クオンツ取引モジュール', enabled: false },
          { name: 'Telegram Bot 通知', enabled: false },
        ],
      },
      professional: {
        name: 'プロ',
        features: [
          { name: 'ダッシュボード概要', enabled: true },
          { name: 'データ監視センター', enabled: true },
          { name: 'シグナルシステム (完全版)', enabled: true },
          { name: 'ネットポジション (3D / ガンマ / 損益分岐)', enabled: true },
          { name: 'Eagle AI 判断', enabled: true },
          { name: 'クオンツ取引モジュール', enabled: true },
          { name: 'データ可視化', enabled: true },
          { name: 'コントロールセンター · リスクガード', enabled: true },
          { name: 'Telegram Bot 通知', enabled: true },
          { name: 'システム設定管理', enabled: true },
        ],
      },
      enterprise: {
        name: 'エンタープライズ',
        features: [
          { name: 'プロ版の全機能', enabled: true },
          { name: 'マルチアカウント / チーム管理', enabled: true },
          { name: 'プライベート導入 + ソース納品', enabled: true },
          { name: 'カスタム機能開発', enabled: true },
          { name: 'SLA サービス保証', enabled: true },
          { name: '専任 1 対 1 サポート', enabled: true },
          { name: '取引所の無制限拡張', enabled: true },
          { name: 'トレーニングとコンサルティング', enabled: true },
        ],
      },
    },
  },
  es: {
    loadFailed: 'Error al cargar',
    backToLogin: 'Volver al inicio de sesión',
    title: 'Centro de cuenta',
    backHome: 'Volver al inicio',
    active: 'Activo',
    inactive: 'Inactivo',
    currentPlan: 'Plan actual',
    none: 'Ninguno',
    expiryDate: 'Fecha de vencimiento',
    accountStatus: 'Estado de la cuenta',
    statusNormal: 'Normal',
    statusDisabled: 'Deshabilitada',
    renewUpgrade: 'Renovar / Mejorar',
    featureAccess: 'Acceso a funciones',
    inactivePlan: 'Sin activar',
    adminBadge: 'Administrador',
    noPlanMessage: 'Aún no hay un plan activo. Compre una suscripción para desbloquear el acceso.',
    viewPlans: 'Ver planes',
    upgradeTitle: 'Subir al plan Professional',
    upgradeDescription: 'Desbloquee monitor Gamma, análisis de superficie IV y herramientas avanzadas.',
    upgradeNow: 'Actualizar ahora',
    apiConfig: 'Configuración API',
    notConfigured: 'Sin configurar',
    configureApi: 'Configurar API',
    securityTitle: 'Notas de seguridad',
    securityTip1: 'Las claves API se almacenan cifradas.',
    securityTip2: 'Use solo permisos de lectura. No otorgue permisos de retiro ni de trading aquí.',
    securityTip3: 'Rote las claves API periódicamente para reducir el riesgo de exposición.',
    enterSystemTitle: 'Entrar al sistema de trading',
    enterSystemDescription: 'Cuando termine la configuración, entre al sistema principal para comenzar a operar.',
    redirecting: 'Redirigiendo...',
    enterSystem: 'Entrar al sistema',
    needLicense: 'Compre o renueve un plan primero para activar el acceso.',
    modalTitle: 'Configurar API de {exchange}',
    apiKeyPlaceholder: 'Introduzca la API Key',
    apiSecretPlaceholder: 'Introduzca la API Secret',
    passphrasePlaceholder: 'Introduzca la Passphrase',
    showSecrets: 'Mostrar claves',
    hideSecrets: 'Ocultar claves',
    testConnection: 'Probar conexión',
    save: 'Guardar',
    cancel: 'Cancelar',
    apiHelp: '¿Cómo obtengo las claves API?',
    apiHelpLink: 'Crear una API key en {exchange} ->',
    fillApiInfo: 'Complete todos los campos obligatorios de API',
    okxPassphraseRequired: 'OKX requiere passphrase',
    apiSaved: 'Configuración API guardada',
    saveFailed: 'Error al guardar',
    testFailed: 'La prueba falló',
    ssoFailed: 'No se pudo generar el código SSO',
    redirectFailed: 'Error al redirigir',
    loading: 'Cargando...',
    planFeatures: {
      basic: {
        name: 'Basic',
        features: [
          { name: 'Resumen del dashboard', enabled: true },
          { name: 'Centro de monitoreo de datos', enabled: true },
          { name: 'Sistema de señales (monitoreo)', enabled: true },
          { name: 'Análisis de posición neta (básico)', enabled: true },
          { name: 'Visualización de datos', enabled: true },
          { name: 'Configuración del sistema', enabled: true },
          { name: 'Decisión Eagle AI', enabled: false },
          { name: 'Superficie 3D / monitor Gamma', enabled: false },
          { name: 'Módulo de trading cuantitativo', enabled: false },
          { name: 'Alertas de Telegram Bot', enabled: false },
        ],
      },
      professional: {
        name: 'Professional',
        features: [
          { name: 'Resumen del dashboard', enabled: true },
          { name: 'Centro de monitoreo de datos', enabled: true },
          { name: 'Sistema de señales (completo)', enabled: true },
          { name: 'Posición neta (3D / Gamma / breakeven)', enabled: true },
          { name: 'Decisión Eagle AI', enabled: true },
          { name: 'Módulo de trading cuantitativo', enabled: true },
          { name: 'Visualización de datos', enabled: true },
          { name: 'Centro de control · guardia de riesgo', enabled: true },
          { name: 'Alertas de Telegram Bot', enabled: true },
          { name: 'Configuración del sistema', enabled: true },
        ],
      },
      enterprise: {
        name: 'Enterprise',
        features: [
          { name: 'Todas las funciones Professional', enabled: true },
          { name: 'Gestión multiusuario / equipos', enabled: true },
          { name: 'Despliegue privado + entrega de código', enabled: true },
          { name: 'Desarrollo de funciones a medida', enabled: true },
          { name: 'Cobertura SLA', enabled: true },
          { name: 'Soporte dedicado 1 a 1', enabled: true },
          { name: 'Expansión ilimitada de exchanges', enabled: true },
          { name: 'Formación y consultoría', enabled: true },
        ],
      },
    },
  },
  fr: {
    loadFailed: 'Échec du chargement',
    backToLogin: 'Retour à la connexion',
    title: 'Espace compte',
    backHome: 'Retour à l’accueil',
    active: 'Actif',
    inactive: 'Inactif',
    currentPlan: 'Offre actuelle',
    none: 'Aucune',
    expiryDate: 'Date d’expiration',
    accountStatus: 'État du compte',
    statusNormal: 'Normal',
    statusDisabled: 'Désactivé',
    renewUpgrade: 'Renouveler / Passer à une offre supérieure',
    featureAccess: 'Accès aux fonctionnalités',
    inactivePlan: 'Inactif',
    adminBadge: 'Admin',
    noPlanMessage: 'Aucune offre active pour le moment. Achetez un abonnement pour débloquer l’accès.',
    viewPlans: 'Voir les offres',
    upgradeTitle: 'Passer à l’offre Pro',
    upgradeDescription: 'Débloquez le moniteur Gamma, l’analyse de surface IV et des outils avancés.',
    upgradeNow: 'Mettre à niveau',
    apiConfig: 'Configuration API',
    notConfigured: 'Non configuré',
    configureApi: 'Configurer l’API',
    securityTitle: 'Consignes de sécurité',
    securityTip1: 'Les clés API sont stockées chiffrées.',
    securityTip2: 'Utilisez uniquement des droits en lecture seule. N’accordez ni retrait ni trading ici.',
    securityTip3: 'Faites tourner vos clés API régulièrement pour réduire le risque d’exposition.',
    enterSystemTitle: 'Entrer dans le système de trading',
    enterSystemDescription: 'Une fois la configuration terminée, lancez le système principal pour commencer à trader.',
    redirecting: 'Redirection...',
    enterSystem: 'Entrer dans le système',
    needLicense: 'Achetez ou renouvelez une offre pour activer l’accès au système.',
    modalTitle: 'Configurer l’API {exchange}',
    apiKeyPlaceholder: 'Saisissez l’API Key',
    apiSecretPlaceholder: 'Saisissez l’API Secret',
    passphrasePlaceholder: 'Saisissez la Passphrase',
    showSecrets: 'Afficher les clés',
    hideSecrets: 'Masquer les clés',
    testConnection: 'Tester la connexion',
    save: 'Enregistrer',
    cancel: 'Annuler',
    apiHelp: 'Comment obtenir des clés API ?',
    apiHelpLink: 'Créer une API key sur {exchange} ->',
    fillApiInfo: 'Veuillez remplir tous les champs API requis',
    okxPassphraseRequired: 'OKX exige une passphrase',
    apiSaved: 'Configuration API enregistrée',
    saveFailed: 'Échec de l’enregistrement',
    testFailed: 'Le test a échoué',
    ssoFailed: 'Impossible de générer le code SSO',
    redirectFailed: 'Échec de la redirection',
    loading: 'Chargement...',
    planFeatures: {
      basic: {
        name: 'Essentielle',
        features: [
          { name: 'Vue d’ensemble du dashboard', enabled: true },
          { name: 'Centre de supervision des données', enabled: true },
          { name: 'Système de signaux (monitoring)', enabled: true },
          { name: 'Analyse de position nette (base)', enabled: true },
          { name: 'Visualisation des données', enabled: true },
          { name: 'Configuration système', enabled: true },
          { name: 'Décision Eagle AI', enabled: false },
          { name: 'Surface 3D / moniteur Gamma', enabled: false },
          { name: 'Module de trading quantitatif', enabled: false },
          { name: 'Alertes Telegram Bot', enabled: false },
        ],
      },
      professional: {
        name: 'Pro',
        features: [
          { name: 'Vue d’ensemble du dashboard', enabled: true },
          { name: 'Centre de supervision des données', enabled: true },
          { name: 'Système de signaux (complet)', enabled: true },
          { name: 'Position nette (3D / Gamma / breakeven)', enabled: true },
          { name: 'Décision Eagle AI', enabled: true },
          { name: 'Module de trading quantitatif', enabled: true },
          { name: 'Visualisation des données', enabled: true },
          { name: 'Centre de contrôle · garde risque', enabled: true },
          { name: 'Alertes Telegram Bot', enabled: true },
          { name: 'Configuration système', enabled: true },
        ],
      },
      enterprise: {
        name: 'Enterprise',
        features: [
          { name: 'Toutes les fonctions Pro', enabled: true },
          { name: 'Multi-comptes / gestion d’équipe', enabled: true },
          { name: 'Déploiement privé + livraison du code', enabled: true },
          { name: 'Développement sur mesure', enabled: true },
          { name: 'Garantie de service SLA', enabled: true },
          { name: 'Support dédié 1 à 1', enabled: true },
          { name: 'Extension illimitée des exchanges', enabled: true },
          { name: 'Formation et conseil', enabled: true },
        ],
      },
    },
  },
  ru: {
    loadFailed: 'Не удалось загрузить данные',
    backToLogin: 'Вернуться ко входу',
    title: 'Центр аккаунта',
    backHome: 'Вернуться на главную',
    active: 'Активен',
    inactive: 'Не активен',
    currentPlan: 'Текущий план',
    none: 'Нет',
    expiryDate: 'Дата окончания',
    accountStatus: 'Состояние аккаунта',
    statusNormal: 'Нормально',
    statusDisabled: 'Отключен',
    renewUpgrade: 'Продлить / Обновить',
    featureAccess: 'Доступ к функциям',
    inactivePlan: 'Не активирован',
    adminBadge: 'Админ',
    noPlanMessage: 'Активного плана пока нет. Купите подписку, чтобы открыть доступ.',
    viewPlans: 'Посмотреть планы',
    upgradeTitle: 'Перейти на Professional',
    upgradeDescription: 'Откройте монитор Gamma, анализ IV surface и расширенные инструменты.',
    upgradeNow: 'Обновить сейчас',
    apiConfig: 'Настройки API',
    notConfigured: 'Не настроено',
    configureApi: 'Настроить API',
    securityTitle: 'Замечания по безопасности',
    securityTip1: 'API-ключи хранятся в зашифрованном виде.',
    securityTip2: 'Используйте только права на чтение. Не выдавайте права на вывод и торговлю здесь.',
    securityTip3: 'Регулярно ротируйте API-ключи, чтобы снизить риск утечки.',
    enterSystemTitle: 'Войти в торговую систему',
    enterSystemDescription: 'После завершения настройки запустите основную систему и начните торговлю.',
    redirecting: 'Переход...',
    enterSystem: 'Войти в систему',
    needLicense: 'Сначала купите или продлите план, чтобы активировать доступ.',
    modalTitle: 'Настроить API {exchange}',
    apiKeyPlaceholder: 'Введите API Key',
    apiSecretPlaceholder: 'Введите API Secret',
    passphrasePlaceholder: 'Введите Passphrase',
    showSecrets: 'Показать ключи',
    hideSecrets: 'Скрыть ключи',
    testConnection: 'Проверить подключение',
    save: 'Сохранить',
    cancel: 'Отмена',
    apiHelp: 'Как получить API-ключи?',
    apiHelpLink: 'Создать API key в {exchange} ->',
    fillApiInfo: 'Заполните все обязательные поля API',
    okxPassphraseRequired: 'Для OKX требуется passphrase',
    apiSaved: 'Настройки API сохранены',
    saveFailed: 'Не удалось сохранить',
    testFailed: 'Проверка не пройдена',
    ssoFailed: 'Не удалось создать SSO-код',
    redirectFailed: 'Не удалось перейти',
    loading: 'Загрузка...',
    planFeatures: {
      basic: {
        name: 'Базовый',
        features: [
          { name: 'Обзор dashboard', enabled: true },
          { name: 'Центр мониторинга данных', enabled: true },
          { name: 'Система сигналов (мониторинг)', enabled: true },
          { name: 'Анализ нетто-позиции (база)', enabled: true },
          { name: 'Визуализация данных', enabled: true },
          { name: 'Системная конфигурация', enabled: true },
          { name: 'Решения Eagle AI', enabled: false },
          { name: '3D surface / монитор Gamma', enabled: false },
          { name: 'Модуль квант-трейдинга', enabled: false },
          { name: 'Уведомления Telegram Bot', enabled: false },
        ],
      },
      professional: {
        name: 'Professional',
        features: [
          { name: 'Обзор dashboard', enabled: true },
          { name: 'Центр мониторинга данных', enabled: true },
          { name: 'Система сигналов (полная)', enabled: true },
          { name: 'Нетто-позиция (3D / Gamma / breakeven)', enabled: true },
          { name: 'Решения Eagle AI', enabled: true },
          { name: 'Модуль квант-трейдинга', enabled: true },
          { name: 'Визуализация данных', enabled: true },
          { name: 'Центр управления · защита риска', enabled: true },
          { name: 'Уведомления Telegram Bot', enabled: true },
          { name: 'Системная конфигурация', enabled: true },
        ],
      },
      enterprise: {
        name: 'Enterprise',
        features: [
          { name: 'Все функции Professional', enabled: true },
          { name: 'Мультиаккаунт / управление командой', enabled: true },
          { name: 'Приватный деплой + передача исходников', enabled: true },
          { name: 'Разработка под заказ', enabled: true },
          { name: 'Поддержка по SLA', enabled: true },
          { name: 'Выделенная поддержка 1 на 1', enabled: true },
          { name: 'Неограниченное расширение бирж', enabled: true },
          { name: 'Обучение и консалтинг', enabled: true },
        ],
      },
    },
  },
  pt: {
    loadFailed: 'Falha ao carregar',
    backToLogin: 'Voltar para o login',
    title: 'Central da conta',
    backHome: 'Voltar ao início',
    active: 'Ativo',
    inactive: 'Inativo',
    currentPlan: 'Plano atual',
    none: 'Nenhum',
    expiryDate: 'Data de expiração',
    accountStatus: 'Status da conta',
    statusNormal: 'Normal',
    statusDisabled: 'Desativada',
    renewUpgrade: 'Renovar / Fazer upgrade',
    featureAccess: 'Acesso a recursos',
    inactivePlan: 'Inativo',
    adminBadge: 'Administrador',
    noPlanMessage: 'Ainda não há plano ativo. Compre uma assinatura para liberar o acesso.',
    viewPlans: 'Ver planos',
    upgradeTitle: 'Fazer upgrade para Professional',
    upgradeDescription: 'Desbloqueie monitor Gamma, análise de superfície IV e ferramentas avançadas.',
    upgradeNow: 'Fazer upgrade',
    apiConfig: 'Configuração de API',
    notConfigured: 'Não configurado',
    configureApi: 'Configurar API',
    securityTitle: 'Notas de segurança',
    securityTip1: 'As chaves API são armazenadas criptografadas.',
    securityTip2: 'Use apenas permissão de leitura. Não conceda saque nem trading aqui.',
    securityTip3: 'Gire as chaves API periodicamente para reduzir risco de exposição.',
    enterSystemTitle: 'Entrar no sistema de trading',
    enterSystemDescription: 'Depois da configuração, entre no sistema principal para começar a operar.',
    redirecting: 'Redirecionando...',
    enterSystem: 'Entrar no sistema',
    needLicense: 'Compre ou renove um plano antes para ativar o acesso.',
    modalTitle: 'Configurar API da {exchange}',
    apiKeyPlaceholder: 'Digite a API Key',
    apiSecretPlaceholder: 'Digite a API Secret',
    passphrasePlaceholder: 'Digite a Passphrase',
    showSecrets: 'Mostrar chaves',
    hideSecrets: 'Ocultar chaves',
    testConnection: 'Testar conexão',
    save: 'Salvar',
    cancel: 'Cancelar',
    apiHelp: 'Como obter chaves API?',
    apiHelpLink: 'Criar uma API key na {exchange} ->',
    fillApiInfo: 'Preencha todos os campos obrigatórios de API',
    okxPassphraseRequired: 'A OKX exige passphrase',
    apiSaved: 'Configuração de API salva',
    saveFailed: 'Falha ao salvar',
    testFailed: 'O teste falhou',
    ssoFailed: 'Falha ao gerar o código SSO',
    redirectFailed: 'Falha ao redirecionar',
    loading: 'Carregando...',
    planFeatures: {
      basic: {
        name: 'Basic',
        features: [
          { name: 'Visão geral do dashboard', enabled: true },
          { name: 'Centro de monitoramento de dados', enabled: true },
          { name: 'Sistema de sinais (monitoramento)', enabled: true },
          { name: 'Análise de posição líquida (básica)', enabled: true },
          { name: 'Visualização de dados', enabled: true },
          { name: 'Configuração do sistema', enabled: true },
          { name: 'Decisão Eagle AI', enabled: false },
          { name: 'Superfície 3D / monitor Gamma', enabled: false },
          { name: 'Módulo de trading quantitativo', enabled: false },
          { name: 'Alertas do Telegram Bot', enabled: false },
        ],
      },
      professional: {
        name: 'Professional',
        features: [
          { name: 'Visão geral do dashboard', enabled: true },
          { name: 'Centro de monitoramento de dados', enabled: true },
          { name: 'Sistema de sinais (completo)', enabled: true },
          { name: 'Posição líquida (3D / Gamma / breakeven)', enabled: true },
          { name: 'Decisão Eagle AI', enabled: true },
          { name: 'Módulo de trading quantitativo', enabled: true },
          { name: 'Visualização de dados', enabled: true },
          { name: 'Centro de controle · guarda de risco', enabled: true },
          { name: 'Alertas do Telegram Bot', enabled: true },
          { name: 'Configuração do sistema', enabled: true },
        ],
      },
      enterprise: {
        name: 'Enterprise',
        features: [
          { name: 'Todos os recursos Professional', enabled: true },
          { name: 'Multi-conta / gestão de equipe', enabled: true },
          { name: 'Implantação privada + entrega do código', enabled: true },
          { name: 'Desenvolvimento sob medida', enabled: true },
          { name: 'Cobertura SLA', enabled: true },
          { name: 'Suporte dedicado 1 a 1', enabled: true },
          { name: 'Expansão ilimitada de exchanges', enabled: true },
          { name: 'Treinamento e consultoria', enabled: true },
        ],
      },
    },
  },
}

function formatText(template: string, params?: Record<string, string>) {
  if (!params) return template
  return Object.entries(params).reduce(
    (result, [key, value]) => result.replace(`{${key}}`, value),
    template
  )
}

function isAuthError(message: string) {
  const normalized = message.toLowerCase()
  return (
    normalized.includes('auth') ||
    normalized.includes('unauthorized') ||
    normalized.includes('login') ||
    message.includes('认证') ||
    message.includes('未登录')
  )
}

export default function DashboardPage() {
  const router = useRouter()
  const { locale, localeTag } = useI18n()
  const pageLocale = (locale in DASHBOARD_TRANSLATIONS ? locale : 'en') as SupportedPageLocale
  const copy = DASHBOARD_TRANSLATIONS[pageLocale]

  const [loading, setLoading] = useState(true)
  const [dashboardInfo, setDashboardInfo] = useState<DashboardInfo | null>(null)
  const [error, setError] = useState('')
  const [showAPIModal, setShowAPIModal] = useState(false)
  const [currentExchange, setCurrentExchange] = useState<'okx' | 'deribit' | 'binance'>('okx')
  const [apiConfig, setApiConfig] = useState<APIConfig>({
    exchange: 'okx',
    api_key: '',
    api_secret: '',
    api_passphrase: '',
  })
  const [showSecrets, setShowSecrets] = useState(false)
  const [savingAPI, setSavingAPI] = useState(false)
  const [testingAPI, setTestingAPI] = useState(false)
  const [apiTestResult, setApiTestResult] = useState<{ success: boolean; message: string } | null>(null)
  const [enteringSystem, setEnteringSystem] = useState(false)

  useEffect(() => {
    loadDashboardInfo()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageLocale])

  const loadDashboardInfo = async () => {
    try {
      const result = await apiRequest<DashboardInfo>('/user/dashboard')
      if (result.error) {
        if (isAuthError(result.error)) {
          router.push('/login')
          return
        }
        throw new Error(result.error)
      }
      if (!result.data) {
        throw new Error(copy.loadFailed)
      }
      setDashboardInfo(result.data)
    } catch (err) {
      setError(err instanceof Error ? err.message : copy.loadFailed)
    } finally {
      setLoading(false)
    }
  }

  const openAPIModal = (exchange: 'okx' | 'deribit' | 'binance') => {
    setCurrentExchange(exchange)
    setApiConfig({
      exchange,
      api_key: '',
      api_secret: '',
      api_passphrase: exchange === 'okx' ? '' : undefined,
    })
    setApiTestResult(null)
    setShowAPIModal(true)
  }

  const testAPIConnection = async () => {
    setTestingAPI(true)
    setApiTestResult(null)

    try {
      const result = await apiRequest<{ success: boolean; message: string }>('/user/test-connection', {
        method: 'POST',
        body: JSON.stringify({
          exchange: apiConfig.exchange,
          api_key: apiConfig.api_key,
          api_secret: apiConfig.api_secret,
          api_passphrase: apiConfig.api_passphrase,
        }),
      })
      if (result.error || !result.data) {
        throw new Error(result.error || copy.testFailed)
      }
      setApiTestResult({
        success: result.data.success,
        message: result.data.message,
      })
    } catch (err) {
      setApiTestResult({
        success: false,
        message: err instanceof Error ? err.message : copy.testFailed,
      })
    } finally {
      setTestingAPI(false)
    }
  }

  const saveAPIConfig = async () => {
    if (!apiConfig.api_key || !apiConfig.api_secret) {
      setApiTestResult({ success: false, message: copy.fillApiInfo })
      return
    }

    if (apiConfig.exchange === 'okx' && !apiConfig.api_passphrase) {
      setApiTestResult({ success: false, message: copy.okxPassphraseRequired })
      return
    }

    setSavingAPI(true)

    try {
      const result = await apiRequest<{ success: boolean; message?: string; detail?: string }>('/user/api-settings', {
        method: 'POST',
        body: JSON.stringify({
          exchange: apiConfig.exchange,
          api_key: apiConfig.api_key,
          api_secret: apiConfig.api_secret,
          api_passphrase: apiConfig.api_passphrase,
        }),
      })

      if (result.data?.success) {
        setApiTestResult({ success: true, message: copy.apiSaved })
        setTimeout(() => {
          setShowAPIModal(false)
        }, 1500)
      } else {
        throw new Error(result.error || result.data?.message || result.data?.detail || copy.saveFailed)
      }
    } catch (err) {
      setApiTestResult({
        success: false,
        message: err instanceof Error ? err.message : copy.saveFailed,
      })
    } finally {
      setSavingAPI(false)
    }
  }

  const enterSystem = async () => {
    if (!dashboardInfo?.system_url) return

    setEnteringSystem(true)

    try {
      const result = await generateSSOCode(normalizeSystemUrl(dashboardInfo.system_url))
      if (result.error || !result.data) {
        throw new Error(result.error || copy.ssoFailed)
      }
      window.location.href = result.data.redirect_url
    } catch (err) {
      setError(err instanceof Error ? err.message : copy.redirectFailed)
      setEnteringSystem(false)
    }
  }

  const planKey = dashboardInfo?.current_plan as PlanKey | null
  const currentPlanCopy = planKey && planKey in copy.planFeatures ? copy.planFeatures[planKey] : null

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center gap-3 text-gray-600">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        <span>{copy.loading}</span>
      </div>
    )
  }

  if (error || !dashboardInfo) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <p className="text-gray-600">{error || copy.loadFailed}</p>
          <Link href="/login" className="mt-4 inline-block text-blue-600 hover:underline">
            {copy.backToLogin}
          </Link>
        </div>
      </div>
    )
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 py-12 px-4">
      <div className="max-w-5xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">{copy.title}</h1>
          <Link href="/" className="text-gray-600 hover:text-gray-900 transition-colors">
            {copy.backHome}
          </Link>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl shadow-lg p-8 mb-6"
        >
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                <User className="w-8 h-8 text-white" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-900">{dashboardInfo.name}</h2>
                <p className="text-gray-600">{dashboardInfo.email}</p>
              </div>
            </div>

            {dashboardInfo.has_active_license ? (
              <div className="flex items-center gap-2 text-green-600 bg-green-50 px-4 py-2 rounded-full">
                <CheckCircle className="w-5 h-5" />
                <span className="font-medium">{copy.active}</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-red-600 bg-red-50 px-4 py-2 rounded-full">
                <XCircle className="w-5 h-5" />
                <span className="font-medium">{copy.inactive}</span>
              </div>
            )}
          </div>

          <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-sm text-gray-600 mb-1">{copy.currentPlan}</p>
              <p className="text-lg font-bold text-gray-900">{currentPlanCopy?.name || dashboardInfo.current_plan || copy.none}</p>
            </div>
            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-sm text-gray-600 mb-1">{copy.expiryDate}</p>
              <p className="text-lg font-bold text-gray-900">
                {dashboardInfo.plan_expires_at ? new Date(dashboardInfo.plan_expires_at).toLocaleDateString(localeTag) : '-'}
              </p>
            </div>
            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-sm text-gray-600 mb-1">{copy.accountStatus}</p>
              <p className="text-lg font-bold text-gray-900">{dashboardInfo.is_active ? copy.statusNormal : copy.statusDisabled}</p>
            </div>
          </div>

          <div className="mt-6 flex gap-3">
            <Link
              href="/pricing"
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              {copy.renewUpgrade}
            </Link>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="bg-white rounded-2xl shadow-lg p-8 mb-6"
        >
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <Settings className="w-6 h-6 text-purple-600" />
              <h3 className="text-xl font-bold text-gray-900">
                {copy.featureAccess} - {currentPlanCopy?.name || copy.inactivePlan}
              </h3>
            </div>
            {isAllowedAdminSession(dashboardInfo) && (
              <span className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm font-medium">
                {copy.adminBadge}
              </span>
            )}
          </div>

          {currentPlanCopy ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {currentPlanCopy.features.map((feature, idx) => (
                <div
                  key={`${feature.name}-${idx}`}
                  className={`p-3 rounded-lg border ${
                    feature.enabled
                      ? 'bg-green-50 border-green-200 text-green-800'
                      : 'bg-gray-50 border-gray-200 text-gray-400'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {feature.enabled ? <CheckCircle className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                    <span className="text-sm font-medium">{feature.name}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <AlertCircle className="w-12 h-12 mx-auto mb-3 text-gray-400" />
              <p>{copy.noPlanMessage}</p>
              <Link
                href="/pricing"
                className="mt-4 inline-block px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
              >
                {copy.viewPlans}
              </Link>
            </div>
          )}

          {dashboardInfo.current_plan === 'basic' && (
            <div className="mt-4 p-4 bg-gradient-to-r from-purple-50 to-blue-50 rounded-lg border border-purple-100">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="font-medium text-purple-900">{copy.upgradeTitle}</p>
                  <p className="text-sm text-purple-700">{copy.upgradeDescription}</p>
                </div>
                <Link
                  href="/pricing"
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-sm"
                >
                  {copy.upgradeNow}
                </Link>
              </div>
            </div>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-2xl shadow-lg p-8 mb-6"
        >
          <div className="flex items-center gap-3 mb-6">
            <Key className="w-6 h-6 text-blue-600" />
            <h3 className="text-xl font-bold text-gray-900">{copy.apiConfig}</h3>
          </div>

          <div className="space-y-4">
            {(['okx', 'deribit', 'binance'] as const).map((exchange) => (
              <div key={exchange} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center border-2 border-gray-200">
                    <span className={`font-bold ${exchange === 'okx' ? 'text-sm' : 'text-xs'}`}>
                      {exchange === 'okx' ? 'OKX' : exchange === 'deribit' ? 'Deribit' : 'Binance'}
                    </span>
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">
                      {exchange === 'okx' ? 'OKX' : exchange === 'deribit' ? 'Deribit' : 'Binance'}
                    </p>
                    <p className="text-sm text-gray-500">{copy.notConfigured}</p>
                  </div>
                </div>
                <button
                  onClick={() => openAPIModal(exchange)}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  {copy.configureApi}
                </button>
              </div>
            ))}
          </div>

          <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <div className="flex gap-3">
              <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-yellow-800">
                <p className="font-medium mb-1">{copy.securityTitle}</p>
                <ul className="list-disc list-inside space-y-1 text-yellow-700">
                  <li>{copy.securityTip1}</li>
                  <li>{copy.securityTip2}</li>
                  <li>{copy.securityTip3}</li>
                </ul>
              </div>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-gradient-to-br from-blue-600 to-purple-600 rounded-2xl shadow-lg p-8 text-white"
        >
          <h3 className="text-2xl font-bold mb-4">{copy.enterSystemTitle}</h3>
          <p className="text-blue-100 mb-6">{copy.enterSystemDescription}</p>
          <button
            onClick={enterSystem}
            disabled={!dashboardInfo.has_active_license || enteringSystem}
            className="flex items-center gap-2 px-8 py-3 bg-white text-blue-600 rounded-lg hover:bg-blue-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
          >
            {enteringSystem ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>{copy.redirecting}</span>
              </>
            ) : (
              <>
                <span>{copy.enterSystem}</span>
                <ExternalLink className="w-5 h-5" />
              </>
            )}
          </button>
          {!dashboardInfo.has_active_license && <p className="mt-4 text-sm text-blue-200">{copy.needLicense}</p>}
        </motion.div>
      </div>

      {showAPIModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6"
          >
            <h3 className="text-xl font-bold text-gray-900 mb-4">
              {formatText(copy.modalTitle, { exchange: currentExchange.toUpperCase() })}
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">API Key</label>
                <input
                  type={showSecrets ? 'text' : 'password'}
                  value={apiConfig.api_key}
                  onChange={(e) => setApiConfig({ ...apiConfig, api_key: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder={copy.apiKeyPlaceholder}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">API Secret</label>
                <input
                  type={showSecrets ? 'text' : 'password'}
                  value={apiConfig.api_secret}
                  onChange={(e) => setApiConfig({ ...apiConfig, api_secret: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder={copy.apiSecretPlaceholder}
                />
              </div>

              {apiConfig.exchange === 'okx' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Passphrase</label>
                  <input
                    type={showSecrets ? 'text' : 'password'}
                    value={apiConfig.api_passphrase || ''}
                    onChange={(e) => setApiConfig({ ...apiConfig, api_passphrase: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder={copy.passphrasePlaceholder}
                  />
                </div>
              )}

              <button
                onClick={() => setShowSecrets(!showSecrets)}
                className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900"
              >
                {showSecrets ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                <span>{showSecrets ? copy.hideSecrets : copy.showSecrets}</span>
              </button>
            </div>

            {apiTestResult && (
              <div
                className={`mt-4 p-3 rounded-lg ${
                  apiTestResult.success
                    ? 'bg-green-50 text-green-800 border border-green-200'
                    : 'bg-red-50 text-red-800 border border-red-200'
                }`}
              >
                <div className="flex items-center gap-2">
                  {apiTestResult.success ? <CheckCircle className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
                  <span className="text-sm">{apiTestResult.message}</span>
                </div>
              </div>
            )}

            <div className="mt-6 flex gap-3">
              <button
                onClick={testAPIConnection}
                disabled={testingAPI}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                {testingAPI ? <Loader2 className="w-4 h-4 animate-spin" /> : <TestTube2 className="w-4 h-4" />}
                <span>{copy.testConnection}</span>
              </button>
              <button
                onClick={saveAPIConfig}
                disabled={savingAPI}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                {savingAPI ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : copy.save}
              </button>
              <button
                onClick={() => setShowAPIModal(false)}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                {copy.cancel}
              </button>
            </div>

            <div className="mt-4 p-3 bg-gray-50 rounded-lg">
              <p className="text-xs text-gray-600">{copy.apiHelp}</p>
              <a
                href={
                  currentExchange === 'okx'
                    ? 'https://www.okx.com/account/my-api'
                    : currentExchange === 'deribit'
                      ? 'https://www.deribit.com/main#/account?tab=api'
                      : 'https://www.binance.com/en/my/settings/api-management'
                }
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-blue-600 hover:underline"
              >
                {formatText(copy.apiHelpLink, { exchange: currentExchange.toUpperCase() })}
              </a>
            </div>
          </motion.div>
        </div>
      )}
    </main>
  )
}

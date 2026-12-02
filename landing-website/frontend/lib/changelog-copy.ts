import type { Locale } from './locales/config'

type ChangeType = 'feature' | 'improve' | 'fix'

export interface ChangelogUpdate {
  type: ChangeType
  text: string
}

export interface LocalizedChangelogCopy {
  title: string
  subtitle: string
  changeTypes: Record<ChangeType, string>
  more: string
  currentVersion: {
    version: string
    date: string
    tag: string
    changes: ChangelogUpdate[]
  }
}

const CURRENT_RELEASE = 'v4.0.0'
const CURRENT_DATE = '2026-09-05'

const COPY: Record<Locale, Omit<LocalizedChangelogCopy, 'currentVersion'> & { currentTag: string; changes: ChangelogUpdate[] }> = {
  en: {
    title: 'Changelog',
    subtitle: 'Version history and product updates',
    changeTypes: { feature: 'New', improve: 'Improved', fix: 'Fixed' },
    more: 'Older releases and changes...',
    currentTag: 'Platform Alignment',
    changes: [
      { type: 'feature', text: 'Added the public OIOption market API reference for options, open interest, OHLCV, US-equity options and whale-flow research.' },
      { type: 'improve', text: 'Aligned frontend documentation with actual routes, query fields, scopes, delayed-data policy and freshness semantics.' },
      { type: 'improve', text: 'Improved strategy-run evidence and trading action explanations so signal, authorization, order and reconciliation states are distinguishable.' },
      { type: 'fix', text: 'Corrected option freshness wording: contract expiry is lifecycle metadata, not ingestion freshness.' },
      { type: 'improve', text: 'Expanded the localized changelog and public API reference across all eight supported languages.' },
    ],
  },
  zh: {
    title: '更新日志',
    subtitle: '系统版本更新记录与产品能力变更',
    changeTypes: { feature: '新功能', improve: '优化', fix: '修复' },
    more: '更早版本的更新记录...',
    currentTag: '平台一致性更新',
    changes: [
      { type: 'feature', text: '新增 OIOption 公开市场 API 文档，覆盖期权、未平仓量、K 线、美股期权和大户流研究接口。' },
      { type: 'improve', text: '前端 API 文档与实际路由、查询字段、作用域、延迟数据政策和 freshness 语义完成对齐。' },
      { type: 'improve', text: '增强策略运行事实和交易动作解释，区分信号、授权、订单、成交与对账状态。' },
      { type: 'fix', text: '修正期权 freshness 说明：合约到期时间属于生命周期信息，不代表采集链路 freshness。' },
      { type: 'improve', text: '更新日志和公开 API 参考已扩展至全部八种支持语言。' },
    ],
  },
  ko: {
    title: '변경 로그',
    subtitle: '버전 기록 및 제품 업데이트',
    changeTypes: { feature: '신규', improve: '개선', fix: '수정' },
    more: '이전 릴리스 및 변경 사항...',
    currentTag: '플랫폼 정합성 업데이트',
    changes: [
      { type: 'feature', text: '옵션, 미결제약정, OHLCV, 미국 주식 옵션 및 고래 흐름 리서치를 포함한 공개 OIOption 시장 API 문서를 추가했습니다.' },
      { type: 'improve', text: '프런트엔드 문서를 실제 라우트, 쿼리 필드, 스코프, 지연 데이터 정책 및 freshness 의미와 일치시켰습니다.' },
      { type: 'improve', text: '신호, 권한, 주문, 체결 및 대사 상태를 구분할 수 있도록 전략 실행 사실과 거래 작업 설명을 개선했습니다.' },
      { type: 'fix', text: '옵션 freshness 설명을 수정했습니다. 만기일은 상품 수명주기 정보이며 수집 freshness가 아닙니다.' },
      { type: 'improve', text: '변경 로그와 공개 API 레퍼런스를 지원되는 8개 언어로 확장했습니다.' },
    ],
  },
  ja: {
    title: '変更履歴',
    subtitle: 'バージョン履歴とプロダクト更新',
    changeTypes: { feature: '新機能', improve: '改善', fix: '修正' },
    more: '過去のリリースと変更...',
    currentTag: 'プラットフォーム整合性更新',
    changes: [
      { type: 'feature', text: 'オプション、建玉、OHLCV、米国株オプション、クジラフロー調査を含む公開 OIOption 市場 API ドキュメントを追加しました。' },
      { type: 'improve', text: 'フロントエンド文書を実際のルート、クエリ項目、スコープ、遅延データ方針、freshness の意味に合わせました。' },
      { type: 'improve', text: 'シグナル、権限、注文、約定、照合状態を区別できるよう戦略実行事実と取引操作の説明を改善しました。' },
      { type: 'fix', text: 'オプション freshness の説明を修正しました。満期日はライフサイクル情報であり、収集 freshness ではありません。' },
      { type: 'improve', text: '変更履歴と公開 API リファレンスを対応する8言語へ拡張しました。' },
    ],
  },
  es: {
    title: 'Registro de cambios',
    subtitle: 'Historial de versiones y actualizaciones del producto',
    changeTypes: { feature: 'Nuevo', improve: 'Mejorado', fix: 'Corregido' },
    more: 'Versiones y cambios anteriores...',
    currentTag: 'Alineación de plataforma',
    changes: [
      { type: 'feature', text: 'Añadida la documentación pública de la API de mercado OIOption para opciones, interés abierto, OHLCV, opciones de EE. UU. y flujo de grandes inversores.' },
      { type: 'improve', text: 'La documentación frontend ahora coincide con las rutas, campos de consulta, ámbitos, política de datos diferidos y semántica de freshness reales.' },
      { type: 'improve', text: 'Mejorada la explicación de ejecuciones de estrategia y acciones de trading para distinguir señal, autorización, orden, ejecución y reconciliación.' },
      { type: 'fix', text: 'Corregida la definición de freshness de opciones: el vencimiento es metadato del ciclo de vida, no freshness de ingestión.' },
      { type: 'improve', text: 'El changelog y la referencia de API pública se ampliaron a los ocho idiomas compatibles.' },
    ],
  },
  fr: {
    title: 'Journal des changements',
    subtitle: 'Historique des versions et mises à jour du produit',
    changeTypes: { feature: 'Nouveau', improve: 'Amélioré', fix: 'Corrigé' },
    more: 'Versions et changements antérieurs...',
    currentTag: 'Alignement de la plateforme',
    changes: [
      { type: 'feature', text: 'Ajout de la documentation publique de l’API de marché OIOption pour options, open interest, OHLCV, options américaines et flux des grands acteurs.' },
      { type: 'improve', text: 'La documentation frontend est alignée sur les routes, champs de requête, périmètres, politique de données différées et sémantique de freshness réels.' },
      { type: 'improve', text: 'Les faits d’exécution des stratégies et les actions de trading expliquent désormais distinctement signal, autorisation, ordre, exécution et rapprochement.' },
      { type: 'fix', text: 'Correction de la freshness des options : l’échéance décrit le cycle de vie du contrat, pas la fraîcheur de l’ingestion.' },
      { type: 'improve', text: 'Le journal et la référence API publique sont désormais disponibles dans les huit langues prises en charge.' },
    ],
  },
  ru: {
    title: 'Журнал изменений',
    subtitle: 'История версий и обновления продукта',
    changeTypes: { feature: 'Новое', improve: 'Улучшено', fix: 'Исправлено' },
    more: 'Более ранние релизы и изменения...',
    currentTag: 'Обновление согласованности платформы',
    changes: [
      { type: 'feature', text: 'Добавлена публичная документация рыночного API OIOption для опционов, открытого интереса, OHLCV, опционов США и потоков крупных участников.' },
      { type: 'improve', text: 'Документация интерфейса приведена в соответствие с реальными маршрутами, полями запросов, областями действия, политикой задержанных данных и freshness.' },
      { type: 'improve', text: 'Улучшены факты выполнения стратегий и описание торговых действий: отдельно видны сигнал, авторизация, ордер, исполнение и сверка.' },
      { type: 'fix', text: 'Исправлено описание freshness опционов: срок экспирации относится к жизненному циклу контракта, а не к свежести загрузки.' },
      { type: 'improve', text: 'Журнал изменений и публичная справка API расширены на все восемь поддерживаемых языков.' },
    ],
  },
  pt: {
    title: 'Registro de alterações',
    subtitle: 'Histórico de versões e atualizações do produto',
    changeTypes: { feature: 'Novo', improve: 'Melhorado', fix: 'Corrigido' },
    more: 'Versões e alterações anteriores...',
    currentTag: 'Alinhamento da plataforma',
    changes: [
      { type: 'feature', text: 'Adicionada a documentação pública da API de mercado OIOption para opções, open interest, OHLCV, opções dos EUA e fluxo de grandes participantes.' },
      { type: 'improve', text: 'A documentação do frontend foi alinhada às rotas, campos de consulta, escopos, política de dados atrasados e semântica de freshness reais.' },
      { type: 'improve', text: 'Fatos de execução de estratégias e ações de trading agora distinguem sinal, autorização, ordem, execução e reconciliação.' },
      { type: 'fix', text: 'Corrigida a definição de freshness de opções: o vencimento é metadado do ciclo de vida, não freshness de ingestão.' },
      { type: 'improve', text: 'O changelog e a referência pública da API foram ampliados para os oito idiomas suportados.' },
    ],
  },
}

export function getLocalizedChangelog(locale: Locale): LocalizedChangelogCopy {
  const copy = COPY[locale] ?? COPY.en
  return {
    title: copy.title,
    subtitle: copy.subtitle,
    changeTypes: copy.changeTypes,
    more: copy.more,
    currentVersion: {
      version: CURRENT_RELEASE,
      date: CURRENT_DATE,
      tag: copy.currentTag,
      changes: copy.changes,
    },
  }
}

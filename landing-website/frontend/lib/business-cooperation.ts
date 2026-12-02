import type { Locale } from '@/lib/locales/config'

export interface BusinessCooperationProgram {
  label: string
  title: string
  description: string
  bullets: string[]
  complianceTitle: string
  compliance: string[]
}

export interface BusinessCooperationPageCopy {
  title: string
  subtitle: string
  intro: string
  contactLabel: string
  contactEmail: string
  programs: BusinessCooperationProgram[]
  contactTitle: string
  contactBody: string
  contactChecklistTitle: string
  contactChecklist: string[]
  finalNote: string
  legalNote: string
}

const CONTACT_EMAIL = 'richard@oioption.com'

const EN_PAGE: BusinessCooperationPageCopy = {
  title: 'Business Cooperation',
  subtitle: 'Referral and channel cooperation under applicable laws and platform policies.',
  intro:
    'OIOption supports business cooperation that complies with applicable laws, regional restrictions, and platform rules. Specific terms, eligible regions, settlement procedures, and qualification requirements must be confirmed by email.',
  contactLabel: 'Business contact',
  contactEmail: CONTACT_EMAIL,
  programs: [
    {
      label: 'Exchange referral',
      title: 'Exchange registration link cooperation',
      description:
        'Users who register a digital asset exchange account through an OIOption designated link may qualify for long-term OIOption software access and a trading-fee rebate arrangement.',
      bullets: [
        'Eligible users may use OIOption software without a fixed time limit.',
        'Eligible users may receive a rebate equal to 20% of trading fees.',
        'Eligible exchanges, referral links, rebate cycles, settlement methods, and qualification review must be confirmed by email.',
      ],
      complianceTitle: 'Compliance notes',
      compliance: [
        'This cooperation is available only where applicable laws and regulations permit it.',
        'It is not available in restricted, prohibited, or unsupported countries, regions, or user categories.',
        'Users are responsible for confirming whether exchange registration, trading, rebates, or similar arrangements are permitted in their jurisdiction.',
        'OIOption does not provide this cooperation service to ineligible regions or users.',
        'This page does not constitute investment, trading, legal, or tax advice.',
      ],
    },
    {
      label: 'Purchase referral',
      title: 'Purchase referral rebate cooperation',
      description:
        'Partners or users who refer a valid OIOption purchase may qualify for a rebate after the referral path and transaction are confirmed by email.',
      bullets: [
        'A valid referred purchase may qualify for a rebate equal to 50% of the purchase amount.',
        'Referral registration, valid-purchase criteria, rebate cycles, settlement methods, and required materials must be confirmed by email.',
      ],
      complianceTitle: 'Compliance notes',
      compliance: [
        'Referral cooperation is available only where applicable laws and regulations permit it.',
        'It is not available in restricted, prohibited, or unsupported countries, regions, or user categories.',
        'Referrers must not use false advertising, profit promises, misleading promotion, or promotion toward prohibited regions.',
        'Participants are responsible for confirming whether referral rebates or similar commercial arrangements are permitted in their jurisdiction.',
        'OIOption may cancel rebate eligibility for abnormal orders, refunded orders, fraudulent orders, or non-compliant promotion.',
        'This page does not constitute investment, trading, legal, or tax advice.',
      ],
    },
  ],
  contactTitle: 'Business communication',
  contactBody:
    'For exchange cooperation, referral cooperation, institutional channel cooperation, joint promotion, or other business discussions, contact us by email.',
  contactChecklistTitle: 'Please include',
  contactChecklist: [
    'Cooperation type',
    'Country or region',
    'Institutional or individual identity',
    'Expected promotion method',
    'Questions that require confirmation',
  ],
  finalNote: 'All business cooperation is subject to the final terms confirmed by email.',
  legalNote:
    'Availability, eligibility, rebate rate, and settlement method may vary by region, partner policy, and compliance review. Restricted or unsupported jurisdictions are excluded.',
}

export const BUSINESS_COOPERATION_PAGES: Record<Locale, BusinessCooperationPageCopy> = {
  en: EN_PAGE,
  zh: {
    title: '商务合作',
    subtitle: '在适用法律法规和平台政策下开展推荐、渠道与商务合作。',
    intro:
      'OIOption 支持符合适用法律法规、地区限制和平台规则的商务合作。具体条款、适用地区、结算流程和资格要求均需通过邮件确认。',
    contactLabel: '商务联系',
    contactEmail: CONTACT_EMAIL,
    programs: [
      {
        label: '交易所推荐',
        title: '交易所注册链接合作',
        description:
          '用户可通过 OIOption 指定链接注册数字货币交易所账户。符合条件的用户，可获得 OIOption 软件长期使用权益，并获得交易手续费返还安排。',
        bullets: [
          '符合条件的用户可无固定期限使用 OIOption 软件。',
          '符合条件的用户可获得交易手续费 20% 的返还。',
          '具体支持的交易所、注册链接、返还周期、返还方式和资格确认，请通过邮件沟通。',
        ],
        complianceTitle: '合规说明',
        compliance: [
          '本合作仅在适用法律法规允许的地区提供。',
          '不适用于受限制、禁止或不支持该类合作安排的国家、地区或用户类型。',
          '用户需自行确认其所在地区是否允许注册、交易、返佣或类似商业安排。',
          'OIOption 不向不适用地区或不符合条件的用户提供该类合作服务。',
          '本页面不构成投资建议、交易建议、法律建议或税务建议。',
        ],
      },
      {
        label: '购买推荐',
        title: '推荐购买返还合作',
        description:
          '用户或合作方如推荐其他用户完成有效购买，并通过邮件确认推荐路径和交易信息，可获得对应购买金额的返还。',
        bullets: [
          '凡通过推荐完成的有效购买，可获得购买金额 50% 的返还。',
          '具体推荐登记方式、有效购买判定、返还周期、返还方式和结算材料，请通过邮件沟通。',
        ],
        complianceTitle: '合规说明',
        compliance: [
          '推荐合作仅在适用法律法规允许的地区提供。',
          '不适用于受限制、禁止或不支持该类推荐返还安排的国家、地区或用户类型。',
          '推荐方不得进行虚假宣传、收益承诺、误导性营销或面向禁止地区推广。',
          '参与方需自行确认其所在地区是否允许收取推荐返还或类似商业安排。',
          'OIOption 保留对异常订单、退款订单、欺诈订单、违规推广订单取消返还资格的权利。',
          '本页面不构成投资建议、交易建议、法律建议或税务建议。',
        ],
      },
    ],
    contactTitle: '商务沟通',
    contactBody: '如有交易所合作、推荐合作、机构渠道合作、联合推广或其他商务沟通需求，请通过邮件联系。',
    contactChecklistTitle: '邮件建议包含',
    contactChecklist: ['合作类型', '所在国家或地区', '机构或个人身份说明', '预计推广方式', '需要确认的问题'],
    finalNote: '所有商务合作以邮件确认的最终条款为准。',
    legalNote:
      '适用资格、返还比例和结算方式可能因地区、合作方政策和合规审核结果而不同；不适用、受限制或不支持的地区除外。',
  },
  ko: {
    ...EN_PAGE,
    title: '비즈니스 협력',
    subtitle: '적용 법규와 플랫폼 정책을 준수하는 추천 및 채널 협력.',
    intro:
      'OIOption은 적용 법규, 지역 제한 및 플랫폼 규칙을 준수하는 비즈니스 협력을 지원합니다. 구체적인 조건, 가능 지역, 정산 절차와 자격 요건은 이메일로 확인해야 합니다.',
    contactLabel: '비즈니스 문의',
    programs: [
      {
        ...EN_PAGE.programs[0],
        label: '거래소 추천',
        title: '거래소 가입 링크 협력',
        description:
          'OIOption 지정 링크를 통해 디지털 자산 거래소 계정을 등록한 사용자는 장기 OIOption 소프트웨어 사용 권한과 거래 수수료 리베이트를 받을 수 있습니다.',
        bullets: [
          '적격 사용자는 고정 기간 제한 없이 OIOption 소프트웨어를 사용할 수 있습니다.',
          '적격 사용자는 거래 수수료의 20%에 해당하는 리베이트를 받을 수 있습니다.',
          '적격 거래소, 추천 링크, 리베이트 주기, 정산 방식과 자격 심사는 이메일로 확인해야 합니다.',
        ],
        complianceTitle: '컴플라이언스 안내',
        compliance: [
          '본 협력은 적용 법규가 허용하는 지역에서만 제공됩니다.',
          '제한, 금지 또는 미지원 국가, 지역, 사용자 유형에는 제공되지 않습니다.',
          '사용자는 자신의 관할 지역에서 거래소 가입, 거래, 리베이트 또는 유사한 상업적 약정이 허용되는지 직접 확인해야 합니다.',
          'OIOption은 부적격 지역 또는 사용자에게 이 협력 서비스를 제공하지 않습니다.',
          '이 페이지는 투자, 거래, 법률 또는 세무 조언이 아닙니다.',
        ],
      },
      {
        ...EN_PAGE.programs[1],
        label: '구매 추천',
        title: '구매 추천 리베이트 협력',
        description:
          '파트너 또는 사용자가 유효한 OIOption 구매를 추천하고 추천 경로와 거래가 이메일로 확인되면 리베이트 대상이 될 수 있습니다.',
        bullets: [
          '유효한 추천 구매는 구매 금액의 50%에 해당하는 리베이트 대상이 될 수 있습니다.',
          '추천 등록, 유효 구매 기준, 리베이트 주기, 정산 방식과 필요 자료는 이메일로 확인해야 합니다.',
        ],
        complianceTitle: '컴플라이언스 안내',
        compliance: [
          '추천 협력은 적용 법규가 허용하는 지역에서만 제공됩니다.',
          '제한, 금지 또는 미지원 국가, 지역, 사용자 유형에는 제공되지 않습니다.',
          '추천자는 허위 광고, 수익 약속, 오해를 유발하는 홍보 또는 금지 지역 대상 홍보를 해서는 안 됩니다.',
          '참여자는 자신의 관할 지역에서 추천 리베이트 또는 유사한 상업적 약정이 허용되는지 직접 확인해야 합니다.',
          'OIOption은 비정상 주문, 환불 주문, 사기 주문 또는 비준수 홍보에 대해 리베이트 자격을 취소할 수 있습니다.',
          '이 페이지는 투자, 거래, 법률 또는 세무 조언이 아닙니다.',
        ],
      },
    ],
    contactTitle: '비즈니스 커뮤니케이션',
    contactBody: '거래소 협력, 추천 협력, 기관 채널 협력, 공동 프로모션 또는 기타 비즈니스 논의는 이메일로 문의해 주세요.',
    contactChecklistTitle: '이메일에 포함할 내용',
    contactChecklist: ['협력 유형', '국가 또는 지역', '기관 또는 개인 신분', '예상 홍보 방식', '확인이 필요한 질문'],
    finalNote: '모든 비즈니스 협력은 이메일로 확인된 최종 조건을 기준으로 합니다.',
    legalNote: '가용성, 자격, 리베이트 비율과 정산 방식은 지역, 파트너 정책 및 컴플라이언스 검토에 따라 달라질 수 있습니다. 제한 또는 미지원 관할 지역은 제외됩니다.',
  },
  ja: {
    ...EN_PAGE,
    title: 'ビジネス協力',
    subtitle: '適用法令とプラットフォームポリシーに基づく紹介・チャネル協力。',
    intro:
      'OIOption は、適用法令、地域制限、プラットフォーム規則に準拠したビジネス協力をサポートします。具体的な条件、対象地域、精算手順、資格要件はメールで確認する必要があります。',
    contactLabel: 'ビジネス窓口',
    programs: [
      {
        ...EN_PAGE.programs[0],
        label: '取引所紹介',
        title: '取引所登録リンク協力',
        description:
          'OIOption 指定リンクからデジタル資産取引所口座を登録したユーザーは、長期の OIOption ソフトウェア利用権と取引手数料リベートの対象となる場合があります。',
        bullets: [
          '対象ユーザーは固定期限なしで OIOption ソフトウェアを利用できる場合があります。',
          '対象ユーザーは取引手数料の 20% 相当のリベートを受けられる場合があります。',
          '対象取引所、紹介リンク、リベート周期、精算方法、資格確認はメールで確認します。',
        ],
        complianceTitle: 'コンプライアンス注記',
        compliance: [
          '本協力は、適用法令で許可される地域でのみ提供されます。',
          '制限、禁止、または未対応の国、地域、ユーザー種別には提供されません。',
          'ユーザーは自身の管轄地域で取引所登録、取引、リベート、または類似の商業的取り決めが許可されるかを確認する責任があります。',
          'OIOption は対象外地域または対象外ユーザーに本協力サービスを提供しません。',
          'このページは投資、取引、法律、税務の助言ではありません。',
        ],
      },
      {
        ...EN_PAGE.programs[1],
        label: '購入紹介',
        title: '購入紹介リベート協力',
        description:
          'パートナーまたはユーザーが有効な OIOption 購入を紹介し、紹介経路と取引がメールで確認された場合、リベート対象となることがあります。',
        bullets: [
          '有効な紹介購入は、購入金額の 50% 相当のリベート対象となる場合があります。',
          '紹介登録、有効購入の判定、リベート周期、精算方法、必要資料はメールで確認します。',
        ],
        complianceTitle: 'コンプライアンス注記',
        compliance: [
          '紹介協力は、適用法令で許可される地域でのみ提供されます。',
          '制限、禁止、または未対応の国、地域、ユーザー種別には提供されません。',
          '紹介者は虚偽広告、利益保証、誤解を招く宣伝、禁止地域向けの宣伝を行ってはなりません。',
          '参加者は自身の管轄地域で紹介リベートまたは類似の商業的取り決めが許可されるかを確認する責任があります。',
          'OIOption は異常注文、返金注文、不正注文、または規則違反の宣伝についてリベート資格を取り消す場合があります。',
          'このページは投資、取引、法律、税務の助言ではありません。',
        ],
      },
    ],
    contactTitle: 'ビジネス連絡',
    contactBody: '取引所協力、紹介協力、機関チャネル協力、共同プロモーション、その他のビジネス相談はメールでご連絡ください。',
    contactChecklistTitle: 'メールに含める内容',
    contactChecklist: ['協力タイプ', '国または地域', '法人または個人の説明', '想定するプロモーション方法', '確認したい事項'],
    finalNote: 'すべてのビジネス協力は、メールで確認された最終条件に従います。',
    legalNote: '提供可否、資格、リベート率、精算方法は、地域、パートナーポリシー、コンプライアンス審査により異なる場合があります。制限または未対応の管轄地域は除外されます。',
  },
  es: {
    ...EN_PAGE,
    title: 'Cooperación comercial',
    subtitle: 'Cooperación de referidos y canales sujeta a las leyes aplicables y a las políticas de la plataforma.',
    intro:
      'OIOption admite cooperación comercial que cumpla con las leyes aplicables, las restricciones regionales y las reglas de la plataforma. Los términos concretos, las regiones elegibles, el proceso de liquidación y los requisitos de calificación deben confirmarse por correo electrónico.',
    contactLabel: 'Contacto comercial',
    programs: [
      {
        ...EN_PAGE.programs[0],
        label: 'Referido de exchange',
        title: 'Cooperación con enlace de registro en exchange',
        description:
          'Los usuarios que registren una cuenta de exchange de activos digitales mediante un enlace designado por OIOption pueden calificar para acceso prolongado al software y un acuerdo de reembolso de comisiones.',
        bullets: [
          'Los usuarios elegibles pueden usar OIOption sin un límite fijo de tiempo.',
          'Los usuarios elegibles pueden recibir un reembolso equivalente al 20% de las comisiones de trading.',
          'Los exchanges elegibles, enlaces, ciclos de reembolso, métodos de liquidación y revisión de calificación deben confirmarse por correo electrónico.',
        ],
        complianceTitle: 'Notas de cumplimiento',
        compliance: [
          'Esta cooperación solo está disponible donde las leyes y regulaciones aplicables lo permitan.',
          'No está disponible en países, regiones o categorías de usuario restringidas, prohibidas o no admitidas.',
          'Los usuarios deben confirmar si el registro, trading, reembolsos o acuerdos similares están permitidos en su jurisdicción.',
          'OIOption no proporciona este servicio a regiones o usuarios no elegibles.',
          'Esta página no constituye asesoramiento de inversión, trading, legal ni fiscal.',
        ],
      },
      {
        ...EN_PAGE.programs[1],
        label: 'Referido de compra',
        title: 'Cooperación de reembolso por compra referida',
        description:
          'Socios o usuarios que refieran una compra válida de OIOption pueden calificar para un reembolso después de confirmar por correo electrónico la ruta del referido y la transacción.',
        bullets: [
          'Una compra referida válida puede calificar para un reembolso equivalente al 50% del importe de compra.',
          'El registro del referido, los criterios de compra válida, los ciclos de reembolso, los métodos de liquidación y los materiales requeridos deben confirmarse por correo electrónico.',
        ],
        complianceTitle: 'Notas de cumplimiento',
        compliance: [
          'La cooperación de referidos solo está disponible donde las leyes y regulaciones aplicables lo permitan.',
          'No está disponible en países, regiones o categorías de usuario restringidas, prohibidas o no admitidas.',
          'Los referidores no deben usar publicidad falsa, promesas de rentabilidad, promoción engañosa ni promoción hacia regiones prohibidas.',
          'Los participantes deben confirmar si los reembolsos por referido o acuerdos similares están permitidos en su jurisdicción.',
          'OIOption puede cancelar la elegibilidad por órdenes anormales, reembolsadas, fraudulentas o por promoción no conforme.',
          'Esta página no constituye asesoramiento de inversión, trading, legal ni fiscal.',
        ],
      },
    ],
    contactTitle: 'Comunicación comercial',
    contactBody: 'Para cooperación con exchanges, referidos, canales institucionales, promoción conjunta u otras conversaciones comerciales, contacte por correo electrónico.',
    contactChecklistTitle: 'Incluya',
    contactChecklist: ['Tipo de cooperación', 'País o región', 'Identidad institucional o individual', 'Método de promoción previsto', 'Preguntas a confirmar'],
    finalNote: 'Toda cooperación comercial queda sujeta a los términos finales confirmados por correo electrónico.',
    legalNote: 'La disponibilidad, elegibilidad, tasa de reembolso y método de liquidación pueden variar por región, política del socio y revisión de cumplimiento. Se excluyen las jurisdicciones restringidas o no admitidas.',
  },
  fr: {
    ...EN_PAGE,
    title: 'Coopération commerciale',
    subtitle: 'Coopération de parrainage et de canaux conforme aux lois applicables et aux politiques de plateforme.',
    intro:
      'OIOption prend en charge les coopérations commerciales conformes aux lois applicables, aux restrictions régionales et aux règles de plateforme. Les conditions, régions éligibles, procédures de règlement et critères de qualification doivent être confirmés par email.',
    contactLabel: 'Contact commercial',
    programs: [
      {
        ...EN_PAGE.programs[0],
        label: 'Parrainage exchange',
        title: 'Coopération par lien d’inscription exchange',
        description:
          'Les utilisateurs qui ouvrent un compte sur une plateforme d’actifs numériques via un lien désigné par OIOption peuvent être éligibles à un accès logiciel de longue durée et à un dispositif de remboursement sur les frais de trading.',
        bullets: [
          'Les utilisateurs éligibles peuvent utiliser OIOption sans limite de durée fixe.',
          'Les utilisateurs éligibles peuvent recevoir un remboursement équivalent à 20% des frais de trading.',
          'Les exchanges éligibles, liens, cycles de remboursement, modes de règlement et contrôles de qualification doivent être confirmés par email.',
        ],
        complianceTitle: 'Notes de conformité',
        compliance: [
          'Cette coopération est disponible uniquement là où les lois et réglementations applicables le permettent.',
          'Elle n’est pas disponible dans les pays, régions ou catégories d’utilisateurs restreints, interdits ou non pris en charge.',
          'Les utilisateurs doivent vérifier si l’inscription, le trading, les remboursements ou accords similaires sont autorisés dans leur juridiction.',
          'OIOption ne fournit pas ce service aux régions ou utilisateurs non éligibles.',
          'Cette page ne constitue pas un conseil en investissement, trading, droit ou fiscalité.',
        ],
      },
      {
        ...EN_PAGE.programs[1],
        label: 'Parrainage achat',
        title: 'Coopération de remboursement par achat parrainé',
        description:
          'Les partenaires ou utilisateurs qui parrainent un achat OIOption valide peuvent être éligibles à un remboursement après confirmation par email du parcours de parrainage et de la transaction.',
        bullets: [
          'Un achat parrainé valide peut être éligible à un remboursement équivalent à 50% du montant d’achat.',
          'L’enregistrement du parrainage, les critères d’achat valide, les cycles de remboursement, les modes de règlement et les documents requis doivent être confirmés par email.',
        ],
        complianceTitle: 'Notes de conformité',
        compliance: [
          'La coopération de parrainage est disponible uniquement là où les lois et réglementations applicables le permettent.',
          'Elle n’est pas disponible dans les pays, régions ou catégories d’utilisateurs restreints, interdits ou non pris en charge.',
          'Les parrains ne doivent pas utiliser de publicité mensongère, promesse de rendement, promotion trompeuse ou promotion vers des régions interdites.',
          'Les participants doivent vérifier si les remboursements de parrainage ou accords similaires sont autorisés dans leur juridiction.',
          'OIOption peut annuler l’éligibilité en cas de commande anormale, remboursée, frauduleuse ou de promotion non conforme.',
          'Cette page ne constitue pas un conseil en investissement, trading, droit ou fiscalité.',
        ],
      },
    ],
    contactTitle: 'Communication commerciale',
    contactBody: 'Pour une coopération exchange, un parrainage, un canal institutionnel, une promotion conjointe ou toute autre discussion commerciale, contactez-nous par email.',
    contactChecklistTitle: 'Veuillez inclure',
    contactChecklist: ['Type de coopération', 'Pays ou région', 'Identité institutionnelle ou individuelle', 'Méthode de promotion prévue', 'Questions à confirmer'],
    finalNote: 'Toute coopération commerciale est soumise aux conditions finales confirmées par email.',
    legalNote: 'Disponibilité, éligibilité, taux de remboursement et mode de règlement peuvent varier selon la région, la politique du partenaire et la revue de conformité. Les juridictions restreintes ou non prises en charge sont exclues.',
  },
  ru: {
    ...EN_PAGE,
    title: 'Деловое сотрудничество',
    subtitle: 'Реферальное и канальное сотрудничество с учетом применимых законов и политик платформ.',
    intro:
      'OIOption поддерживает деловое сотрудничество, соответствующее применимым законам, региональным ограничениям и правилам платформ. Конкретные условия, доступные регионы, порядок расчетов и требования к участникам подтверждаются по email.',
    contactLabel: 'Деловой контакт',
    programs: [
      {
        ...EN_PAGE.programs[0],
        label: 'Реферал биржи',
        title: 'Сотрудничество по ссылке регистрации на бирже',
        description:
          'Пользователи, зарегистрировавшие аккаунт на бирже цифровых активов по назначенной ссылке OIOption, могут получить долгосрочный доступ к ПО OIOption и возврат части торговых комиссий.',
        bullets: [
          'Подходящие пользователи могут использовать OIOption без фиксированного срока ограничения.',
          'Подходящие пользователи могут получать возврат в размере 20% торговых комиссий.',
          'Доступные биржи, ссылки, циклы возврата, способы расчетов и проверка соответствия подтверждаются по email.',
        ],
        complianceTitle: 'Примечания по соблюдению требований',
        compliance: [
          'Это сотрудничество доступно только там, где это разрешено применимыми законами и правилами.',
          'Оно недоступно в ограниченных, запрещенных или неподдерживаемых странах, регионах или категориях пользователей.',
          'Пользователи самостоятельно подтверждают, разрешены ли регистрация, торговля, возвраты комиссий или аналогичные коммерческие условия в их юрисдикции.',
          'OIOption не предоставляет эту услугу неподходящим регионам или пользователям.',
          'Эта страница не является инвестиционной, торговой, юридической или налоговой консультацией.',
        ],
      },
      {
        ...EN_PAGE.programs[1],
        label: 'Реферал покупки',
        title: 'Сотрудничество по возврату за рекомендованную покупку',
        description:
          'Партнеры или пользователи, которые привели действительную покупку OIOption, могут получить возврат после подтверждения реферального пути и транзакции по email.',
        bullets: [
          'Действительная рекомендованная покупка может давать право на возврат 50% суммы покупки.',
          'Регистрация рекомендации, критерии действительной покупки, циклы возврата, способы расчетов и необходимые материалы подтверждаются по email.',
        ],
        complianceTitle: 'Примечания по соблюдению требований',
        compliance: [
          'Реферальное сотрудничество доступно только там, где это разрешено применимыми законами и правилами.',
          'Оно недоступно в ограниченных, запрещенных или неподдерживаемых странах, регионах или категориях пользователей.',
          'Рекомендующие лица не должны использовать ложную рекламу, обещания прибыли, вводящее в заблуждение продвижение или продвижение в запрещенных регионах.',
          'Участники самостоятельно подтверждают, разрешены ли реферальные возвраты или аналогичные коммерческие условия в их юрисдикции.',
          'OIOption может отменить право на возврат для аномальных, возвращенных, мошеннических заказов или продвижения с нарушениями.',
          'Эта страница не является инвестиционной, торговой, юридической или налоговой консультацией.',
        ],
      },
    ],
    contactTitle: 'Деловая коммуникация',
    contactBody: 'По вопросам сотрудничества с биржами, рефералов, институциональных каналов, совместного продвижения или иных деловых тем свяжитесь с нами по email.',
    contactChecklistTitle: 'Укажите',
    contactChecklist: ['Тип сотрудничества', 'Страна или регион', 'Статус организации или физического лица', 'Планируемый способ продвижения', 'Вопросы для подтверждения'],
    finalNote: 'Все деловое сотрудничество регулируется окончательными условиями, подтвержденными по email.',
    legalNote: 'Доступность, право участия, ставка возврата и способ расчетов могут различаться по регионам, политике партнера и результатам проверки соблюдения требований. Ограниченные или неподдерживаемые юрисдикции исключаются.',
  },
  pt: {
    ...EN_PAGE,
    title: 'Cooperação comercial',
    subtitle: 'Cooperação de indicação e canais sujeita às leis aplicáveis e políticas de plataforma.',
    intro:
      'A OIOption apoia cooperações comerciais que cumpram as leis aplicáveis, restrições regionais e regras de plataforma. Termos específicos, regiões elegíveis, processo de liquidação e requisitos de qualificação devem ser confirmados por email.',
    contactLabel: 'Contato comercial',
    programs: [
      {
        ...EN_PAGE.programs[0],
        label: 'Indicação de exchange',
        title: 'Cooperação por link de registro em exchange',
        description:
          'Usuários que registrarem uma conta em exchange de ativos digitais por meio de um link designado pela OIOption podem se qualificar para acesso prolongado ao software e reembolso de taxas de trading.',
        bullets: [
          'Usuários elegíveis podem usar o software OIOption sem limite fixo de tempo.',
          'Usuários elegíveis podem receber reembolso equivalente a 20% das taxas de trading.',
          'Exchanges elegíveis, links, ciclos de reembolso, métodos de liquidação e revisão de qualificação devem ser confirmados por email.',
        ],
        complianceTitle: 'Notas de conformidade',
        compliance: [
          'Esta cooperação está disponível apenas onde as leis e regulamentos aplicáveis permitirem.',
          'Não está disponível em países, regiões ou categorias de usuários restritos, proibidos ou não suportados.',
          'Usuários devem confirmar se registro, trading, reembolsos ou acordos semelhantes são permitidos em sua jurisdição.',
          'A OIOption não fornece este serviço a regiões ou usuários inelegíveis.',
          'Esta página não constitui aconselhamento de investimento, trading, jurídico ou tributário.',
        ],
      },
      {
        ...EN_PAGE.programs[1],
        label: 'Indicação de compra',
        title: 'Cooperação de reembolso por compra indicada',
        description:
          'Parceiros ou usuários que indicarem uma compra válida da OIOption podem se qualificar para reembolso após a confirmação por email do caminho de indicação e da transação.',
        bullets: [
          'Uma compra indicada válida pode se qualificar para reembolso equivalente a 50% do valor da compra.',
          'Registro da indicação, critérios de compra válida, ciclos de reembolso, métodos de liquidação e materiais necessários devem ser confirmados por email.',
        ],
        complianceTitle: 'Notas de conformidade',
        compliance: [
          'A cooperação de indicação está disponível apenas onde as leis e regulamentos aplicáveis permitirem.',
          'Não está disponível em países, regiões ou categorias de usuários restritos, proibidos ou não suportados.',
          'Indicadores não devem usar publicidade falsa, promessa de lucro, promoção enganosa ou promoção para regiões proibidas.',
          'Participantes devem confirmar se reembolsos de indicação ou acordos semelhantes são permitidos em sua jurisdição.',
          'A OIOption pode cancelar a elegibilidade para reembolso em pedidos anormais, reembolsados, fraudulentos ou promoção não conforme.',
          'Esta página não constitui aconselhamento de investimento, trading, jurídico ou tributário.',
        ],
      },
    ],
    contactTitle: 'Comunicação comercial',
    contactBody: 'Para cooperação com exchanges, indicações, canais institucionais, promoção conjunta ou outras conversas comerciais, entre em contato por email.',
    contactChecklistTitle: 'Inclua',
    contactChecklist: ['Tipo de cooperação', 'País ou região', 'Identidade institucional ou individual', 'Método de promoção esperado', 'Perguntas que precisam de confirmação'],
    finalNote: 'Toda cooperação comercial está sujeita aos termos finais confirmados por email.',
    legalNote: 'Disponibilidade, elegibilidade, taxa de reembolso e método de liquidação podem variar por região, política do parceiro e revisão de conformidade. Jurisdições restritas ou não suportadas são excluídas.',
  },
}

export function getBusinessCooperationPage(locale: Locale) {
  return BUSINESS_COOPERATION_PAGES[locale] ?? EN_PAGE
}

// コース定義（SG → FE → 高度情報技術マネジメント へ拡張可能な共通設計）
window.IPA_COURSES = {
  sg: {
    id: 'sg',
    code: 'SG',
    name: '情報セキュリティマネジメント',
    shortName: '情報セキュリティ (SG)',
    status: 'active',
    examFormat: {
      totalTimeMin: 120,
      subjectACount: 48,
      subjectBCount: 12,
      passingScore: 600,
      safePassRate: 80,
      minDomainRate: 65
    },
    domains: [
      { id: 'sec-basic', name: 'セキュリティ全般', group: '重点分野', weight: 24, desc: 'CIA・脅威・マルウェア・攻撃手法・暗号・認証・PKI' },
      { id: 'sec-mgmt',  name: 'セキュリティ管理', group: '重点分野', weight: 20, desc: 'ISMS・リスク管理・CSIRT・インシデント対応・BCP・委託先管理' },
      { id: 'sec-tech',  name: 'セキュリティ対策', group: '重点分野', weight: 20, desc: 'FW/WAF/IDS/DMZ/VPN・Web対策・メール認証・ゼロトラスト・物理対策' },
      { id: 'sec-law',   name: 'セキュリティ法規', group: '重点分野', weight: 12, desc: '個人情報保護法・不正アクセス禁止法・サイバーセキュリティ基本法・著作権法' },
      { id: 'rel-tech',  name: '関連：テクノロジ', group: '関連分野', weight: 10, desc: 'TCP/IP・DNS・HTTPS・データベース・システム開発・バックアップ' },
      { id: 'rel-mgmt',  name: '関連：マネジメント', group: '関連分野', weight: 7, desc: 'ITサービスマネジメント(ITIL)・SLA・プロジェクト管理・システム監査' },
      { id: 'rel-strat', name: '関連：ストラテジ', group: '関連分野', weight: 7, desc: 'ガバナンス・コンプライアンス・業務プロセス・契約形態・財務' },
      { id: 'subject-b', name: '科目B：実践ケース', group: '科目B', weight: 20, desc: 'インシデント初動・権限管理・テレワーク・委託先・復旧などの長文事例' }
    ]
  },
  fe: {
    id: 'fe',
    code: 'FE',
    name: '基本情報技術者試験',
    shortName: '基本情報 (FE)',
    status: 'planned',
    targetSchedule: '3ヶ月後目標',
    summary: 'SGのセキュリティ・マネジメント知識を土台に、テクノロジ全般（アルゴリズム・データ構造・ネットワーク・DB・コンピュータ科学）と科目B（擬似言語トレース）を攻略するコースです。',
    examFormat: {
      totalTimeMin: 190,
      subjectACount: 60,
      subjectBCount: 20,
      passingScore: 600,
      safePassRate: 80,
      minDomainRate: 65
    },
    domains: [
      { id: 'fe-algo', name: 'アルゴリズム・擬似言語', group: '科目B重点', weight: 30, desc: '配列・リスト・探索・ソート・再帰・オブジェクト指向トレース' },
      { id: 'fe-sec',  name: '情報セキュリティ', group: 'SG共通', weight: 15, desc: 'SGの学習知識をそのまま活かせる得意領域' },
      { id: 'fe-tech', name: 'テクノロジ基礎・システム', group: '科目A', weight: 35, desc: '2進数・CPU・OS・ネットワーク・DB・SQL・システム開発' },
      { id: 'fe-mgmt', name: 'マネジメント・ストラテジ', group: 'SG共通', weight: 20, desc: 'PM・ITSM・システム監査・経営戦略・会計・法務' }
    ]
  },
  am: {
    id: 'am',
    code: 'AM',
    name: '高度情報技術マネジメント試験',
    shortName: '高度マネジメント (新)',
    status: 'active',
    targetSchedule: '2027年度〜 新設',
    summary: '従来のITストラテジスト・PM・ITサービスマネージャ・システム監査等を統合した新設の高度区分。CBT・多肢選択式で、経営・IT戦略からプロジェクト・サービス・監査まで実践的なマネジメント判断力が問われます。',
    examFormat: {
      totalTimeMin: 120,
      subjectACount: 40,
      subjectBCount: 15,
      passingScore: 600,
      safePassRate: 80,
      minDomainRate: 65
    },
    domains: [
      { id: 'am-strat', name: '経営戦略・IT戦略', group: '旧ST領域', weight: 30, desc: 'DX推進・IT投資評価・ポートフォリオ・事業モデル変革' },
      { id: 'am-pm',    name: 'プロジェクトマネジメント', group: '旧PM領域', weight: 25, desc: 'EVM・リスク管理・ステークホルダ・アジャイル/ハイブリッド開発' },
      { id: 'am-sm',    name: 'ITサービスマネジメント', group: '旧SM領域', weight: 25, desc: 'SLA/SLM・可用性・キャパシティ・変更管理・SRE/継続的改善' },
      { id: 'am-audit', name: 'システム監査・ガバナンス', group: '旧AU領域', weight: 20, desc: 'ITガバナンス・内部統制・監査計画・リスクコントロール' }
    ]
  },
  aidev: {
    id: 'aidev',
    code: 'AI開発',
    name: 'AI時代の業務アプリ開発とソフトウェア工学',
    shortName: 'AI開発講座',
    status: 'active',
    mode: 'lecture',
    examFormat: {
      totalTimeMin: 60,
      subjectACount: 20,
      subjectBCount: 0,
      passingScore: 600,
      safePassRate: 80,
      minDomainRate: 65
    },
    domains: [
      { id: 'l01', name: '第1回：人間の役割とアプリ構造', group: '確定', weight: 5, desc: '定義・判断・検証・責任／UI・ロジック・データ・ランタイム・関心の分離' }
    ]
  }
};

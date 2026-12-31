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
    status: 'active',
    targetSchedule: '3ヶ月後目標',
    summary: 'SG重複を除いたFEテキスト索引（p.805〜815）を「1語＝1カード（願望→手段）」で収録したコースです（単独250語＋体系まとめ77枚）。',
    examFormat: {
      totalTimeMin: 190,
      subjectACount: 60,
      subjectBCount: 20,
      passingScore: 600,
      safePassRate: 80,
      minDomainRate: 65
    },
    domains: [
      { id: 'fe-arch',  name: '基数・論理・CPU・メモリ・OS', group: '科目A重点', weight: 25, desc: '2進数・誤差・論理回路・CPU性能・キャッシュ・仮想記憶・タスク管理・I/O' },
      { id: 'fe-algo',  name: 'アルゴリズム・データ構造・OOP', group: '科目B重点', weight: 25, desc: '配列・リスト・スタック/キュー・木構造・探索/整列・O記法・コンパイラ・UML' },
      { id: 'fe-tech',  name: 'DB・NW・Web・開発・テスト', group: '科目A重点', weight: 20, desc: '正規化・SQL・排他制御・CIDR・中継機器・JSON・開発モデル・結合度/強度・テスト' },
      { id: 'fe-mgmt',  name: 'PM・ITSM・信頼性・監査', group: 'SG深掘り', weight: 10, desc: 'RASIS・MTBF/MTTR・稼働率・フェール設計・PERT計算・PMBOK・監査意見' },
      { id: 'fe-strat', name: '経営戦略・財務・QC・法務', group: 'FE新規', weight: 12, desc: 'PPM・SWOT・EA・JIT/TCO・B/S・ROE/ROA・決定表・新QC7・PL法' },
      { id: 'fe-sec',   name: 'セキュリティ（SG差分）', group: 'SG差分', weight: 8, desc: 'AH/ESP・コールバック・RPAなどSGからのFE差分・深掘り項目' }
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

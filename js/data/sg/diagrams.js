// 重要概念のオリジナルカラーSVG図解（オフラインPWA・高解像度レスポンシブ対応）
window.IPA_DIAGRAMS = (() => {
  const SVGS = {
    cia: {
      title: '📊 図解：情報セキュリティの3要素（CIA）',
      svg: `<svg viewBox="0 0 420 200" xmlns="http://www.w3.org/2000/svg">
        <rect width="420" height="200" rx="12" fill="#0b1120"/>
        <polygon points="210,24 72,172 348,172" fill="rgba(56,189,248,0.08)" stroke="#38bdf8" stroke-width="2.5"/>
        <circle cx="210" cy="40" r="24" fill="#0284c7"/><text x="210" y="45" text-anchor="middle" fill="#fff" font-size="13" font-weight="800">機密性</text>
        <text x="210" y="14" text-anchor="middle" fill="#7dd3fc" font-size="11">C: 暗号化・アクセス制御</text>
        <circle cx="88" cy="158" r="24" fill="#059669"/><text x="88" y="163" text-anchor="middle" fill="#fff" font-size="13" font-weight="800">完全性</text>
        <text x="88" y="194" text-anchor="middle" fill="#6ee7b7" font-size="11">I: ハッシュ・ディジタル署名</text>
        <circle cx="332" cy="158" r="24" fill="#d97706"/><text x="332" y="163" text-anchor="middle" fill="#fff" font-size="13" font-weight="800">可用性</text>
        <text x="332" y="194" text-anchor="middle" fill="#fcd34d" font-size="11">A: 冗長化・バックアップ</text>
        <text x="210" y="122" text-anchor="middle" fill="#e2e8f0" font-size="12" font-weight="700">バランス維持が重要</text>
        <text x="210" y="140" text-anchor="middle" fill="#94a3b8" font-size="10">（例：認証厳格化→C↑ / A↓）</text>
      </svg>`
    },
    crypto: {
      title: '📊 図解：暗号化 vs ディジタル署名（誰のどの鍵を使う？）',
      svg: `<svg viewBox="0 0 440 215" xmlns="http://www.w3.org/2000/svg">
        <rect width="440" height="215" rx="12" fill="#0b1120"/>
        <text x="16" y="24" fill="#7dd3fc" font-size="12" font-weight="800">① 公開鍵暗号（秘密を送る：機密性）</text>
        <rect x="16" y="34" width="70" height="36" rx="8" fill="#1e293b" stroke="#38bdf8"/><text x="51" y="57" text-anchor="middle" fill="#fff" font-size="11" font-weight="700">送信者 A</text>
        <line x1="86" y1="52" x2="346" y2="52" stroke="#38bdf8" stroke-width="2" marker-end="url(#arr)"/>
        <rect x="115" y="33" width="102" height="38" rx="6" fill="#0c4a6e"/><text x="166" y="49" text-anchor="middle" fill="#bae6fd" font-size="10" font-weight="700">暗号化</text><text x="166" y="63" text-anchor="middle" fill="#fde047" font-size="10" font-weight="800">Bの公開鍵</text>
        <rect x="232" y="33" width="102" height="38" rx="6" fill="#064e3b"/><text x="283" y="49" text-anchor="middle" fill="#a7f3d0" font-size="10" font-weight="700">復号</text><text x="283" y="63" text-anchor="middle" fill="#34d399" font-size="10" font-weight="800">Bの秘密鍵</text>
        <rect x="350" y="34" width="74" height="36" rx="8" fill="#1e293b" stroke="#34d399"/><text x="387" y="57" text-anchor="middle" fill="#fff" font-size="11" font-weight="700">受信者 B</text>

        <line x1="16" y1="92" x2="424" y2="92" stroke="#26344d" stroke-dasharray="4 4"/>
        <text x="16" y="114" fill="#c7d2fe" font-size="12" font-weight="800">② ディジタル署名（改ざん検知・本人証明：完全性/真正性）</text>
        <rect x="16" y="124" width="70" height="36" rx="8" fill="#1e293b" stroke="#818cf8"/><text x="51" y="147" text-anchor="middle" fill="#fff" font-size="11" font-weight="700">送信者 A</text>
        <line x1="86" y1="142" x2="346" y2="142" stroke="#818cf8" stroke-width="2"/>
        <rect x="115" y="123" width="102" height="38" rx="6" fill="#4c1d95"/><text x="166" y="139" text-anchor="middle" fill="#ddd6fe" font-size="10" font-weight="700">署名作成</text><text x="166" y="153" text-anchor="middle" fill="#f9a8d4" font-size="10" font-weight="800">Aの秘密鍵</text>
        <rect x="232" y="123" width="102" height="38" rx="6" fill="#1e3a8a"/><text x="283" y="139" text-anchor="middle" fill="#bfdbfe" font-size="10" font-weight="700">署名検証</text><text x="283" y="153" text-anchor="middle" fill="#7dd3fc" font-size="10" font-weight="800">Aの公開鍵</text>
        <rect x="350" y="124" width="74" height="36" rx="8" fill="#1e293b" stroke="#818cf8"/><text x="387" y="147" text-anchor="middle" fill="#fff" font-size="11" font-weight="700">受信者 B</text>

        <rect x="16" y="176" width="408" height="28" rx="6" fill="rgba(251,191,36,0.12)" stroke="rgba(251,191,36,0.4)"/>
        <text x="220" y="194" text-anchor="middle" fill="#fde047" font-size="11" font-weight="700">ポイント：暗号化＝「相手の鍵」、署名＝「自分の鍵」と向きが逆！</text>
      </svg>`
    },
    dmz: {
      title: '📊 図解：DMZ・FW・WAF・IDS/IPS の多層防御構成',
      svg: `<svg viewBox="0 0 440 205" xmlns="http://www.w3.org/2000/svg">
        <rect width="440" height="205" rx="12" fill="#0b1120"/>
        <rect x="12" y="45" width="72" height="108" rx="10" fill="rgba(248,113,113,0.12)" stroke="#f87171"/>
        <text x="48" y="92" text-anchor="middle" fill="#fca5a5" font-size="11" font-weight="800">外部</text>
        <text x="48" y="110" text-anchor="middle" fill="#fca5a5" font-size="10">インターネット</text>

        <rect x="96" y="64" width="44" height="70" rx="6" fill="#991b1b" stroke="#f87171"/>
        <text x="118" y="94" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">FW</text>
        <text x="118" y="110" text-anchor="middle" fill="#fecaca" font-size="9">IP/Port</text>

        <rect x="152" y="20" width="136" height="162" rx="10" fill="rgba(251,191,36,0.08)" stroke="#fbbf24" stroke-dasharray="5 3"/>
        <text x="220" y="38" text-anchor="middle" fill="#fde047" font-size="11" font-weight="800">DMZ（非武装地帯）</text>
        <rect x="168" y="48" width="104" height="32" rx="6" fill="#1e3a8a" stroke="#38bdf8"/>
        <text x="220" y="68" text-anchor="middle" fill="#fff" font-size="10" font-weight="700">WAF（Web防御）</text>
        <rect x="168" y="90" width="104" height="34" rx="6" fill="#1e293b" stroke="#94a3b8"/>
        <text x="220" y="111" text-anchor="middle" fill="#e2e8f0" font-size="10" font-weight="700">公開Web / Mail</text>
        <rect x="168" y="134" width="104" height="34" rx="6" fill="#312e81" stroke="#818cf8"/>
        <text x="220" y="155" text-anchor="middle" fill="#c7d2fe" font-size="10" font-weight="700">IDS検知 / IPS遮断</text>

        <rect x="300" y="64" width="40" height="70" rx="6" fill="#991b1b" stroke="#f87171"/>
        <text x="320" y="103" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">FW</text>

        <rect x="350" y="45" width="78" height="108" rx="10" fill="rgba(52,211,153,0.12)" stroke="#34d399"/>
        <text x="389" y="82" text-anchor="middle" fill="#6ee7b7" font-size="11" font-weight="800">社内LAN</text>
        <rect x="358" y="94" width="62" height="44" rx="6" fill="#064e3b" stroke="#34d399"/>
        <text x="389" y="114" text-anchor="middle" fill="#fff" font-size="10" font-weight="700">顧客DB</text>
        <text x="389" y="128" text-anchor="middle" fill="#a7f3d0" font-size="9">機密資産</text>
      </svg>`
    },
    handshake: {
      title: '📊 図解：3ウェイハンドシェイク（TCP接続確立）とSYN Flood',
      svg: `<svg viewBox="0 0 420 190" xmlns="http://www.w3.org/2000/svg">
        <rect width="420" height="190" rx="12" fill="#0b1120"/>
        <rect x="32" y="16" width="90" height="30" rx="6" fill="#0284c7"/><text x="77" y="35" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">クライアント</text>
        <rect x="298" y="16" width="90" height="30" rx="6" fill="#4f46e5"/><text x="343" y="35" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">サーバ</text>
        <line x1="77" y1="46" x2="77" y2="154" stroke="#475569" stroke-width="2" stroke-dasharray="4 3"/>
        <line x1="343" y1="46" x2="343" y2="154" stroke="#475569" stroke-width="2" stroke-dasharray="4 3"/>

        <line x1="82" y1="68" x2="336" y2="82" stroke="#38bdf8" stroke-width="2.5"/>
        <polygon points="338,82 328,76 328,87" fill="#38bdf8"/>
        <text x="210" y="68" text-anchor="middle" fill="#7dd3fc" font-size="11" font-weight="800">① SYN（接続要求：話していい？）</text>

        <line x1="338" y1="102" x2="84" y2="116" stroke="#34d399" stroke-width="2.5"/>
        <polygon points="82,116 92,110 92,121" fill="#34d399"/>
        <text x="210" y="102" text-anchor="middle" fill="#6ee7b7" font-size="11" font-weight="800">② SYN + ACK（OK！聞こえてる？）</text>

        <line x1="82" y1="136" x2="336" y2="150" stroke="#fbbf24" stroke-width="2.5"/>
        <polygon points="338,150 328,144 328,155" fill="#fbbf24"/>
        <text x="210" y="136" text-anchor="middle" fill="#fde047" font-size="11" font-weight="800">③ ACK（確認完了！通信スタート）</text>

        <text x="210" y="177" text-anchor="middle" fill="#f87171" font-size="10.5" font-weight="700">※①のSYNだけ大量送りして③を返さない攻撃 ＝ TCP SYN Flood！</text>
      </svg>`
    },
    webatk: {
      title: '📊 図解：SQLi・XSS・CSRF の狙う場所の違い',
      svg: `<svg viewBox="0 0 440 195" xmlns="http://www.w3.org/2000/svg">
        <rect width="440" height="195" rx="12" fill="#0b1120"/>
        <rect x="14" y="20" width="130" height="156" rx="10" fill="#162033" stroke="#38bdf8"/>
        <text x="79" y="42" text-anchor="middle" fill="#38bdf8" font-size="12" font-weight="800">SQLインジェクション</text>
        <text x="79" y="68" text-anchor="middle" fill="#fde047" font-size="10" font-weight="700">標的：データベース</text>
        <text x="79" y="94" text-anchor="middle" fill="#cbd5e1" font-size="10">入力欄にSQL文を注入</text>
        <text x="79" y="112" text-anchor="middle" fill="#cbd5e1" font-size="10">→ 顧客DB窃取・改ざん</text>
        <rect x="24" y="130" width="110" height="32" rx="6" fill="#064e3b"/><text x="79" y="150" text-anchor="middle" fill="#6ee7b7" font-size="10" font-weight="800">対策：プレースホルダ</text>

        <rect x="155" y="20" width="130" height="156" rx="10" fill="#162033" stroke="#f9a8d4"/>
        <text x="220" y="42" text-anchor="middle" fill="#f9a8d4" font-size="12" font-weight="800">XSS</text>
        <text x="220" y="68" text-anchor="middle" fill="#fde047" font-size="10" font-weight="700">標的：利用者のブラウザ</text>
        <text x="220" y="94" text-anchor="middle" fill="#cbd5e1" font-size="10">不正スクリプトを実行</text>
        <text x="220" y="112" text-anchor="middle" fill="#cbd5e1" font-size="10">→ Cookie(セッション)窃取</text>
        <rect x="165" y="130" width="110" height="32" rx="6" fill="#064e3b"/><text x="220" y="150" text-anchor="middle" fill="#6ee7b7" font-size="10" font-weight="800">対策：HTMLエスケープ</text>

        <rect x="296" y="20" width="130" height="156" rx="10" fill="#162033" stroke="#fbbf24"/>
        <text x="361" y="42" text-anchor="middle" fill="#fbbf24" font-size="12" font-weight="800">CSRF</text>
        <text x="361" y="68" text-anchor="middle" fill="#fde047" font-size="10" font-weight="700">標的：ログイン中権限</text>
        <text x="361" y="94" text-anchor="middle" fill="#cbd5e1" font-size="10">罠サイトから勝手に</text>
        <text x="361" y="112" text-anchor="middle" fill="#cbd5e1" font-size="10">送金・PW変更を送信</text>
        <rect x="306" y="130" width="110" height="32" rx="6" fill="#064e3b"/><text x="361" y="150" text-anchor="middle" fill="#6ee7b7" font-size="10" font-weight="800">対策：CSRFトークン</text>
      </svg>`
    },
    mitm: {
      title: '📊 図解：MITM（通信途中）vs MITB（ブラウザ内部）',
      svg: `<svg viewBox="0 0 440 190" xmlns="http://www.w3.org/2000/svg">
        <rect width="440" height="190" rx="12" fill="#0b1120"/>
        <text x="16" y="24" fill="#7dd3fc" font-size="11.5" font-weight="800">MITM（中間者攻撃）：通信経路の途中に割り込む</text>
        <rect x="16" y="34" width="90" height="38" rx="8" fill="#1e293b" stroke="#38bdf8"/><text x="61" y="57" text-anchor="middle" fill="#fff" font-size="11">利用者PC</text>
        <line x1="106" y1="53" x2="174" y2="53" stroke="#f87171" stroke-width="2.5"/>
        <rect x="174" y="34" width="92" height="38" rx="8" fill="#7f1d1d" stroke="#f87171"/><text x="220" y="57" text-anchor="middle" fill="#fecaca" font-size="11" font-weight="800">😈 攻撃者</text>
        <line x1="266" y1="53" x2="334" y2="53" stroke="#f87171" stroke-width="2.5"/>
        <rect x="334" y="34" width="90" height="38" rx="8" fill="#1e293b" stroke="#34d399"/><text x="379" y="57" text-anchor="middle" fill="#fff" font-size="11">銀行サーバ</text>

        <line x1="16" y1="88" x2="424" y2="88" stroke="#26344d" stroke-dasharray="4 4"/>
        <text x="16" y="109" fill="#f9a8d4" font-size="11.5" font-weight="800">MITB（ブラウザ内攻撃）：暗号化前のブラウザ内で改ざん！</text>
        <rect x="16" y="118" width="164" height="52" rx="8" fill="#1e293b" stroke="#f9a8d4"/>
        <text x="64" y="138" text-anchor="middle" fill="#fff" font-size="10.5" font-weight="700">利用者ブラウザ</text>
        <rect x="112" y="126" width="60" height="34" rx="6" fill="#7f1d1d" stroke="#f87171"/><text x="142" y="147" text-anchor="middle" fill="#fecaca" font-size="10" font-weight="800">😈潜伏</text>
        <line x1="180" y1="144" x2="334" y2="144" stroke="#34d399" stroke-width="2.5"/>
        <text x="257" y="137" text-anchor="middle" fill="#6ee7b7" font-size="10">HTTPS暗号化済でも突破!</text>
        <rect x="334" y="125" width="90" height="38" rx="8" fill="#1e293b" stroke="#34d399"/><text x="379" y="148" text-anchor="middle" fill="#fff" font-size="11">銀行サーバ</text>
      </svg>`
    },
    backup: {
      title: '📊 図解：フル・差分・増分バックアップの違い',
      svg: `<svg viewBox="0 0 440 195" xmlns="http://www.w3.org/2000/svg">
        <rect width="440" height="195" rx="12" fill="#0b1120"/>
        <text x="90" y="22" text-anchor="middle" fill="#94a3b8" font-size="10">日(フル)</text>
        <text x="175" y="22" text-anchor="middle" fill="#94a3b8" font-size="10">月</text>
        <text x="260" y="22" text-anchor="middle" fill="#94a3b8" font-size="10">火</text>
        <text x="360" y="22" text-anchor="middle" fill="#94a3b8" font-size="10">復旧に必要</text>

        <text x="12" y="56" fill="#38bdf8" font-size="11" font-weight="800">フル</text>
        <rect x="60" y="36" width="60" height="28" rx="5" fill="#0284c7"/><text x="90" y="54" text-anchor="middle" fill="#fff" font-size="10">全部</text>
        <rect x="145" y="36" width="60" height="28" rx="5" fill="#0284c7"/><text x="175" y="54" text-anchor="middle" fill="#fff" font-size="10">全部</text>
        <rect x="230" y="36" width="60" height="28" rx="5" fill="#0284c7"/><text x="260" y="54" text-anchor="middle" fill="#fff" font-size="10">全部</text>
        <text x="360" y="54" text-anchor="middle" fill="#7dd3fc" font-size="10" font-weight="700">最新1個（最速）</text>

        <text x="12" y="106" fill="#fbbf24" font-size="11" font-weight="800">差分</text>
        <rect x="60" y="86" width="60" height="28" rx="5" fill="#0284c7"/><text x="90" y="104" text-anchor="middle" fill="#fff" font-size="10">フル</text>
        <rect x="145" y="86" width="60" height="28" rx="5" fill="#b45309"/><text x="175" y="104" text-anchor="middle" fill="#fff" font-size="10">月分</text>
        <rect x="230" y="86" width="60" height="28" rx="5" fill="#d97706"/><text x="260" y="104" text-anchor="middle" fill="#fff" font-size="10">月＋火</text>
        <text x="360" y="104" text-anchor="middle" fill="#fde047" font-size="10" font-weight="700">フル＋最新差分(2個)</text>

        <text x="12" y="156" fill="#34d399" font-size="11" font-weight="800">増分</text>
        <rect x="60" y="136" width="60" height="28" rx="5" fill="#0284c7"/><text x="90" y="154" text-anchor="middle" fill="#fff" font-size="10">フル</text>
        <rect x="145" y="136" width="60" height="28" rx="5" fill="#059669"/><text x="175" y="154" text-anchor="middle" fill="#fff" font-size="10">月のみ</text>
        <rect x="230" y="136" width="60" height="28" rx="5" fill="#059669"/><text x="260" y="154" text-anchor="middle" fill="#fff" font-size="10">火のみ</text>
        <text x="360" y="154" text-anchor="middle" fill="#6ee7b7" font-size="10" font-weight="700">フル＋全増分(遅い)</text>

        <text x="220" y="184" text-anchor="middle" fill="#94a3b8" font-size="10">保存時間：増分(最短) ＜ 差分 ＜ フル ／ 復旧時間：フル(最短) ＜ 差分 ＜ 増分</text>
      </svg>`
    },
    risk: {
      title: '📊 図解：リスクアセスメント3段階 → リスク対応4類型',
      svg: `<svg viewBox="0 0 440 190" xmlns="http://www.w3.org/2000/svg">
        <rect width="440" height="190" rx="12" fill="#0b1120"/>
        <rect x="14" y="16" width="278" height="82" rx="10" fill="rgba(56,189,248,0.08)" stroke="#38bdf8" stroke-dasharray="5 3"/>
        <text x="153" y="34" text-anchor="middle" fill="#7dd3fc" font-size="11" font-weight="800">リスクアセスメント（3プロセス）</text>
        <rect x="24" y="46" width="76" height="38" rx="6" fill="#0284c7"/><text x="62" y="69" text-anchor="middle" fill="#fff" font-size="10.5" font-weight="700">①特定</text>
        <text x="108" y="69" text-anchor="middle" fill="#7dd3fc" font-size="14">→</text>
        <rect x="116" y="46" width="76" height="38" rx="6" fill="#0284c7"/><text x="154" y="69" text-anchor="middle" fill="#fff" font-size="10.5" font-weight="700">②分析</text>
        <text x="200" y="69" text-anchor="middle" fill="#7dd3fc" font-size="14">→</text>
        <rect x="208" y="46" width="76" height="38" rx="6" fill="#0284c7"/><text x="246" y="69" text-anchor="middle" fill="#fff" font-size="10.5" font-weight="700">③評価</text>

        <text x="306" y="69" text-anchor="middle" fill="#fbbf24" font-size="16" font-weight="800">→</text>
        <rect x="320" y="34" width="106" height="58" rx="8" fill="#4f46e5" stroke="#818cf8"/>
        <text x="373" y="59" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">リスク対応</text>
        <text x="373" y="77" text-anchor="middle" fill="#c7d2fe" font-size="9.5">※アセスメント外!</text>

        <rect x="14" y="114" width="96" height="60" rx="8" fill="#064e3b" stroke="#34d399"/><text x="62" y="136" text-anchor="middle" fill="#6ee7b7" font-size="11" font-weight="800">低減</text><text x="62" y="156" text-anchor="middle" fill="#d1fae5" font-size="9.5">対策で下げる</text>
        <rect x="119" y="114" width="96" height="60" rx="8" fill="#7f1d1d" stroke="#f87171"/><text x="167" y="136" text-anchor="middle" fill="#fca5a5" font-size="11" font-weight="800">回避</text><text x="167" y="156" text-anchor="middle" fill="#fee2e2" font-size="9.5">活動自体を中止</text>
        <rect x="224" y="114" width="96" height="60" rx="8" fill="#78350f" stroke="#fbbf24"/><text x="272" y="136" text-anchor="middle" fill="#fde047" font-size="11" font-weight="800">移転(共有)</text><text x="272" y="156" text-anchor="middle" fill="#fef3c7" font-size="9.5">保険・外部委託</text>
        <rect x="329" y="114" width="96" height="60" rx="8" fill="#1e293b" stroke="#94a3b8"/><text x="377" y="136" text-anchor="middle" fill="#e2e8f0" font-size="11" font-weight="800">保有(受容)</text><text x="377" y="156" text-anchor="middle" fill="#cbd5e1" font-size="9.5">基準内で受入れ</text>
      </svg>`
    },
    privacy: {
      title: '📊 図解：個人情報 ⊃ 個人データ ⊃ 保有個人データ',
      svg: `<svg viewBox="0 0 420 190" xmlns="http://www.w3.org/2000/svg">
        <rect width="420" height="190" rx="12" fill="#0b1120"/>
        <rect x="18" y="14" width="384" height="162" rx="14" fill="rgba(56,189,248,0.1)" stroke="#38bdf8" stroke-width="2"/>
        <text x="34" y="36" fill="#7dd3fc" font-size="12" font-weight="800">個人情報（生存する個人を識別できる情報全般・名刺メモ含む）</text>
        <rect x="44" y="48" width="332" height="114" rx="12" fill="rgba(129,140,248,0.15)" stroke="#818cf8" stroke-width="2"/>
        <text x="60" y="70" fill="#c7d2fe" font-size="12" font-weight="800">個人データ（検索可能なDB化：安全管理・漏えい報告対象）</text>
        <rect x="74" y="84" width="272" height="64" rx="10" fill="rgba(52,211,153,0.18)" stroke="#34d399" stroke-width="2"/>
        <text x="210" y="110" text-anchor="middle" fill="#6ee7b7" font-size="12.5" font-weight="800">保有個人データ</text>
        <text x="210" y="130" text-anchor="middle" fill="#d1fae5" font-size="10">開示・訂正・利用停止の権限あり（※短期保存も対象！）</text>
      </svg>`
    },
    mailauth: {
      title: '📊 図解：送信ドメイン認証（SPF・DKIM・DMARC）',
      svg: `<svg viewBox="0 0 440 185" xmlns="http://www.w3.org/2000/svg">
        <rect width="440" height="185" rx="12" fill="#0b1120"/>
        <rect x="16" y="24" width="124" height="72" rx="8" fill="#0c4a6e" stroke="#38bdf8"/>
        <text x="78" y="46" text-anchor="middle" fill="#fff" font-size="12" font-weight="800">① SPF</text>
        <text x="78" y="66" text-anchor="middle" fill="#bae6fd" font-size="10">送信元IPアドレスが</text>
        <text x="78" y="82" text-anchor="middle" fill="#bae6fd" font-size="10">DNS登録済か検証</text>

        <text x="152" y="66" text-anchor="middle" fill="#94a3b8" font-size="15" font-weight="800">＋</text>

        <rect x="164" y="24" width="124" height="72" rx="8" fill="#312e81" stroke="#818cf8"/>
        <text x="226" y="46" text-anchor="middle" fill="#fff" font-size="12" font-weight="800">② DKIM</text>
        <text x="226" y="66" text-anchor="middle" fill="#c7d2fe" font-size="10">メールのディジタル署名</text>
        <text x="226" y="82" text-anchor="middle" fill="#c7d2fe" font-size="10">をDNS公開鍵で検証</text>

        <text x="300" y="66" text-anchor="middle" fill="#fbbf24" font-size="15" font-weight="800">→</text>

        <rect x="312" y="24" width="112" height="72" rx="8" fill="#064e3b" stroke="#34d399"/>
        <text x="368" y="46" text-anchor="middle" fill="#fff" font-size="12" font-weight="800">③ DMARC</text>
        <text x="368" y="66" text-anchor="middle" fill="#a7f3d0" font-size="10">失敗時の扱い指定</text>
        <text x="368" y="82" text-anchor="middle" fill="#a7f3d0" font-size="10">隔離/拒否＋報告</text>

        <rect x="16" y="114" width="408" height="52" rx="8" fill="#162033" stroke="#26344d"/>
        <text x="220" y="136" text-anchor="middle" fill="#fde047" font-size="11" font-weight="700">3つは競合ではなく「SPF＋DKIM の上に DMARC を載せる」連携！</text>
        <text x="220" y="154" text-anchor="middle" fill="#94a3b8" font-size="10">※メール本文の暗号化は S/MIME、25番スパム送信規制は OP25B</text>
      </svg>`
    },
    cloud: {
      title: '📊 図解：クラウド責任共有モデル（誰がどこを守るか）',
      svg: `<svg viewBox="0 0 440 195" xmlns="http://www.w3.org/2000/svg">
        <rect width="440" height="195" rx="12" fill="#0b1120"/>
        <text x="130" y="22" text-anchor="middle" fill="#94a3b8" font-size="10.5" font-weight="700">オンプレ</text>
        <text x="210" y="22" text-anchor="middle" fill="#94a3b8" font-size="10.5" font-weight="700">IaaS</text>
        <text x="290" y="22" text-anchor="middle" fill="#94a3b8" font-size="10.5" font-weight="700">PaaS</text>
        <text x="370" y="22" text-anchor="middle" fill="#94a3b8" font-size="10.5" font-weight="700">SaaS</text>

        <text x="14" y="48" fill="#e2e8f0" font-size="10">データ・ID権限</text>
        <text x="14" y="80" fill="#e2e8f0" font-size="10">アプリ本体</text>
        <text x="14" y="112" fill="#e2e8f0" font-size="10">OS・MWパッチ</text>
        <text x="14" y="144" fill="#e2e8f0" font-size="10">物理・基盤</text>

        <!-- オンプレ: 全部利用者 -->
        <rect x="98" y="32" width="64" height="24" rx="4" fill="#0284c7"/>
        <rect x="98" y="64" width="64" height="24" rx="4" fill="#0284c7"/>
        <rect x="98" y="96" width="64" height="24" rx="4" fill="#0284c7"/>
        <rect x="98" y="128" width="64" height="24" rx="4" fill="#0284c7"/>
        <!-- IaaS -->
        <rect x="178" y="32" width="64" height="24" rx="4" fill="#0284c7"/>
        <rect x="178" y="64" width="64" height="24" rx="4" fill="#0284c7"/>
        <rect x="178" y="96" width="64" height="24" rx="4" fill="#0284c7"/>
        <rect x="178" y="128" width="64" height="24" rx="4" fill="#334155"/>
        <!-- PaaS -->
        <rect x="258" y="32" width="64" height="24" rx="4" fill="#0284c7"/>
        <rect x="258" y="64" width="64" height="24" rx="4" fill="#0284c7"/>
        <rect x="258" y="96" width="64" height="24" rx="4" fill="#334155"/>
        <rect x="258" y="128" width="64" height="24" rx="4" fill="#334155"/>
        <!-- SaaS -->
        <rect x="338" y="32" width="64" height="24" rx="4" fill="#0284c7"/>
        <rect x="338" y="64" width="64" height="24" rx="4" fill="#334155"/>
        <rect x="338" y="96" width="64" height="24" rx="4" fill="#334155"/>
        <rect x="338" y="128" width="64" height="24" rx="4" fill="#334155"/>

        <rect x="100" y="166" width="14" height="12" rx="3" fill="#0284c7"/><text x="120" y="176" fill="#7dd3fc" font-size="10.5" font-weight="700">利用者責任（SaaSでもデータ・IDは常に自社責任！）</text>
      </svg>`
    },
    evm: {
      title: '📊 図解：EVM（PV・EV・AC）の読み方（赤字＆遅延パターン）',
      svg: `<svg viewBox="0 0 420 190" xmlns="http://www.w3.org/2000/svg">
        <rect width="420" height="190" rx="12" fill="#0b1120"/>
        <line x1="48" y1="150" x2="392" y2="150" stroke="#64748b" stroke-width="2"/>
        <line x1="48" y1="22" x2="48" y2="150" stroke="#64748b" stroke-width="2"/>
        <text x="20" y="32" fill="#94a3b8" font-size="10">金額</text>
        <text x="372" y="166" fill="#94a3b8" font-size="10">時間</text>
        <line x1="220" y1="28" x2="220" y2="150" stroke="#475569" stroke-dasharray="4 3"/>
        <text x="220" y="166" text-anchor="middle" fill="#cbd5e1" font-size="10">現在時点</text>

        <!-- PV (予定) -->
        <polyline points="48,150 220,86 376,30" fill="none" stroke="#38bdf8" stroke-width="2.5"/>
        <text x="360" y="26" fill="#7dd3fc" font-size="10.5" font-weight="800">PV(計画)</text>
        <!-- AC (実費) -->
        <polyline points="48,150 220,68" fill="none" stroke="#f87171" stroke-width="3"/>
        <circle cx="220" cy="68" r="4" fill="#f87171"/>
        <text x="232" y="68" fill="#fca5a5" font-size="10.5" font-weight="800">AC(実費高い!)</text>
        <!-- EV (出来高) -->
        <polyline points="48,150 220,112" fill="none" stroke="#34d399" stroke-width="3"/>
        <circle cx="220" cy="112" r="4" fill="#34d399"/>
        <text x="232" y="116" fill="#6ee7b7" font-size="10.5" font-weight="800">EV(出来高不足)</text>

        <text x="210" y="183" text-anchor="middle" fill="#fde047" font-size="10.5" font-weight="700">SPI = EV÷PV &lt; 1 (遅延) ／ CPI = EV÷AC &lt; 1 (コスト超過)</text>
      </svg>`
    },
    threelines: {
      title: '📊 図解：内部統制の3ラインモデル',
      svg: `<svg viewBox="0 0 440 175" xmlns="http://www.w3.org/2000/svg">
        <rect width="440" height="175" rx="12" fill="#0b1120"/>
        <rect x="130" y="14" width="180" height="32" rx="8" fill="#4f46e5"/><text x="220" y="34" text-anchor="middle" fill="#fff" font-size="11.5" font-weight="800">取締役会・経営陣（ガバナンス）</text>
        <line x1="80" y1="70" x2="220" y2="46" stroke="#64748b" stroke-width="1.5"/>
        <line x1="220" y1="70" x2="220" y2="46" stroke="#64748b" stroke-width="1.5"/>
        <line x1="360" y1="70" x2="220" y2="46" stroke="#34d399" stroke-width="2"/>

        <rect x="14" y="70" width="130" height="86" rx="10" fill="#162033" stroke="#38bdf8"/>
        <text x="79" y="92" text-anchor="middle" fill="#7dd3fc" font-size="11.5" font-weight="800">第1線（現場）</text>
        <text x="79" y="114" text-anchor="middle" fill="#cbd5e1" font-size="10">事業部門・工場・開発</text>
        <text x="79" y="132" text-anchor="middle" fill="#94a3b8" font-size="9.5">リスクの一次責任者</text>

        <rect x="155" y="70" width="130" height="86" rx="10" fill="#162033" stroke="#fbbf24"/>
        <text x="220" y="92" text-anchor="middle" fill="#fde047" font-size="11.5" font-weight="800">第2線（管理）</text>
        <text x="220" y="114" text-anchor="middle" fill="#cbd5e1" font-size="10">セキュリティ推進・法務</text>
        <text x="220" y="132" text-anchor="middle" fill="#94a3b8" font-size="9.5">ルール整備・支援・牽制</text>

        <rect x="296" y="70" width="130" height="86" rx="10" fill="#064e3b" stroke="#34d399"/>
        <text x="361" y="92" text-anchor="middle" fill="#6ee7b7" font-size="11.5" font-weight="800">第3線（内部監査）</text>
        <text x="361" y="114" text-anchor="middle" fill="#d1fae5" font-size="10">独立した監査部門</text>
        <text x="361" y="132" text-anchor="middle" fill="#a7f3d0" font-size="9.5">客観的保証と改善勧告</text>
      </svg>`
    }
  };

  // カードID → 表示する図解キーのマッピング
  const MAP = {
    t001: 'cia', t002: 'cia',
    t010: 'crypto', t011: 'crypto', t012: 'crypto', t057: 'crypto',
    t031: 'dmz', t032: 'dmz', t033: 'dmz', t034: 'dmz', t378: 'dmz', t379: 'dmz',
    t169: 'handshake', t212: 'handshake', t136: 'handshake',
    t036: 'webatk', t037: 'webatk', t038: 'webatk',
    t156: 'mitm', t157: 'mitm', t121: 'mitm',
    t060: 'backup', t270: 'backup', t109: 'backup',
    t019: 'risk', t020: 'risk', t100: 'risk', t114: 'risk',
    t045: 'privacy', t046: 'privacy', t111: 'privacy',
    t039: 'mailauth', t170: 'mailauth', t139: 'mailauth', t375: 'mailauth', t376: 'mailauth', t377: 'mailauth',
    t064: 'cloud', t141: 'cloud', t304: 'cloud',
    am_t04: 'evm', am_t11: 'threelines', t070: 'threelines'
  };

  function getForCard(cardId) {
    const key = MAP[cardId];
    return key ? SVGS[key] : null;
  }

  return { getForCard, SVGS, MAP };
})();

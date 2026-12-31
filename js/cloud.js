// Supabase クラウド同期モジュール（IRON LOG / 葉隠 / Morning Reader と安全に共用）
// user_settings.settings._ipaMaster にのみ読み書きし、他アプリの設定を一切壊さない
window.IPACloud = (() => {
  const SUPABASE_URL = 'https://jjddhfflpcvmlhmnhrlq.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_fULP1VFDkZNcEH9JT5dCiQ__PflVm2m';

  let client = null;
  let currentUser = null;
  let lastSyncedAt = null;
  let onStatusChangeCb = null;

  function notify(status, event) {
    if (typeof onStatusChangeCb === 'function') {
      onStatusChangeCb({ status, event, user: currentUser, lastSyncedAt });
    }
  }

  function init(onStatusChange) {
    onStatusChangeCb = onStatusChange || null;
    if (!window.supabase || typeof window.supabase.createClient !== 'function') {
      notify('offline', 'OFFLINE');
      return false;
    }

    client = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

    client.auth.onAuthStateChange((event, session) => {
      currentUser = session?.user || null;
      notify(currentUser ? 'signed_in' : 'signed_out', event);
    });

    client.auth
      .getSession()
      .then(({ data }) => {
        currentUser = data?.session?.user || null;
        notify(currentUser ? 'signed_in' : 'signed_out', 'INITIAL_SESSION');
      })
      .catch(() => {
        notify('offline', 'SESSION_ERROR');
      });

    return true;
  }

  function getUser() {
    return currentUser;
  }

  function getLastSyncedAt() {
    return lastSyncedAt;
  }

  async function signIn(email, password) {
    if (!client) throw new Error('オフラインのため接続できません');
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error) throw error;
    currentUser = data?.user || null;
    notify('signed_in', 'SIGNED_IN');
    return data;
  }

  async function signOut() {
    if (!client) return;
    const { error } = await client.auth.signOut();
    if (error) throw error;
    currentUser = null;
    lastSyncedAt = null;
    notify('signed_out', 'SIGNED_OUT');
  }

  async function pull() {
    if (!client || !currentUser) return null;
    notify('syncing', 'PULLING');

    const { data, error } = await client
      .from('user_settings')
      .select('settings')
      .eq('user_id', currentUser.id)
      .maybeSingle();

    if (error) {
      notify('signed_in', 'PULL_ERROR');
      throw error;
    }

    const raw = data && data.settings && typeof data.settings === 'object' ? data.settings : {};
    const remote = raw._ipaMaster && typeof raw._ipaMaster === 'object' ? raw._ipaMaster : null;

    lastSyncedAt = new Date();
    notify('signed_in', 'SYNCED');
    return remote;
  }

  async function push(appState) {
    if (!client || !currentUser) return false;
    notify('syncing', 'SAVING');

    // 既存の他アプリデータ（Morning Reader / 葉隠 / IRON LOG）を壊さないよう安全にマージ
    const { data: existingRow, error: readErr } = await client
      .from('user_settings')
      .select('settings')
      .eq('user_id', currentUser.id)
      .maybeSingle();

    if (readErr) {
      notify('signed_in', 'SAVE_ERROR');
      throw readErr;
    }

    const base =
      existingRow && existingRow.settings && typeof existingRow.settings === 'object'
        ? { ...existingRow.settings }
        : {};

    base._ipaMaster = {
      ...appState,
      updatedAt: new Date().toISOString()
    };

    const { error: upsertErr } = await client
      .from('user_settings')
      .upsert(
        {
          user_id: currentUser.id,
          settings: base,
          updated_at: new Date().toISOString()
        },
        { onConflict: 'user_id' }
      );

    if (upsertErr) {
      notify('signed_in', 'SAVE_ERROR');
      throw upsertErr;
    }

    lastSyncedAt = new Date();
    notify('signed_in', 'SYNCED');
    return true;
  }

  async function askCardAI(payload) {
    if (!client) throw new Error('オフラインのためAIに接続できません');
    if (!currentUser) throw new Error('右上の「同期」からログインするとAIに質問できます');

    const { data, error } = await client.functions.invoke('ask-card-ai', {
      body: payload
    });

    if (error) {
      let msg = error.message || 'AI呼び出しに失敗しました';
      if (error.context && typeof error.context.json === 'function') {
        try {
          const errBody = await error.context.json();
          if (errBody && errBody.error) msg = errBody.error;
        } catch {}
      }
      if (msg.includes('Failed to send a request') || msg.includes('404')) {
        msg = 'Supabase Edge Function（ask-card-ai）がまだ未設定です。セットアップ手順に沿ってデプロイしてください。';
      }
      throw new Error(msg);
    }

    let parsed = data;
    if (typeof parsed === 'string') {
      try {
        parsed = JSON.parse(parsed);
      } catch {}
    }

    if (parsed && parsed.error) {
      throw new Error(parsed.error);
    }
    if (!parsed || !parsed.answer) {
      const preview = typeof data === 'string' ? data.slice(0, 120) : JSON.stringify(data || null).slice(0, 120);
      throw new Error(`AIから回答を取得できませんでした（応答: ${preview}）`);
    }
    return parsed;
  }

  return {
    init,
    getUser,
    getLastSyncedAt,
    signIn,
    signOut,
    pull,
    push,
    askCardAI
  };
})();

// Supabase 클라이언트와 로그인 관련 공통 함수
// 먼저 불러와야 하는 것: supabase-js (CDN), js/config.js

(function () {
  const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } = window.APP_CONFIG || {};
  const notConfigured =
    !SUPABASE_URL || SUPABASE_URL.includes("YOUR-PROJECT-ID") ||
    !SUPABASE_PUBLISHABLE_KEY || SUPABASE_PUBLISHABLE_KEY.includes("YOUR_KEY");

  window.APP = {
    notConfigured,
    db: notConfigured ? null : window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY),

    // 로그인 안 했으면 첫 화면(로그인)으로 보낸다. pages/ 안에서 호출한다.
    async requireLogin() {
      if (!this.db) {
        location.href = "../index.html";
        return null;
      }
      const { data } = await this.db.auth.getSession();
      if (!data.session) {
        location.href = "../index.html";
        return null;
      }
      return data.session.user;
    },

    async logout() {
      if (this.db) await this.db.auth.signOut();
      location.href = "../index.html";
    },
  };
})();

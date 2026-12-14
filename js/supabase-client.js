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

    // Supabase 로그인·가입 오류를 쉬운 말로 바꾼다
    authErrorMessage(error) {
      const code = error.code || "";
      const msg = (error.message || "").toLowerCase();
      if (code === "email_not_confirmed" || msg.includes("not confirmed")) {
        return "아직 메일 인증을 하지 않았어요. 받은 메일의 인증 링크를 먼저 눌러 주세요.";
      }
      if (code === "invalid_credentials" || msg.includes("invalid login")) {
        return "이메일 또는 비밀번호가 맞지 않아요.";
      }
      if (code.startsWith("captcha") || msg.includes("captcha")) {
        return "사람 확인이 실패했어요. 확인 칸을 다시 체크해 주세요.";
      }
      if (code === "user_already_exists" || msg.includes("already registered")) {
        return "이미 가입된 이메일이에요. 로그인해 주세요.";
      }
      if (code === "weak_password" || msg.includes("password")) {
        return "비밀번호가 너무 약해요. 영문과 숫자를 섞어 8자 이상으로 정해 주세요.";
      }
      if (code === "signup_disabled" || msg.includes("signups not allowed")) {
        return "지금은 회원가입을 받지 않고 있어요.";
      }
      if (code === "over_email_send_rate_limit" || msg.includes("rate limit")) {
        return "메일을 너무 자주 보냈어요. 잠시 후 다시 시도해 주세요.";
      }
      return "문제가 생겼어요. 잠시 후 다시 시도해 주세요.";
    },

    // 카카오·네이버 로그인에서 돌아올 때 주소에 붙은 error 를 쉬운 말로 바꾼다
    oauthErrorMessage(params) {
      const error = params.get("error") || "";
      const detail = (params.get("error_description") || "").toLowerCase();
      if (error === "access_denied" || detail.includes("cancel") || detail.includes("denied")) {
        return "간편 로그인을 취소했어요. 다시 하려면 버튼을 눌러 주세요.";
      }
      if (detail.includes("email")) {
        return "로그인한 계정에서 이메일을 받지 못했어요. 운영자에게 알려 주세요.";
      }
      if (detail.includes("signup") || detail.includes("signups not allowed")) {
        return "지금은 회원가입을 받지 않고 있어요.";
      }
      return `간편 로그인에 실패했어요. 잠시 후 다시 시도해 주세요. (${error})`;
    },
  };
})();

// Cloudflare Turnstile (사람 확인 = 봇 방지). config.js 의 TURNSTILE_SITE_KEY 가 비어 있으면 아무것도 하지 않는다.
// 확인 토큰은 한 번만 쓸 수 있어서, 로그인·가입을 시도한 뒤에는 reset() 으로 새로 받는다.
window.Captcha = {
  enabled: Boolean(window.APP_CONFIG && window.APP_CONFIG.TURNSTILE_SITE_KEY),
  token: null,
  widgetId: null,

  mount(container) {
    if (this.enabled && !window.turnstile) this.enabled = false; // 스크립트를 못 불러오면 사람 확인 없이 시도한다
    if (!this.enabled) {
      container.hidden = true;
      return;
    }
    this.widgetId = window.turnstile.render(container, {
      sitekey: window.APP_CONFIG.TURNSTILE_SITE_KEY,
      language: "ko",
      callback: (token) => { this.token = token; },
      "expired-callback": () => { this.token = null; },
      "error-callback": () => { this.token = null; },
    });
  },

  // 사람 확인이 필요한데 아직 안 했으면 true
  missing() {
    return this.enabled && !this.token;
  },

  options() {
    return this.token ? { captchaToken: this.token } : {};
  },

  reset() {
    this.token = null;
    if (this.enabled && window.turnstile && this.widgetId !== null) window.turnstile.reset(this.widgetId);
  },
};

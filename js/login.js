// 로그인 화면 (pages/login.html)
(async function () {
  const form = document.getElementById("login-form");
  const errorBox = document.getElementById("login-error");
  const button = form.querySelector("button");

  if (APP.notConfigured) {
    document.getElementById("config-notice").hidden = false;
    button.disabled = true;
    return;
  }

  // 이미 로그인돼 있으면 바로 캐릭터 목록으로
  // (인증 메일 링크나 카카오·네이버 로그인에서 돌아온 경우도 여기서 로그인된다)
  const { data } = await APP.db.auth.getSession();
  if (data.session) {
    location.href = "characters.html";
    return;
  }

  // 카카오·네이버 로그인에 실패하거나 취소하고 돌아오면 주소에 error 가 붙어 온다
  const returned = new URLSearchParams(location.search + "&" + location.hash.slice(1));
  if (returned.get("error")) {
    errorBox.textContent = APP.oauthErrorMessage(returned);
    history.replaceState(null, "", location.pathname);
  }

  Captcha.mount(document.getElementById("captcha"));
  setupSocialLogin();

  // 간편 로그인 버튼: 누르면 카카오/네이버 로그인 화면으로 갔다가 이 화면으로 돌아온다
  function setupSocialLogin() {
    const PROVIDERS = { kakao: "kakao", naver: "custom:naver" }; // Supabase 에 등록한 이름
    const enabled = (APP_CONFIG.SOCIAL_LOGIN || []).filter((name) => PROVIDERS[name]);
    if (enabled.length === 0) return;
    document.getElementById("social").hidden = false;

    // 파일을 더블클릭해서 연 경우(file://)에는 돌아올 수 없으니 GitHub 사이트로 돌아오게 한다
    const redirectTo = location.protocol.startsWith("http")
      ? location.origin + location.pathname
      : APP_CONFIG.SITE_URL + "pages/login.html";

    for (const name of enabled) {
      const socialButton = document.querySelector(`[data-provider="${name}"]`);
      socialButton.hidden = false;
      // 카카오·네이버 화면에서 '뒤로'로 돌아오면 버튼을 다시 누를 수 있게
      window.addEventListener("pageshow", () => { socialButton.disabled = false; });
      socialButton.addEventListener("click", async () => {
        errorBox.textContent = "";
        socialButton.disabled = true;
        const { error } = await APP.db.auth.signInWithOAuth({
          provider: PROVIDERS[name],
          options: { redirectTo },
        });
        if (error) {
          errorBox.textContent = APP.authErrorMessage(error);
          socialButton.disabled = false;
        }
      });
    }
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    errorBox.textContent = "";
    const email = form.email.value.trim();
    const password = form.password.value;
    if (!email || !password) {
      errorBox.textContent = "이메일과 비밀번호를 입력해 주세요.";
      return;
    }
    if (Captcha.missing()) {
      errorBox.textContent = "아래 '사람 확인'을 먼저 체크해 주세요.";
      return;
    }

    button.disabled = true;
    button.textContent = "확인 중…";
    const { error } = await APP.db.auth.signInWithPassword({
      email,
      password,
      options: Captcha.options(),
    });
    if (error) {
      errorBox.textContent = APP.authErrorMessage(error);
      Captcha.reset();
      button.disabled = false;
      button.textContent = "들어가기";
      return;
    }
    location.href = "characters.html";
  });
})();

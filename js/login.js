// 첫 화면: 로그인
(async function () {
  const form = document.getElementById("login-form");
  const errorBox = document.getElementById("login-error");
  const button = form.querySelector("button");

  if (APP.notConfigured) {
    document.getElementById("config-notice").hidden = false;
    button.disabled = true;
    return;
  }

  // 이미 로그인돼 있으면 바로 캐릭터 목록으로 (인증 메일 링크로 돌아온 경우도 여기서 로그인된다)
  const { data } = await APP.db.auth.getSession();
  if (data.session) {
    location.href = "pages/characters.html";
    return;
  }

  Captcha.mount(document.getElementById("captcha"));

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
    location.href = "pages/characters.html";
  });
})();

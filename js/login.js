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

  // 이미 로그인돼 있으면 바로 캐릭터 목록으로
  const { data } = await APP.db.auth.getSession();
  if (data.session) {
    location.href = "pages/characters.html";
    return;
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

    button.disabled = true;
    button.textContent = "확인 중…";
    const { error } = await APP.db.auth.signInWithPassword({ email, password });
    if (error) {
      errorBox.textContent = "이메일 또는 비밀번호가 맞지 않아요.";
      button.disabled = false;
      button.textContent = "들어가기";
      return;
    }
    location.href = "pages/characters.html";
  });
})();

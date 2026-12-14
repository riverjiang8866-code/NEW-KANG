// 회원가입: 이메일 + 비밀번호 → 인증 메일 → 링크를 누르면 로그인
(async function () {
  const form = document.getElementById("signup-form");
  const errorBox = document.getElementById("signup-error");
  const button = form.querySelector('button[type="submit"]');

  if (APP.notConfigured) {
    errorBox.textContent = "아직 Supabase가 연결되지 않았어요.";
    button.disabled = true;
    return;
  }

  const { data } = await APP.db.auth.getSession();
  if (data.session) {
    location.href = "characters.html";
    return;
  }

  Captcha.mount(document.getElementById("captcha"));

  function checkForm() {
    const email = form.email.value.trim();
    const password = form.password.value;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "이메일 주소를 확인해 주세요.";
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      return "비밀번호는 영문과 숫자를 섞어 8자 이상으로 정해 주세요.";
    }
    if (password !== form.password2.value) return "비밀번호 확인이 일치하지 않아요.";
    if (!form.agree.checked) return "'위 내용을 확인했어요'에 체크해 주세요.";
    if (Captcha.missing()) return "아래 '사람 확인'을 먼저 체크해 주세요.";
    return "";
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const problem = checkForm();
    errorBox.textContent = problem;
    if (problem) return;

    const email = form.email.value.trim();
    button.disabled = true;
    button.textContent = "가입하는 중…";

    const { data: result, error } = await APP.db.auth.signUp({
      email,
      password: form.password.value,
      options: {
        ...Captcha.options(),
        // 인증 메일의 링크를 누르면 돌아올 곳 (로그인 화면 → 자동으로 캐릭터 목록)
        emailRedirectTo: APP_CONFIG.SITE_URL ? APP_CONFIG.SITE_URL + "pages/login.html" : undefined,
      },
    });

    Captcha.reset();
    button.disabled = false;
    button.textContent = "가입하기";

    if (error) {
      errorBox.textContent = APP.authErrorMessage(error);
      return;
    }
    // 이미 가입된 이메일이면 Supabase는 오류 대신 빈 identities 를 돌려준다 (가입 여부를 숨기기 위해)
    if (result.user && Array.isArray(result.user.identities) && result.user.identities.length === 0) {
      errorBox.textContent = "이미 가입된 이메일이에요. 로그인해 주세요.";
      return;
    }

    form.hidden = true;
    document.getElementById("done-email").textContent = email;
    document.getElementById("signup-done").hidden = false;
  });
})();

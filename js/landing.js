// 첫 화면 (index.html): 서비스 소개
// 캐릭터 카드는 js/characters-data.js 를 보고 만든다. 아래 SAMPLES 는 카드에 보여 줄 대화 예시.

(function () {
  const SAMPLES = {
    mingming: [
      ["me", "오늘 회의에서 내 의견이 그냥 묻혔어"],
      ["them", "맞긴 해, 그러면 김빠지지. 어떤 의견이었는지 말해 줄래? 다음엔 어떻게 꺼내면 좋을지 같이 정리해 보자."],
    ],
    xiaolin: [
      ["me", "我昨天去了咖啡店"],
      ["them", "不错！你点了什么？\nBúcuò! Nǐ diǎnle shénme?\n좋아! 뭐 주문했어?"],
    ],
    interviewer: [
      ["them", "지원 동기를 말씀해 주시겠어요?"],
      ["me", "고객 데이터를 다루는 일을 더 깊이 해 보고 싶어서…"],
      ["them", "그 경험 중 가장 어려웠던 순간은 언제였나요?"],
    ],
  };

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  // 캐릭터 카드: 위는 캐릭터 색의 색면(대화 예시), 아래는 이름과 소개
  const box = document.getElementById("lp-characters");
  for (const c of window.CHARACTERS.filter((c) => c.ready)) {
    const card = el("article", "lp-card");
    card.style.setProperty("--c", c.color);

    const field = el("div", "lp-card-field");
    field.append(el("span", "lp-card-emoji", c.emoji));
    const sample = el("div", "lp-sample");
    sample.setAttribute("aria-label", `${c.name} 대화 예시`);
    for (const [who, text] of SAMPLES[c.id] || []) {
      sample.append(el("p", `lp-bubble from-${who}`, text));
    }
    field.append(sample);
    card.append(field);

    const meta = el("div", "lp-card-meta");
    meta.append(el("p", "lp-card-type", `${c.mode === "talk" ? "대화" : "연습"} · ${c.type}`));
    meta.append(el("h3", "lp-card-name", c.name));
    meta.append(el("p", "lp-card-intro", c.intro));
    card.append(meta);
    box.append(card);
  }

  // 스크롤하면 위쪽 바에 배경을 깔아 글씨가 잘 보이게
  const top = document.getElementById("lp-top");
  const onScroll = () => top.classList.toggle("is-scrolled", window.scrollY > 24);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // 이미 로그인돼 있으면 '가입·로그인' 대신 '대화하러 가기'를 보여 준다
  if (APP.db) {
    APP.db.auth.getSession().then(({ data }) => {
      if (!data.session) return;
      document.querySelectorAll('[data-auth="out"]').forEach((node) => { node.hidden = true; });
      document.querySelectorAll('[data-auth="in"]').forEach((node) => { node.hidden = false; });
    });
  }
})();

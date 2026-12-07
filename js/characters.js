// 캐릭터 목록 화면
(async function () {
  const user = await APP.requireLogin();
  if (!user) return;

  document.getElementById("logout").addEventListener("click", () => APP.logout());

  function card(c) {
    const el = document.createElement(c.ready ? "a" : "div");
    el.className = "card" + (c.ready ? "" : " is-locked");
    el.style.setProperty("--c", c.color);
    if (c.ready) el.href = `chat.html?c=${encodeURIComponent(c.id)}`;
    el.innerHTML = `
      <span class="avatar" aria-hidden="true">${c.emoji}</span>
      <span class="card-body">
        <span class="card-type">${c.type}</span>
        <strong class="card-name">${c.name}</strong>
        <span class="card-intro">${c.intro}</span>
      </span>
      <span class="card-go">${c.ready ? "대화하기 →" : c.readyNote}</span>
    `;
    return el;
  }

  for (const c of CHARACTERS) {
    const box = document.getElementById(c.mode === "talk" ? "talk-cards" : "practice-cards");
    box.appendChild(card(c));
  }
})();

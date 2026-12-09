// 채팅방 화면
(async function () {
  const user = await APP.requireLogin();
  if (!user) return;

  const characterId = new URLSearchParams(location.search).get("c");
  const character = findCharacter(characterId);
  if (!character || !character.ready) {
    location.href = "characters.html";
    return;
  }

  const log = document.getElementById("chat-log");
  const form = document.getElementById("composer");
  const input = document.getElementById("input");
  const sendButton = document.getElementById("send");

  // 머리말
  document.title = `${character.name} · 말벗`;
  document.body.style.setProperty("--c", character.color);
  document.getElementById("chat-avatar").textContent = character.emoji;
  document.getElementById("chat-name").textContent = character.name;
  document.getElementById("chat-intro").textContent = character.type;

  const SCENE_PREFIX = "상황극: ";

  function el(tag, className, text, lang) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text; // 글자를 그대로 보여 주고 HTML로 해석하지 않는다
    if (lang) node.lang = lang;
    return node;
  }

  // 중국어 회화 대답: 1줄 중국어 / 2줄 병음 / 3줄 한국어 해석 / (✏️ 피드백)
  // 형식이 다르게 오면 그냥 글자 그대로 보여 준다.
  function fillChinese(bubble, text) {
    const lines = text.split("\n").map((s) => s.trim()).filter(Boolean);
    const fbAt = lines.findIndex((l) => l.startsWith("✏️"));
    const main = fbAt === -1 ? lines : lines.slice(0, fbAt);
    const feedback = fbAt === -1 ? [] : lines.slice(fbAt);
    if (main.length !== 3) {
      bubble.textContent = text;
      return;
    }
    bubble.classList.add("zh");
    bubble.append(
      el("span", "zh-hanzi", main[0], "zh-Hans"),
      el("span", "zh-pinyin", main[1], "zh-Latn"),
      el("span", "zh-ko", main[2], "ko"),
    );
    if (feedback.length) {
      bubble.append(el("span", "zh-feedback", feedback.join("\n")));
    }
  }

  // 말풍선 그리기
  function addBubble(role, text, extraClass = "") {
    // 상황극 시작 메시지는 말풍선 대신 가운데 안내 줄로 보여 준다
    if (role === "user" && text.startsWith(SCENE_PREFIX)) {
      const note = el("p", "scene-note", `🎬 ${text}`);
      log.appendChild(note);
      log.scrollTop = log.scrollHeight;
      return note;
    }

    const row = el("div", `msg ${role === "user" ? "from-me" : "from-them"} ${extraClass}`.trim());
    if (role !== "user") {
      const avatar = el("span", "avatar tiny", character.emoji);
      avatar.setAttribute("aria-hidden", "true");
      row.appendChild(avatar);
    }
    const bubble = el("div", "bubble");
    if (role !== "user" && character.format === "zh" && !extraClass) {
      fillChinese(bubble, text);
    } else {
      bubble.textContent = text;
    }
    row.appendChild(bubble);
    log.appendChild(row);
    log.scrollTop = log.scrollHeight;
    return row;
  }

  // 연습 모드: 처음 시작할 때 상황 고르기 버튼
  function showScenes() {
    if (!character.scenes) return;
    const box = el("div", "scenes");
    box.appendChild(el("p", "scenes-title", "어떤 상황으로 연습할까요? 그냥 바로 말을 걸어도 돼요."));
    const list = el("div", "scenes-list");
    for (const scene of character.scenes) {
      const button = el("button", "scene-chip", scene);
      button.type = "button";
      button.addEventListener("click", () => {
        input.value = SCENE_PREFIX + scene;
        send();
      });
      list.appendChild(button);
    }
    box.appendChild(list);
    log.appendChild(box);
    log.scrollTop = log.scrollHeight;
  }

  function hideScenes() {
    log.querySelectorAll(".scenes").forEach((n) => n.remove());
  }

  function addTyping() {
    const row = addBubble("assistant", "", "is-typing");
    row.querySelector(".bubble").innerHTML = "<span></span><span></span><span></span>";
    row.querySelector(".bubble").setAttribute("aria-label", `${character.name} 입력 중`);
    return row;
  }

  // 지난 대화 불러오기
  async function loadHistory() {
    const { data: convo } = await APP.db
      .from("conversations")
      .select("id")
      .eq("character_id", character.id)
      .maybeSingle();

    let rows = [];
    if (convo) {
      const { data, error } = await APP.db
        .from("messages")
        .select("role, text")
        .eq("conversation_id", convo.id)
        .order("id", { ascending: true });
      if (error) addBubble("assistant", "지난 대화를 불러오지 못했어요.", "is-error");
      rows = data || [];
    }

    if (rows.length === 0) {
      if (character.greeting) addBubble("assistant", character.greeting);
      showScenes();
    }
    rows.forEach((m) => addBubble(m.role, m.text));
  }

  // 서버 함수에서 온 오류 메시지 꺼내기
  async function readError(error) {
    try {
      const body = await error.context.json();
      if (body && body.error) return body.error;
    } catch (_) { /* 무시 */ }
    return "연결에 문제가 생겼어요. 잠시 후 다시 보내 주세요.";
  }

  // 메시지 보내기
  let sending = false;
  async function send() {
    const text = input.value.trim();
    if (!text || sending) return;

    sending = true;
    sendButton.disabled = true;
    hideScenes();
    input.value = "";
    autoGrow();
    addBubble("user", text);
    const typing = addTyping();

    const { data, error } = await APP.db.functions.invoke(window.APP_CONFIG.CHAT_FUNCTION || "chat", {
      body: { character_id: character.id, message: text },
    });

    typing.remove();
    if (error) {
      addBubble("assistant", await readError(error), "is-error");
      input.value = text; // 다시 보낼 수 있게 돌려놓기
      autoGrow();
    } else {
      addBubble("assistant", data.reply);
    }

    sending = false;
    sendButton.disabled = false;
    input.focus();
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    send();
  });

  // Enter = 보내기, Shift+Enter = 줄바꿈 (한글 조합 중에는 보내지 않음)
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      send();
    }
  });

  // 대화 새로 시작: 이 캐릭터와의 대화방(과 메시지)을 지우고 첫 인사부터 다시
  const resetButton = document.getElementById("reset");
  resetButton.addEventListener("click", async () => {
    if (sending) return;
    const ok = confirm(`[${character.name}] 지금까지 나눈 대화를 모두 지우고 새로 시작할까요?\n지운 대화는 되돌릴 수 없어요.`);
    if (!ok) return;

    resetButton.disabled = true;
    const { data: convo } = await APP.db
      .from("conversations")
      .select("id")
      .eq("character_id", character.id)
      .maybeSingle();

    if (convo) {
      const { data: deleted, error } = await APP.db
        .from("conversations")
        .delete()
        .eq("id", convo.id)
        .select("id");
      if (error || !deleted || deleted.length === 0) {
        // 지우기 권한(sql/add-reset.sql)이 없으면 오류 없이 0개가 지워진다
        addBubble("assistant", "대화를 지우지 못했어요. Supabase에서 sql/add-reset.sql 을 한 번 실행해 주세요.", "is-error");
        resetButton.disabled = false;
        return;
      }
    }

    log.innerHTML = "";
    if (character.greeting) addBubble("assistant", character.greeting);
    showScenes();
    resetButton.disabled = false;
    input.focus();
  });

  // 입력창 높이 자동 조절
  function autoGrow() {
    input.style.height = "auto";
    input.style.height = Math.min(input.scrollHeight, 140) + "px";
  }
  input.addEventListener("input", autoGrow);

  await loadHistory();
  input.focus();
})();

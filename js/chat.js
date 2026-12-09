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
  // 이 말로 시작하는 내 메시지는 말풍선 대신 가운데 안내 줄로 보여 준다
  const NOTES = [["상황극: ", "🎬"], ["면접 설정: ", "💼"], ["면접 종료: ", "🏁"]];

  function el(tag, className, text, lang) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text; // 글자를 그대로 보여 주고 HTML로 해석하지 않는다
    if (lang) node.lang = lang;
    return node;
  }

  // 중국어 회화 대답: 1줄 중국어 / 2줄 병음 / 3줄 한국어 해석 / (✏️ 피드백)
  // 형식이 다르게 오면 그냥 글자 그대로 보여 준다.
  function splitChinese(text) {
    const lines = text.split("\n").map((s) => s.trim()).filter(Boolean);
    const fbAt = lines.findIndex((l) => l.startsWith("✏️"));
    const main = fbAt === -1 ? lines : lines.slice(0, fbAt);
    const feedback = fbAt === -1 ? [] : lines.slice(fbAt);
    return main.length === 3 ? { main, feedback } : null;
  }

  function fillChinese(bubble, text) {
    const parts = splitChinese(text);
    if (!parts) {
      bubble.textContent = text;
      return;
    }
    const { main, feedback } = parts;
    bubble.classList.add("zh");
    const hanzi = el("span", "zh-hanzi", main[0], "zh-Hans");
    if (canSpeak) {
      const play = el("button", "zh-speak", "🔊");
      play.type = "button";
      play.setAttribute("aria-label", "중국어 듣기");
      play.title = "중국어 듣기";
      play.addEventListener("click", () => speak(main[0]));
      hanzi.prepend(play);
    }
    bubble.append(
      hanzi,
      el("span", "zh-pinyin", main[1], "zh-Latn"),
      el("span", "zh-ko", main[2], "ko"),
    );
    if (feedback.length) {
      bubble.append(el("span", "zh-feedback", feedback.join("\n")));
    }
  }

  // ───── 음성 (연습 모드) ─────
  // 말하기 = 브라우저 음성 인식, 듣기 = 브라우저 음성 합성. 둘 다 브라우저에 들어 있는 기능이라 0원.
  const canSpeak = Boolean(character.voice && window.speechSynthesis);
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let speakNextReply = false; // 음성으로 말했으면 대답도 소리로 읽어 준다

  function speak(text) {
    if (!canSpeak) return;
    speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = character.voice;
    utter.rate = 0.9;
    const want = character.voice.toLowerCase();
    const voice = speechSynthesis.getVoices()
      .find((v) => v.lang.replace("_", "-").toLowerCase().startsWith(want));
    if (voice) utter.voice = voice;
    speechSynthesis.speak(utter);
  }

  // 말풍선 그리기
  function addBubble(role, text, extraClass = "") {
    // 상황극·면접 설정·면접 종료 메시지는 말풍선 대신 가운데 안내 줄로 보여 준다
    const noteKind = role === "user" ? NOTES.find(([prefix]) => text.startsWith(prefix)) : null;
    if (noteKind) {
      const note = el("p", "scene-note", `${noteKind[1]} ${text}`);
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

  // 면접 연습: 처음 시작할 때 회사·직무·면접관 스타일 정하기
  function showInterviewSetup() {
    const box = el("form", "scenes setup");
    box.appendChild(el("p", "scenes-title", "지원할 회사와 직무, 면접관 스타일을 정해 주세요. 비워 두면 일반 면접으로 진행해요."));

    const company = el("input");
    company.name = "company";
    company.maxLength = 60;
    company.placeholder = "회사 (예: 카카오)";
    company.setAttribute("aria-label", "회사");

    const role = el("input");
    role.name = "role";
    role.maxLength = 60;
    role.placeholder = "직무 (예: 마케팅)";
    role.setAttribute("aria-label", "직무");

    const styles = el("div", "setup-styles");
    styles.setAttribute("role", "radiogroup");
    styles.setAttribute("aria-label", "면접관 스타일");
    [["편안한 면접관", "차분하고 친절하게"], ["압박 면접관", "날카롭게 꼬리를 물어요"]].forEach(([label, hint], i) => {
      const option = el("label", "setup-style");
      const radio = el("input");
      radio.type = "radio";
      radio.name = "style";
      radio.value = label;
      radio.checked = i === 0;
      option.append(radio, el("strong", "", label), el("span", "", hint));
      styles.appendChild(option);
    });

    const start = el("button", "btn-primary setup-start", "면접 시작");
    start.type = "submit";

    box.append(company, role, styles, start);
    box.addEventListener("submit", (event) => {
      event.preventDefault();
      const c = company.value.trim() || "미정";
      const r = role.value.trim() || "미정";
      const style = box.querySelector('input[name="style"]:checked').value;
      input.value = `면접 설정: 회사 ${c} · 직무 ${r} · ${style}`;
      send();
    });

    log.appendChild(box);
    log.scrollTop = log.scrollHeight;
    company.focus();
  }

  // 대화가 비어 있을 때 보여 줄 시작 도우미
  function showStarters() {
    if (character.scenes) showScenes();
    else if (character.setup === "interview") showInterviewSetup();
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
      showStarters();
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
      if (speakNextReply) {
        if (character.format === "zh") {
          const parts = splitChinese(data.reply);
          if (parts) speak(parts.main[0]);
        } else {
          speak(data.reply);
        }
      }
    }

    speakNextReply = false;
    sending = false;
    sendButton.disabled = false;
    input.focus();
  }

  // 🎙️ 말하기 버튼: 누르고 말하면 글자로 바뀌고, 말이 끝나면 자동으로 보낸다
  const micButton = document.getElementById("mic");
  if (character.voice && Recognition) {
    micButton.hidden = false;
    let recognition = null;

    micButton.addEventListener("click", () => {
      if (recognition) {
        recognition.stop(); // 듣는 중에 다시 누르면 멈추고 보낸다
        return;
      }
      if (sending) return;
      if (canSpeak) speechSynthesis.cancel();

      recognition = new Recognition();
      recognition.lang = character.voice;
      recognition.interimResults = true;
      recognition.continuous = Boolean(character.voiceContinuous); // 면접 답변처럼 긴 말은 다시 누를 때까지 계속 듣는다
      let finalText = "";
      input.value = "";
      autoGrow();
      micButton.classList.add("is-listening");
      micButton.setAttribute("aria-label", "듣는 중. 다시 누르면 멈춰요");

      recognition.onresult = (event) => {
        let interim = "";
        finalText = "";
        for (let i = 0; i < event.results.length; i++) {
          const result = event.results[i];
          if (result.isFinal) finalText += result[0].transcript;
          else interim += result[0].transcript;
        }
        input.value = finalText + interim;
        autoGrow();
      };

      recognition.onerror = (event) => {
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          addBubble("assistant", "마이크를 쓸 수 없어요. 주소창 왼쪽의 아이콘을 눌러 마이크를 허용해 주세요.", "is-error");
        } else if (event.error === "network") {
          addBubble("assistant", "음성 인식에 연결하지 못했어요. 인터넷 연결을 확인하거나 Chrome·Edge에서 열어 주세요.", "is-error");
        }
        // no-speech(아무 말도 안 함), aborted 는 조용히 넘어간다
      };

      recognition.onend = () => {
        micButton.classList.remove("is-listening");
        micButton.setAttribute("aria-label", "말하기");
        recognition = null;
        if (finalText.trim()) {
          input.value = finalText.trim();
          speakNextReply = true;
          send();
        }
      };

      recognition.start();
    });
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

  // 면접 끝내기: 종합 평가 요청
  const endButton = document.getElementById("end");
  if (character.endMessage) {
    endButton.hidden = false;
    endButton.textContent = character.endLabel || "끝내기";
    endButton.addEventListener("click", () => {
      if (sending) return;
      if (!confirm("면접을 끝내고 종합 평가를 받을까요?")) return;
      input.value = character.endMessage;
      send();
    });
  }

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
    showStarters();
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

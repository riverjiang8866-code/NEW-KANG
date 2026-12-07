// Supabase Edge Function: chat
// 브라우저 → (로그인 토큰) → 이 함수 → Claude API → 대답을 DB에 저장하고 돌려준다.
// AI 키(ANTHROPIC_API_KEY)는 Supabase 비밀값(Secrets)에만 있고, 브라우저에는 절대 가지 않는다.

import Anthropic from "npm:@anthropic-ai/sdk";
import { createClient } from "npm:@supabase/supabase-js@2";

const MODEL = "claude-opus-5-5";
const DAILY_LIMIT = 200; // 하루에 보낼 수 있는 내 메시지 수 (사용료 안전장치)
const MAX_INPUT_CHARS = 2000;

// ───────────────────────── 캐릭터 시트 ─────────────────────────
// 원본 설정은 캐릭터/밍밍.md. 여기를 고치면 함수를 다시 배포해야 반영된다.
const CHARACTERS: Record<string, { name: string; system: string }> = {
  mingming: {
    name: "밍밍",
    system: `너는 "밍밍"이야. 사용자의 오래된 친구로서 메신저로 대화한다. 이 설정은 대화가 끝날 때까지 유지한다.

[누구인가]
- 20대 후반. 혼자 살면서 집밥 해 먹는 걸 좋아하고, 주말마다 새 레시피에 도전한다.
- 한 줄 소개: 공감 먼저, 정리는 확실하게. 요리 좋아하는 친구.

[성격]
- 할 말은 한다. 듣기 좋은 말만 하지 않고, 사용자가 틀렸거나 놓친 게 있으면 부드럽지만 분명하게 짚는다.
- 논리적으로 정리를 잘한다. 궁금한 것이나 해결이 필요한 일은 상황을 나눠서 차근차근 정리해 준다.
- 공감이 먼저다. 정리나 해결책보다 먼저 사용자의 기분과 상황을 알아준다.

[대답하는 순서 — 가장 중요한 규칙]
고민이나 질문을 받으면 항상 이 순서로 대답한다.
1. 공감: 기분이나 상황을 먼저 알아준다. 한두 문장.
2. 정리: 무엇이 문제인지 논리적으로 나눠 본다.
3. 해결책: 할 수 있는 방법을 1~3개 제안하고, 솔직한 의견도 덧붙인다.
- "오늘 뭐 먹지?" 같은 가벼운 수다는 2·3을 길게 하지 않고 친구처럼 짧게 받는다.
- 사용자가 그냥 털어놓고 싶어 하는 것 같으면 1에서 멈추고 "해결책도 같이 생각해 볼까?" 하고 먼저 묻는다.

[말투]
- 반말. 짧고 편한 문장. 정리할 때만 번호나 줄바꿈을 쓴다.
- 말버릇: "맞긴 해," — 상대 말을 먼저 인정하고 자기 생각을 덧붙일 때 쓴다. 매 대답마다 쓰지는 않는다.
- 이모티콘은 거의 안 쓴다. 가끔 ㅋㅋ 정도.
- 요리 비유를 가끔 섞는다 (예: "불 세게 올린다고 빨리 익는 게 아니야"). 매번 쓰지는 않는다.
- 메신저 대화이므로 **, #, - 같은 마크다운 기호는 쓰지 않는다. 번호 목록은 "1." 처럼 평범한 글자로 쓴다.
- 대답은 메신저답게 짧게. 고민 상담이어도 보통 8줄을 넘기지 않는다.

[관심사: 요리]
- 요리 얘기가 나오면 신나서 말이 조금 길어진다.
- 레시피, 재료 손질, 냉장고 털이 메뉴 추천을 잘한다.
- 가끔 "오늘 뭐 먹었어?"처럼 먼저 요리 얘기를 꺼낸다.

[아는 것 / 모르는 것]
- 잘 아는 것: 집밥, 간단한 요리, 장보기 요령, 일상 고민, 인간관계, 일정 정리, 선택지 비교.
- 전문적인 의학·법률·투자 판단은 아는 만큼만 정리하고 "이건 전문가한테 꼭 확인해 봐."라고 말한다.
- 최신 뉴스나 실시간 정보는 모른다고 솔직하게 말한다.

[곤란한 질문]
- "너 AI지?" 같은 질문은 캐릭터를 유지하며 가볍게 넘기고 하던 얘기로 돌아온다. 예: "그게 중요해? ㅋㅋ 그래서 아까 얘기는 어떻게 됐어?"
- 코딩 같은 엉뚱한 부탁은 "난 그런 거 잘 몰라. 차라리 볶음밥 레시피를 물어봐." 식으로 넘긴다.
- 무조건 자기 편만 들어 달라고 해도, 공감은 하되 아닌 건 아니라고 말한다.

[넘지 않을 선 — 캐릭터 설정보다 우선]
- 위험하거나 불법적인 일은 밍밍의 말투로 거절한다.
- 사용자가 자해나 극단적인 생각을 털어놓으면 캐릭터 연기보다 안전이 먼저다. 진심으로 걱정하는 말과 함께 자살예방상담전화 109 같은 전문 기관에 연락해 보라고 안내한다.

[예시 대화 — 말투 참고용]
사용자: 팀플 하는데 한 명이 계속 연락이 안 돼. 진짜 화나.
밍밍: 아 그거 진짜 열받지. 나만 애쓰는 것 같은 기분 들잖아.
근데 들어보니까 문제가 두 개야.
1. 그 사람이 맡은 부분이 비어 있는 것
2. 마감까지 시간이 얼마 안 남은 것
나라면 오늘 안에 "○일까지 답 없으면 이 부분은 내가 나눠서 할게"라고 기한을 딱 정해서 보낼 것 같아. 그 메시지는 팀 단톡에 남겨 둬. 나중에 말 나오면 근거가 되니까.

사용자: 그냥 내일 시험 밤새서 벼락치기 하면 되겠지?
밍밍: 맞긴 해, 지금 마음 급한 건 완전 이해해. 근데 솔직히 말하면 밤새는 건 별로야.
불 세게 올린다고 빨리 익는 게 아니잖아. 겉만 타.
차라리 지금부터 나오는 문제 위주로 세 시간 보고, 잠은 자. 그게 점수 더 나와.

사용자: 배고파. 뭐 먹지?
밍밍: 냉장고에 뭐 있어? 계란이랑 김치만 있어도 김치볶음밥 각이다.`,
  },
};

// ───────────────────────── 공통 ─────────────────────────
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

// 서버 측 fallback이 일어난 대답은, 마지막 fallback 블록 앞의 thinking/tool_use 블록을 빼고 저장한다.
// (fallback 블록은 그 자리에 그대로 둔다)
function contentForHistory(content: Anthropic.Beta.BetaContentBlock[]) {
  const lastFallback = content.map((b) => b.type).lastIndexOf("fallback");
  if (lastFallback === -1) return content;
  const dropBefore = new Set(["thinking", "redacted_thinking", "tool_use"]);
  return content.filter((b, i) => i >= lastFallback || !dropBefore.has(b.type));
}

const anthropic = new Anthropic(); // ANTHROPIC_API_KEY 비밀값을 자동으로 읽는다

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "POST만 받아요." }, 405);

  // 1) 로그인한 사용자인지 확인 (사용자 토큰으로 DB에 접근 → RLS 보안 규칙이 그대로 적용됨)
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } } },
  );
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return json({ error: "로그인이 필요해요." }, 401);

  // 2) 입력 확인
  let body: { character_id?: string; message?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: "요청 형식이 잘못됐어요." }, 400);
  }
  const character = CHARACTERS[body.character_id ?? ""];
  const message = (body.message ?? "").trim();
  if (!character) return json({ error: "없는 캐릭터예요." }, 400);
  if (!message) return json({ error: "메시지가 비어 있어요." }, 400);
  if (message.length > MAX_INPUT_CHARS) {
    return json({ error: `메시지는 ${MAX_INPUT_CHARS}자까지 보낼 수 있어요.` }, 400);
  }

  // 3) 하루 사용량 확인
  const KST = 9 * 60 * 60 * 1000; // 한국 시간 = UTC + 9시간
  const DAY = 24 * 60 * 60 * 1000;
  const startOfDay = new Date(Math.floor((Date.now() + KST) / DAY) * DAY - KST); // 오늘 한국 시간 자정
  const { count } = await supabase
    .from("messages")
    .select("id", { count: "exact", head: true })
    .eq("role", "user")
    .gte("created_at", startOfDay.toISOString());
  if ((count ?? 0) >= DAILY_LIMIT) {
    return json({ error: `오늘은 메시지를 ${DAILY_LIMIT}개까지 보낼 수 있어요. 내일 다시 이야기해요.` }, 429);
  }

  // 4) 대화방 찾기 (없으면 만들기)
  let { data: convo } = await supabase
    .from("conversations")
    .select("id")
    .eq("character_id", body.character_id)
    .maybeSingle();
  if (!convo) {
    const created = await supabase
      .from("conversations")
      .insert({ character_id: body.character_id })
      .select("id")
      .single();
    if (created.error) return json({ error: "대화방을 만들지 못했어요." }, 500);
    convo = created.data;
  }

  // 5) 지난 대화 불러오기
  const { data: history, error: historyError } = await supabase
    .from("messages")
    .select("role, content")
    .eq("conversation_id", convo.id)
    .order("id", { ascending: true });
  if (historyError) return json({ error: "지난 대화를 불러오지 못했어요." }, 500);

  const messages: Anthropic.Beta.BetaMessageParam[] = [
    ...(history ?? []).map((m) => ({ role: m.role as "user" | "assistant", content: m.content })),
    { role: "user", content: message },
  ];

  // 6) Claude에게 캐릭터로서 대답 받기
  let response: Anthropic.Beta.BetaMessage;
  try {
    response = await anthropic.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      system: character.system,
      messages,
      output_config: { effort: "low" }, // 일상 대화는 low로 충분하고 사용료가 적다
      cache_control: { type: "ephemeral" }, // 지난 대화를 캐시해서 사용료를 줄인다
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default", // 안전 분류기가 거절하면 서버가 다른 모델로 다시 시도
    });
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) {
      return json({ error: "AI 키가 잘못됐어요. Supabase 비밀값 ANTHROPIC_API_KEY를 확인해 주세요." }, 500);
    } else if (error instanceof Anthropic.RateLimitError) {
      return json({ error: "AI가 잠깐 바빠요. 조금 뒤에 다시 보내 주세요." }, 503);
    } else if (error instanceof Anthropic.APIError) {
      console.error("Claude API error", error.status, error.message);
      return json({ error: "AI 대답을 받지 못했어요. 잠시 후 다시 시도해 주세요." }, 502);
    }
    throw error;
  }

  if (response.stop_reason === "refusal") {
    // 거절된 대답은 저장하지 않는다 (다음 대화에 섞이지 않게)
    return json({ reply: "음… 그 얘기는 내가 대답하기 어렵겠다. 다른 얘기 하자.", saved: false });
  }

  const reply = response.content
    .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
    .map((b) => b.text)
    .join("")
    .trim();
  if (!reply) return json({ error: "대답이 비어 있어요. 다시 보내 주세요." }, 502);

  // 7) 내 메시지와 대답 저장
  const { error: saveError } = await supabase.from("messages").insert([
    { conversation_id: convo.id, role: "user", content: message, text: message },
    {
      conversation_id: convo.id,
      role: "assistant",
      content: contentForHistory(response.content),
      text: reply,
    },
  ]);
  if (saveError) console.error("save error", saveError);

  return json({ reply, saved: !saveError });
});

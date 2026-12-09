// 캐릭터 목록 (화면 표시용)
// 실제 성격·말투 설정(캐릭터 시트)은 서버 함수 supabase/functions/chat/index.ts 안에 있다.
window.CHARACTERS = [
  {
    id: "mingming",
    name: "밍밍",
    mode: "talk",
    type: "친구",
    intro: "공감 먼저, 정리는 확실하게. 요리 좋아하는 내 친구",
    greeting: "왔어? 편하게 아무 얘기나 해.",
    emoji: "🍳",
    color: "#E8734A",
    ready: true,
  },
  {
    id: "xiaolin",
    name: "샤오린",
    mode: "practice",
    type: "중국어 회화",
    intro: "상하이에 사는 동갑 친구. 틀린 문장은 살짝 고쳐 줘요",
    // 중국어 / 병음 / 한국어 해석 세 줄 (chat.js 가 세 줄로 나눠 보여 준다)
    greeting: "你好！我是小林。今天想练习什么？\nNǐ hǎo! Wǒ shì Xiǎo Lín. Jīntiān xiǎng liànxí shénme?\n안녕! 나 샤오린이야. 오늘은 뭘 연습할까?",
    format: "zh",
    voice: "zh-CN", // 🎙️ 말하기·🔊 듣기 언어 (브라우저 음성 기능, 0원)
    scenes: ["자유 대화", "카페 주문", "식당", "길 묻기", "쇼핑"],
    emoji: "🥟",
    color: "#3E8E7E",
    ready: true,
  },
  {
    id: "interviewer",
    name: "한결",
    mode: "practice",
    type: "면접 연습",
    intro: "실제처럼 질문하고, 끝나면 종합 평가를 해 줘요",
    greeting: "안녕하세요, 오늘 면접을 맡은 한결입니다. 아래에서 회사와 직무, 면접 스타일을 정해 주시면 바로 시작할게요.",
    setup: "interview", // 시작할 때 회사·직무·면접관 스타일 입력
    endLabel: "면접 끝내기",
    endMessage: "면접 종료: 지금까지의 면접을 종합 평가해 주세요.",
    voice: "ko-KR", // 🎙️ 말로 답하기 (브라우저 음성 기능, 0원)
    voiceContinuous: true, // 긴 답변: 다시 누를 때까지 계속 듣기
    emoji: "💼",
    color: "#4A5FA8",
    ready: true,
  },
];

window.findCharacter = (id) => window.CHARACTERS.find((c) => c.id === id);

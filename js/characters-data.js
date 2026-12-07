// 캐릭터 목록 (화면 표시용)
// 실제 성격·말투 설정(캐릭터 시트)은 서버 함수 supabase/functions/chat/index.ts 안에 있다.
window.CHARACTERS = [
  {
    id: "mingming",
    name: "밍밍",
    mode: "talk",
    type: "친구",
    intro: "공감 먼저, 정리는 확실하게. 요리 좋아하는 내 친구",
    greeting: "왔어? 오늘 하루 어땠어. 뭐 먹었는지도 말해 줘.",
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
    emoji: "🥟",
    color: "#3E8E7E",
    ready: false,
    readyNote: "2단계에서 만들어요",
  },
];

window.findCharacter = (id) => window.CHARACTERS.find((c) => c.id === id);

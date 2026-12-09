// Supabase 연결 정보
// Supabase 대시보드 > Project Settings > API Keys 에서 복사해 넣는다.
// Publishable key(sb_publishable_...)는 브라우저에 있어도 되는 공개 키다.
// Secret key(sb_secret_...)와 AI 키는 절대 여기에 넣지 않는다.
window.APP_CONFIG = {
  SUPABASE_URL: "https://uthhxvewigguwynpdlch.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "sb_publishable_B5PeiYiymohIWBEcEqmHYg_CggEd2n_",
  // 대시보드 Edge Functions 목록에 보이는 서버 함수 이름 (NAME 칸)
  CHAT_FUNCTION: "smart-action",
  // 인증 메일의 링크를 누르면 돌아올 사이트 주소 (GitHub Pages)
  SITE_URL: "https://riverjiang8866-code.github.io/NEW-KANG/",
  // Cloudflare Turnstile 사이트 키 (공개 키). 비워 두면 사람 확인 없이 동작한다.
  // ⚠️ Secret key 는 여기가 아니라 Supabase 대시보드에만 넣는다.
  TURNSTILE_SITE_KEY: "0x4AAAAAAGnkyJEisSIy9jnE",
};

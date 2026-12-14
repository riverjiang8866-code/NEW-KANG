# 프로젝트 규칙: AI 캐릭터 채팅 (말벗)

기획은 `기획서.md`, 캐릭터 설정은 `캐릭터/*.md`, 설정 방법은 `설치가이드.md`에 있다.

## 구조
- 정적 HTML/CSS/JS + Supabase(로그인·DB) + Supabase Edge Function(`supabase/functions/chat`)이 Google Gemini API(`generateContent`, 무료 요금제)를 부른다. 비용 0원이 목표라서 사용자가 고른 방식이다 (2026-12-09).
- AI 키는 Supabase Secrets(`GEMINI_API_KEY`)에만 둔다. 브라우저 코드에 비밀 키(sb_secret_, AIza…)를 절대 넣지 않는다.
- Gemini 무료 요금제는 대화 내용이 구글 서비스 개선에 쓰일 수 있다. 사용자는 이를 알고 골랐다. 유료 Claude로 바꾸는 선택지는 열어 둔다.
- 캐릭터 성격(시스템 프롬프트)은 `supabase/functions/chat/index.ts`의 `CHARACTERS`에 있다. `캐릭터/*.md`를 고치면 이쪽도 같이 고치고, 함수를 다시 배포해야 한다고 알려 준다.
- 화면용 캐릭터 목록은 `js/characters-data.js`.
- 배포된 서버 함수 이름은 `smart-action`이다 (코드 폴더 이름은 `chat`). 사이트는 `js/config.js`의 `CHAT_FUNCTION`으로 부른다. 함수 코드를 고치면 대시보드에서 `smart-action`에 다시 붙여넣어 배포해야 한다.
- assistant 메시지는 Gemini 응답의 `parts` 전체(생각 조각·thoughtSignature 포함)를 `content`에 그대로 저장하고 그대로 다시 보낸다. 화면용 글자는 `text` 칸에 따로 저장한다. 지난 대화를 잘라내거나 조각을 고치지 않는다.

## HTML 파일 위치
- 루트에는 `index.html`(첫 화면: 서비스 소개) 하나만 둔다. 로그인은 `pages/login.html`, 가입은 `pages/signup.html`.
- 인증 메일·간편 로그인의 돌아올 주소는 `pages/login.html`이다. 첫 화면으로 돌아와도 `index.html` 머리의 짧은 스크립트가 로그인 화면으로 넘긴다.
- 그 외 모든 HTML 페이지는 `pages/` 폴더 안에 만든다.

## 회원가입
- 누구나 가입 가능 (2026-12-09 결정): 이메일 인증 + Cloudflare Turnstile(봇 방지). 휴대폰 문자 인증은 유료라서 쓰지 않는다.
- 사람 확인 공개 키는 `js/config.js`의 `TURNSTILE_SITE_KEY`, 비밀 키는 Supabase Attack Protection에만 둔다.
- 가입 화면(`pages/signup.html`)의 개인정보 안내(운영자 열람, Gemini 무료 데이터 사용, 109 안내)를 지우지 않는다.
- 카카오·네이버 간편 로그인 (2026-12-14): 카카오는 Supabase 기본 공급자 `kakao`, 네이버는 직접 추가한 OIDC 공급자 `custom:naver`(issuer `https://nid.naver.com`). 둘 다 이메일 없이 가입을 허용한다. 버튼은 `js/config.js`의 `SOCIAL_LOGIN`에 넣은 것만 보인다. 간편 로그인은 가입 화면을 거치지 않으므로 로그인 화면의 안내 링크(`signup.html#notice`)를 지우지 않는다.

## 링크 경로 규칙 (상대 경로만 사용)
| 어디서 → 어디로 | 경로 예시 |
|---|---|
| `index.html` → 하위 페이지 | `pages/login.html` |
| `pages/*.html` → 홈 | `../index.html` |
| `pages/*.html` → 다른 하위 페이지 | `chat.html` (같은 폴더) |
| `pages/*.html` → CSS / JS / 이미지 | `../css/style.css`, `../js/chat.js` |

- `/css/...`처럼 `/`로 시작하는 절대 경로는 쓰지 않는다. 파일을 더블클릭해 열 때(file://) 깨진다.

## 커밋
- 작업 후 `origin`(NEW-KANG) `main`에 커밋·푸시한다.
- 메시지는 버전 번호(v1.xx) + 제목 + `[메모]` 목록(신규/수정/삭제). 같은 이름의 태그를 달고 `git push origin <tag>`로 따로 푸시한다.

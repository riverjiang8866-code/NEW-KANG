# 프로젝트 규칙: AI 캐릭터 채팅 (말벗)

기획은 `기획서.md`, 캐릭터 설정은 `캐릭터/*.md`, 설정 방법은 `설치가이드.md`에 있다.

## 구조
- 정적 HTML/CSS/JS + Supabase(로그인·DB) + Supabase Edge Function(`supabase/functions/chat`)이 Claude API를 부른다.
- Claude API 키는 Supabase Secrets(`ANTHROPIC_API_KEY`)에만 둔다. 브라우저 코드에 비밀 키(sb_secret_, sk-ant-)를 절대 넣지 않는다.
- 캐릭터 성격(시스템 프롬프트)은 `supabase/functions/chat/index.ts`의 `CHARACTERS`에 있다. `캐릭터/*.md`를 고치면 이쪽도 같이 고치고, 함수를 다시 배포해야 한다고 알려 준다.
- 화면용 캐릭터 목록은 `js/characters-data.js`.
- assistant 메시지는 Claude 응답 블록 전체(`content`, thinking 블록 포함)를 그대로 저장하고 그대로 다시 보낸다. 지난 대화를 잘라내거나 블록을 고치지 않는다.

## HTML 파일 위치
- 루트에는 `index.html`(로그인) 하나만 둔다.
- 그 외 모든 HTML 페이지는 `pages/` 폴더 안에 만든다.

## 링크 경로 규칙 (상대 경로만 사용)
| 어디서 → 어디로 | 경로 예시 |
|---|---|
| `index.html` → 하위 페이지 | `pages/characters.html` |
| `pages/*.html` → 홈 | `../index.html` |
| `pages/*.html` → 다른 하위 페이지 | `chat.html` (같은 폴더) |
| `pages/*.html` → CSS / JS / 이미지 | `../css/style.css`, `../js/chat.js` |

- `/css/...`처럼 `/`로 시작하는 절대 경로는 쓰지 않는다. 파일을 더블클릭해 열 때(file://) 깨진다.

## 커밋
- 작업 후 `origin`(NEW-KANG) `main`에 커밋·푸시한다.
- 메시지는 버전 번호(v1.xx) + 제목 + `[메모]` 목록(신규/수정/삭제). 같은 이름의 태그를 달고 `git push origin <tag>`로 따로 푸시한다.

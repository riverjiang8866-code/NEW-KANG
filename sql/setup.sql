-- AI 캐릭터 채팅: 테이블 만들기
-- Supabase 대시보드 > SQL Editor 에 통째로 붙여넣고 [Run] 한 번만 실행한다.

-- 1) 대화방: 사용자 1명 + 캐릭터 1명 = 대화방 1개
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  character_id text not null,
  created_at timestamptz not null default now(),
  unique (user_id, character_id)
);

-- 2) 메시지
--   content : AI에게 다시 보낼 원본 (assistant는 응답 블록 전체를 그대로 저장)
--   text    : 화면에 보여줄 글자
create table if not exists public.messages (
  id bigint generated always as identity primary key,
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content jsonb not null,
  text text not null,
  created_at timestamptz not null default now()
);

create index if not exists messages_conversation_idx
  on public.messages (conversation_id, id);

-- 3) 보안 규칙 (RLS): 내 대화만 보고, 내 대화에만 쓸 수 있다
alter table public.conversations enable row level security;
alter table public.messages enable row level security;

drop policy if exists "내 대화방 보기" on public.conversations;
create policy "내 대화방 보기" on public.conversations
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "내 대화방 만들기" on public.conversations;
create policy "내 대화방 만들기" on public.conversations
  for insert to authenticated with check (user_id = auth.uid());

-- "대화 새로 시작" 버튼: 내 대화방을 지우면 메시지도 함께 지워진다 (sql/add-reset.sql 과 같은 내용)
drop policy if exists "내 대화방 지우기" on public.conversations;
create policy "내 대화방 지우기" on public.conversations
  for delete to authenticated using (user_id = auth.uid());

drop policy if exists "내 메시지 보기" on public.messages;
create policy "내 메시지 보기" on public.messages
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "내 메시지 쓰기" on public.messages;
create policy "내 메시지 쓰기" on public.messages
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_id and c.user_id = auth.uid()
    )
  );

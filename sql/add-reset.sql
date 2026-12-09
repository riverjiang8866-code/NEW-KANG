-- "대화 새로 시작" 버튼용 권한 추가
-- Supabase 대시보드 > SQL Editor 에 붙여넣고 [Run] 한 번만 실행한다.
-- 내 대화방만 지울 수 있다. 대화방을 지우면 그 안의 메시지도 함께 지워진다 (on delete cascade).

drop policy if exists "내 대화방 지우기" on public.conversations;
create policy "내 대화방 지우기" on public.conversations
  for delete to authenticated using (user_id = auth.uid());

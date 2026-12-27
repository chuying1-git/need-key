-- ============================================================
-- v40 管理消息表 admin_messages
-- 用途：管理员 / 站长给成员发消息（单向，成员只能看和删自己的）
-- 规则：全体成员可读自己的（或广播）；只有管理函数（service_role）能写
-- 幂等：可重复执行
-- ============================================================

create table if not exists public.admin_messages (
  id          bigint generated always as identity primary key,
  target_uid  uuid,          -- null = 全体广播；否则只发给该 uid
  sender_name text not null default '管理员',  -- 显示名（站长/管理员）
  body        text not null,
  created_at  timestamptz not null default now()
);

create index if not exists admin_messages_target_idx on public.admin_messages (target_uid, created_at desc);

alter table public.admin_messages enable row level security;

-- 读策略：本项目前端统一用 anon key 访问，auth.uid() 恒为 null，
-- 因此沿用 dm_messages 的口径——公开可读，收件人过滤在前端按 target_uid 做。
-- 安全边界在"写"：没有任何 anon/authenticated 的写策略，只有服务端 service_role 能写。
drop policy if exists "admin_msg_read" on public.admin_messages;
create policy "admin_msg_read" on public.admin_messages
  for select to anon, authenticated using (true);

-- 注意：故意不建 insert/update/delete 策略给 anon/authenticated。
-- 写入只能由管理函数用 service_role key 完成（绕过 RLS），普通用户无法伪造管理员消息。

comment on table public.admin_messages is '管理员/站长发给成员的通知（单向，仅服务端可写）';

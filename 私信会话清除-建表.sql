-- ============================================================
-- 私信「删除对话」按用户记录表（v56 配套，必须先执行本文件）
-- 用法：Supabase → SQL 编辑器 → 整段粘贴执行（幂等，可反复跑）
--
-- 为什么需要它：
--   dm_messages 是双方共用的一张表。旧版点「删除对话」直接 delete dm_messages，
--   会把对方那边的记录也一起删掉。
--   v56 改为：点「删除对话」只写一条 dm_clears(owner=我, peer=对方, last_msg_id=截止消息id)；
--   前端只看 id > last_msg_id 的消息 → 只有点的人这边看不到旧会话，对方完全不受影响。
--   删号（admin del）完全不碰 dm_messages；只有自己点「删除对话」才让会话在自己这边消失。
--   对方之后发来新消息（id 更大）时，会话会重新出现，只含新消息。
--
-- 没执行本表时：前端会退回本机 localStorage，同一浏览器也能删除；但换设备不会同步。
-- ============================================================
create table if not exists public.dm_clears (
  owner       uuid not null,               -- 谁点了「删除对话」
  peer        uuid not null,               -- 对方 uid
  last_msg_id bigint not null default 0,   -- 我这边清除到哪条消息 id（含）；只显示 id 更大的消息
  cleared_at  timestamptz not null default now(),
  primary key (owner, peer)
);
create index if not exists dm_clears_owner_idx on public.dm_clears (owner);

alter table public.dm_clears enable row level security;
drop policy if exists dm_clears_all on public.dm_clears;
create policy dm_clears_all on public.dm_clears for all to anon, authenticated using (true) with check (true);

-- 验证：下面应返回表结构（含 owner / peer / last_msg_id / cleared_at 四列）
-- select * from public.dm_clears limit 1;

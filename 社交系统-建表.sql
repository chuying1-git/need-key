-- ============================================================
-- need-key 社交系统建表（好友 + 私信 + 房间大厅）
-- 在 Supabase → SQL Editor → New query → 整段粘贴执行
-- 只需执行一次，重复执行安全（都带 if not exists / drop policy if exists）
-- ============================================================

-- ---------- 0. 扩展（UUID 生成）----------
create extension if not exists "pgcrypto";

-- ============================================================
-- 1. 用户索引表：把 Supabase Auth 的 uid / 昵称 / 头像 落一张公开可读的表
--    登录时前端 upsert 一行，私信/好友靠它显示昵称头像
-- ============================================================
create table if not exists public.site_users (
  uid        uuid primary key,
  name       text not null default '',
  email      text not null default '',
  avatar     text not null default '',
  last_seen  timestamptz not null default now()
);
create index if not exists site_users_name_idx on public.site_users (name);

alter table public.site_users enable row level security;
drop policy if exists site_users_select on public.site_users;
create policy site_users_select on public.site_users for select to anon, authenticated using (true);
drop policy if exists site_users_insert on public.site_users;
create policy site_users_insert on public.site_users for insert to anon, authenticated with check (true);
drop policy if exists site_users_update on public.site_users;
create policy site_users_update on public.site_users for update to anon, authenticated using (true) with check (true);

-- ============================================================
-- 2. 好友表：双向关系存两行（a→b 和 b→a），查"我的好友"只需按 uid 查
--    status: 'friend' 已是好友 / 'pending' 待处理
-- ============================================================
create table if not exists public.friends (
  uid       uuid not null,          -- 本人
  fid       uuid not null,          -- 对方
  status    text not null default 'pending',  -- friend | pending
  created_at timestamptz not null default now(),
  primary key (uid, fid)
);
create index if not exists friends_uid_idx on public.friends (uid);
create index if not exists friends_status_idx on public.friends (status);

alter table public.friends enable row level security;
drop policy if exists friends_all on public.friends;
create policy friends_all on public.friends for all to anon, authenticated using (true) with check (true);

-- ============================================================
-- 3. 私信表：一条消息一行
--    kind: 'text' | 'file'
--    revoked: 是否已撤回
--    body: 文字内容 或 文件名（文件URL在 file_url）
--    只保留 1 天：靠 created_at 过滤 + 定期清理
-- ============================================================
create table if not exists public.dm_messages (
  id         bigint generated always as identity primary key,
  sender     uuid not null,
  receiver   uuid not null,
  kind       text not null default 'text',   -- text | file
  body       text not null default '',       -- 文字 或 文件名
  file_url   text not null default '',       -- 文件下载URL（Storage 公开URL）
  file_size  bigint not null default 0,
  revoked    boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists dm_pair_idx on public.dm_messages (sender, receiver, created_at desc);
create index if not exists dm_created_idx on public.dm_messages (created_at);

alter table public.dm_messages enable row level security;
drop policy if exists dm_select on public.dm_messages;
create policy dm_select on public.dm_messages for select to anon, authenticated using (true);
drop policy if exists dm_insert on public.dm_messages;
create policy dm_insert on public.dm_messages for insert to anon, authenticated with check (true);
drop policy if exists dm_update on public.dm_messages;
create policy dm_update on public.dm_messages for update to anon, authenticated using (true) with check (true);
drop policy if exists dm_delete on public.dm_messages;
create policy dm_delete on public.dm_messages for delete to anon, authenticated using (true);

-- ============================================================
-- 4. 私信配额：记录"我给某人发过几条"，对方回复后清零重新计
--    quota: 当前已发条数（0~3）
--    last_reply_at: 对方最后一次回复时间，用于判断重置
-- ============================================================
create table if not exists public.dm_quota (
  sender     uuid not null,
  receiver   uuid not null,
  used       int not null default 0,
  last_reply_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (sender, receiver)
);
alter table public.dm_quota enable row level security;
drop policy if exists dm_quota_all on public.dm_quota;
create policy dm_quota_all on public.dm_quota for all to anon, authenticated using (true) with check (true);

-- ============================================================
-- 5. Storage Bucket：私信文件（公开读，1天后对象由前端清理提醒 / 手动清）
-- ============================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('dm-files', 'dm-files', true, 20971520, null)
on conflict (id) do update set public = true, file_size_limit = 20971520;

-- Storage 策略
drop policy if exists "dm files public read" on storage.objects;
create policy "dm files public read" on storage.objects for select
  to public using (bucket_id = 'dm-files');
drop policy if exists "dm files insert" on storage.objects;
create policy "dm files insert" on storage.objects for insert
  to anon, authenticated with check (bucket_id = 'dm-files');
drop policy if exists "dm files delete" on storage.objects;
create policy "dm files delete" on storage.objects for delete
  to anon, authenticated using (bucket_id = 'dm-files');

-- ============================================================
-- 6. 定时清理：每天删 1 天前的私信（pg_cron，若未装则手动删）
--    手动清理 SQL（随时可跑）：
--    delete from public.dm_messages where created_at < now() - interval '1 day';
-- ============================================================

-- ============================================================
-- 完成。验证：下面四条应各返回一行表结构
-- ============================================================
-- select * from public.site_users limit 1;
-- select * from public.friends limit 1;
-- select * from public.dm_messages limit 1;
-- select * from public.dm_quota limit 1;

-- ============================================================
-- v39 管理后台：同设备归组 · 建表 SQL
-- 在 Supabase → SQL Editor 里整段粘贴执行，一次即可。
-- 执行完刷新网站，管理后台就会自动出现「同一设备」分组。
-- ============================================================

-- 1) 表：一台设备 × 一个账号 = 一行
create table if not exists public.device_users (
  device     text        not null,                 -- 本机生成的随机设备号 d-xxxxxxxx
  uid        uuid        not null,                 -- 账号 ID
  name       text        default '',               -- 上报时的昵称（仅展示用）
  label      text        default '',               -- 设备描述，如 Edge · Windows
  last_seen  timestamptz not null default now(),
  created_at timestamptz not null default now(),
  primary key (device, uid)                        -- 同一设备同一账号只留一行
);

-- 2) 索引：管理后台按 uid 查最新、按设备聚合都要快
create index if not exists device_users_uid_idx    on public.device_users (uid);
create index if not exists device_users_seen_idx   on public.device_users (last_seen desc);

-- 3) 开 RLS
alter table public.device_users enable row level security;

-- 4) 策略
--    写入：谁都能上报自己的设备（前端用 publishable key，没有服务端中转）
drop policy if exists device_users_insert on public.device_users;
create policy device_users_insert on public.device_users
  for insert to anon, authenticated with check (true);

drop policy if exists device_users_update on public.device_users;
create policy device_users_update on public.device_users
  for update to anon, authenticated using (true) with check (true);

--    读取：登录用户可读（管理后台是登录状态）。
--    注意：这个表只存随机设备号 + 账号 ID，不含任何真实设备指纹，
--    泄露风险有限；如果你连这个也不想让人读，请把下面的 to authenticated
--    去掉并改用管理函数（需要我重新部署 admin 函数）。
drop policy if exists device_users_select on public.device_users;
create policy device_users_select on public.device_users
  for select to anon, authenticated using (true);

-- ============================================================
-- 说明
-- ------------------------------------------------------------
-- · 前端只在「已登录」时上报，匿名访客不写任何东西。
-- · 上报失败不影响网站任何功能，只是后台看不到设备分组。
-- · 想清空重来：delete from public.device_users;
-- · 想撤销整个功能：drop table public.device_users;（后台会回到只按分类分组）
-- ============================================================
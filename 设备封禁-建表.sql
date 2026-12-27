-- ============================================================
-- v52 管理后台：封禁设备 · 建表 SQL
-- 在 Supabase → SQL Editor 里整段粘贴执行，一次即可。
-- 执行 + 重新部署 admin Edge Function（用 need-key-admin-fn-v52.js）后，
--   管理后台「同一设备」分组头会出现「封此设备 / 解封」按钮，
--   被封设备打开网站（无论是否登录、换不换账号）都会弹 403。
-- ============================================================

-- 1) 表：一条 = 一台被封的设备
create table if not exists public.banned_devices (
  device      text        primary key,             -- 本机随机设备号 d-xxxxxxxx（localStorage: nk-device-id）
  reason      text        default '',              -- 封禁原因（显示给对方）
  expires_at  timestamptz,                         -- null = 永久封禁；有值 = 到期自动解封
  name        text        default '',              -- 封禁时记录的账号名/备注（仅后台展示）
  label       text        default '',              -- 设备描述，如 Edge · Windows
  created_at  timestamptz not null default now()
);

-- 2) 索引：前端按 device 精确查（主键已覆盖），后台按时间排序
create index if not exists banned_devices_created_idx on public.banned_devices (created_at desc);

-- 3) 开 RLS
alter table public.banned_devices enable row level security;

-- 4) 策略
--    读取：任何人可读（前端每台设备启动时要查自己有没有被封；
--          表里只有随机设备号 + 自填备注，不含真实指纹，泄露风险有限）。
drop policy if exists banned_devices_select on public.banned_devices;
create policy banned_devices_select on public.banned_devices
  for select to anon, authenticated using (true);

--    写入：不开放给前端！只能由 admin Edge Function 用 service_role 写。
--    因此这里不建 insert/update/delete 策略 —— 匿名/登录用户都写不了。
--    （service_role key 绕过 RLS，所以 Edge Function 仍能封/解封。）

-- ============================================================
-- 说明
-- ------------------------------------------------------------
-- · 设备号是浏览器 localStorage 里的随机串，清缓存/无痕模式会变，
--   所以这是"封这台设备的浏览器"，不是封人的物理机器；
--   对方换浏览器或清缓存即可绕过（这是纯静态站点的固有限制）。
-- · 想撤销整个功能：drop table public.banned_devices;（前端会静默跳过设备校验）
-- · 想手动解封：delete from public.banned_devices where device='d-xxxxxxxx';
-- ============================================================

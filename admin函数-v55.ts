// Supabase Edge Function "admin" — v55
// = v54 + 好友状态标记：
//   1) 新增 action=people：任何已登录用户可取全量真实账号（来自 Auth），带 banned 标记；
//      已删账号不在 Auth 名单里，所以「加好友」永远不会再出现已删号。
//   2) 删号不再抹掉好友关系和昵称：把好友行 status 改为 deleted，保留 site_users 行作为墓碑
//      让好友端能显示「原名（该账户已删除）」；待处理的好友申请仍清掉。
//   3) list 不再回收 site_users（墓碑要留），只继续回填早期真实账号。
//   sendmsg/delmsg 等原有 action 全部保留。
//   凭据在 JSON body 里：{ token } 或 { pw }，前端不带 Authorization 头
//   管理员看名单：看不到站长/其他管理员（回 v30 行为，不做邮箱打码）
// Secrets: ADMIN_PW 必须；service key 走 SERVICE_KEY / SUPABASE_SERVICE_ROLE_KEY /
//          SUPABASE_SECRET_KEYS(JSON，平台自动注入)
// v34 新表：public.admin_messages（需先执行「管理消息-建表.sql」）
const OWNER_UID = "cfeb003c-559d-4c8f-8983-c053326a0359"; // 站长固定 uid
function getSecretKey() {
  let k = Deno.env.get("SERVICE_KEY") || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!k) {
    const raw = Deno.env.get("SUPABASE_SECRET_KEYS");
    if (raw) {
      try {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) k = arr[0];
        else if (typeof arr === "object" && arr) {
          k = arr.service_role || arr.default || Object.values(arr)[0];
        } else k = raw;
      } catch (_) {
        k = raw;
      }
    }
  }
  if (typeof k !== "string") k = "";
  return k;
}
function supabaseUrl() {
  return Deno.env.get("SUPABASE_URL") || "https://gzklfqztocejqxotjlnm.supabase.co";
}
async function uidByToken(token) {
  if (!token || typeof token !== "string") return null;
  const k = getSecretKey();
  try {
    const r = await fetch(supabaseUrl() + "/auth/v1/user", {
      headers: { Authorization: "Bearer " + token, apikey: k },
    });
    if (!r.ok) return null;
    const j = await r.json();
    return j && j.id ? j.id : null;
  } catch (e) {
    return null;
  }
}
async function staffUids() {
  const k = getSecretKey();
  try {
    const r = await fetch(supabaseUrl() + "/rest/v1/admin_staff?select=uid", {
      headers: { Authorization: "Bearer " + k, apikey: k },
    });
    if (!r.ok) return [];
    const arr = await r.json();
    return (Array.isArray(arr) ? arr : []).map((x) => x.uid).filter(Boolean);
  } catch (_) {
    return [];
  }
}
function isAdminPw(pw) {
  const adminPw = Deno.env.get("ADMIN_PW");
  return !!adminPw && pw === adminPw;
}
async function identify(body) {
  if (isAdminPw(body && body.pw)) return { role: "owner", uid: OWNER_UID, viaPw: true };
  const uid = await uidByToken(body && body.token);
  if (uid && uid === OWNER_UID) return { role: "owner", uid, viaPw: false };
  if (uid) {
    const staff = await staffUids();
    if (staff.includes(uid)) return { role: "staff", uid, viaPw: false };
  }
  return { role: "none", uid: uid || null, viaPw: false };
}
async function blocked(targetUid, actor) {
  if (targetUid === OWNER_UID) {
    return { ok: false, msg: "站长账号受保护，任何角色（含站长本人）都不能操作" };
  }
  if (actor.role === "staff") {
    const staff = await staffUids();
    if (staff.includes(targetUid)) {
      return { ok: false, msg: "管理员不能对其他管理员操作" };
    }
  }
  return { ok: true };
}
function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type, Authorization, apikey, X-Client-Id",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    },
  });
}
async function purgeExpiredBans() {
  const k = getSecretKey();
  try {
    await fetch(supabaseUrl() + "/rest/v1/bans?expires_at=lt.now&select=uid", {
      method: "DELETE",
      headers: { Authorization: "Bearer " + k, apikey: k, Prefer: "resolution=merge-duplicates" },
    });
  } catch (_) {}
}
async function deleteRestTable(queryWithFilter) {
  const k = getSecretKey();
  if (!k) return false;
  try {
    const r = await fetch(supabaseUrl() + "/rest/v1/" + queryWithFilter, {
      method: "DELETE",
      headers: { Authorization: "Bearer " + k, apikey: k, Prefer: "return=representation" },
    });
    return r.ok;
  } catch (_) {
    return false;
  }
}
async function patchRestTable(queryWithFilter, payload) {
  const k = getSecretKey();
  if (!k) return false;
  try {
    const r = await fetch(supabaseUrl() + "/rest/v1/" + queryWithFilter, {
      method: "PATCH",
      headers: { Authorization: "Bearer " + k, apikey: k, "Content-Type": "application/json", Prefer: "return=representation" },
      body: JSON.stringify(payload),
    });
    return r.ok;
  } catch (_) {
    return false;
  }
}
/* v55：删号时保留「已经是好友」的关系行并把 status 改成 deleted，好友端才能显示
   「原名（该账户已删除）」；尚未同意的 pending 申请仍删掉，避免幽灵申请。 */
async function markFriendRowsDeleted(uid) {
  const q = encodeURIComponent(uid);
  const a = await patchRestTable("friends?uid=eq." + q + "&status=eq.friend", { status: "deleted" });
  const b = await patchRestTable("friends?fid=eq." + q + "&status=eq.friend", { status: "deleted" });
  await deleteRestTable("friends?uid=eq." + q + "&status=eq.pending");
  await deleteRestTable("friends?fid=eq." + q + "&status=eq.pending");
  return a || b;
}
/* v54：site_users 原本只在登录时 upsert，早期账号（社交系统上线前注册、之后再没登录的）
   没有目录行，上榜「加好友」就不见了。管理后台 list 拿到的 auth 用户是权威全量，
   这里把缺的真实账号补回公开目录；已存在的行不覆盖（不动 last_seen / 用户自改的 avatar）。 */
async function fillDirectoryFromAuth(users) {
  const k = getSecretKey();
  if (!k || !Array.isArray(users) || !users.length) return 0;
  let existing = [];
  try {
    const r = await fetch(supabaseUrl() + "/rest/v1/site_users?select=uid", {
      headers: { Authorization: "Bearer " + k, apikey: k },
    });
    if (!r.ok) return 0;
    existing = await r.json();
  } catch (_) {
    return 0;
  }
  const have = new Set((Array.isArray(existing) ? existing : []).map((x) => x && x.uid).filter(Boolean));
  let added = 0;
  for (const u of users) {
    if (!u || !u.id || have.has(u.id)) continue;
    const um = u.user_metadata || {};
    const row = {
      uid: u.id,
      name: um.display_name || "",
      email: u.email || "",
      avatar: um.avatar || "",
      /* 老账号没有社交在线记录：用注册时间兜底，列表排序时排在最近活跃用户之后 */
      last_seen: u.created_at || new Date().toISOString(),
    };
    try {
      const r = await fetch(supabaseUrl() + "/rest/v1/site_users", {
        method: "POST",
        headers: { Authorization: "Bearer " + k, apikey: k, "Content-Type": "application/json", Prefer: "return=representation,resolution=merge-duplicates" },
        body: JSON.stringify(row),
      });
      if (r.ok) added++;
    } catch (_) {}
  }
  return added;
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type, Authorization, apikey, X-Client-Id",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      },
    });
  }
  if (req.method !== "POST") return json({ ok: false, msg: "请用 POST" }, 405);
  let body;
  try {
    body = await req.json();
  } catch (_) {
    return json({ ok: false, msg: "body 解析失败" }, 400);
  }
  const action = body.action;
  const k = getSecretKey();
  let ident;
  try {
    ident = await identify(body);
  } catch (_) {
    ident = { role: "none", uid: null, viaPw: false };
  }
  const role = ident.role;
  const needAuth = !["ping", "whoami", "people"].includes(action);
  if (needAuth && role === "none") {
    return json({ ok: false, msg: "口令错误或该账号未被任命为管理员" }, 401);
  }
  switch (action) {
    case "ping":
      return json({ ok: true, ts: Date.now(), role, keyLen: k.length });
    case "whoami":
      return json({ ok: role !== "none", role, uid: ident.uid, owner: OWNER_UID, viaPw: ident.viaPw, keyLen: k.length });
    case "people": {
      /* v55：全站真实账号（Auth 为权威名单）→ 已删号自动消失；同时下发封号标记。 */
      if (!ident.uid) return json({ ok: false, msg: "请先登录" }, 401);
      let authUsers = [];
      try {
        const r = await fetch(supabaseUrl() + "/auth/v1/admin/users?per_page=1000", {
          headers: { Authorization: "Bearer " + k, apikey: k },
        });
        if (r.ok) {
          const j = await r.json();
          authUsers = j && Array.isArray(j.users) ? j.users : [];
        }
      } catch (_) {}
      let dirRows = [], banRows = [];
      try {
        const r = await fetch(supabaseUrl() + "/rest/v1/site_users?select=uid,name,avatar,email,last_seen", {
          headers: { Authorization: "Bearer " + k, apikey: k },
        });
        if (r.ok) dirRows = await r.json();
      } catch (_) {}
      try {
        const r = await fetch(supabaseUrl() + "/rest/v1/bans?select=uid,expires_at", {
          headers: { Authorization: "Bearer " + k, apikey: k },
        });
        if (r.ok) banRows = await r.json();
      } catch (_) {}
      const dir = new Map();
      for (const p of (Array.isArray(dirRows) ? dirRows : [])) if (p && p.uid) dir.set(p.uid, p);
      const nowMs = Date.now();
      const bannedSet = new Set((Array.isArray(banRows) ? banRows : []).filter((b) => {
        if (!b || !b.uid) return false;
        const exp = b.expires_at ? (Date.parse(b.expires_at) || 0) : 0;
        return !exp || exp > nowMs;
      }).map((b) => b.uid));
      const out = (Array.isArray(authUsers) ? authUsers : []).map((u) => {
        const um = u.user_metadata || {}, pr = dir.get(u.id) || {};
        return {
          uid: u.id,
          name: pr.name || um.display_name || "",
          avatar: pr.avatar || um.avatar || "",
          email: u.email || pr.email || "",
          last_seen: pr.last_seen || u.created_at || "",
          banned: bannedSet.has(u.id),
        };
      }).filter((p) => p.uid && p.uid !== ident.uid);
      out.sort((a, b) => {
        const ta = a.last_seen || "", tb = b.last_seen || "";
        return ta < tb ? 1 : (ta > tb ? -1 : 0);
      });
      return json({ ok: true, users: out });
    }
    case "list": {
      await purgeExpiredBans();
      let users;
      try {
        const r = await fetch(supabaseUrl() + "/auth/v1/admin/users?per_page=1000", {
          headers: { Authorization: "Bearer " + k, apikey: k },
        });
        users = r.ok ? await r.json() : [];
      } catch (_) {
        users = [];
      }
      users = users && users.users ? users.users : [];
      /* v54：补齐早期真实老用户到公开目录（不再删 site_users：已删号的行要留作好友端墓碑）。 */
      let backfilled = 0;
      try {
        if (users.length < 1000) backfilled = await fillDirectoryFromAuth(users);
      } catch (_) {}
      let bans = [];
      try {
        const rb = await fetch(supabaseUrl() + "/rest/v1/bans?select=uid,reason,expires_at", {
          headers: { Authorization: "Bearer " + k, apikey: k },
        });
        if (rb.ok) bans = await rb.json();
      } catch (_) {
        bans = [];
      }
      const banMap = new Map();
      for (const b of bans || []) if (b.uid) banMap.set(b.uid, b);
      const staffList = await staffUids();
      const staffSet = new Set(staffList);
      let arr = users.map((u) => {
        const um = u.user_metadata || {};
        const am = u.app_metadata || {};
        const isOwner = u.id === OWNER_UID;
        const rr = isOwner ? "owner" : staffSet.has(u.id) ? "staff" : "";
        const ban = banMap.get(u.id);
        return {
          id: u.id, email: u.email || "", name: um.display_name || "", display_name: um.display_name || "",
          avatar: um.avatar || "", created_at: u.created_at || "", has_password: !!u.encrypted_password,
          role: rr, banned: !!ban, ban_reason: ban ? ban.reason || "" : "",
          ban_expires: ban ? ban.expires_at || "" : "", expires_at: ban ? ban.expires_at || "" : "",
          app_banned: !!am.banned,
        };
      });
      if (role === "staff") arr = arr.filter((x) => !x.role);
      // v52：顺带返回被封设备列表（管理后台设备分组头显示"已封"状态）+ 清理过期设备封禁
      let bannedDevices = [];
      try {
        const rd = await fetch(supabaseUrl() + "/rest/v1/banned_devices?select=device,reason,expires_at,name,label,created_at&order=created_at.desc", {
          headers: { Authorization: "Bearer " + k, apikey: k },
        });
        if (rd.ok) bannedDevices = await rd.json();
      } catch (_) {}
      try {
        await fetch(supabaseUrl() + "/rest/v1/banned_devices?expires_at=lt.now", {
          method: "DELETE", headers: { Authorization: "Bearer " + k, apikey: k },
        });
      } catch (_) {}
      return json({ ok: true, role, users: arr, staff: staffList, banned_devices: bannedDevices, backfilled });
    }
    case "ban": {
      const target = body.target || body.uid;
      const bl = await blocked(target, ident);
      if (!bl.ok) return json({ ok: false, msg: bl.msg }, 403);
      const hours = Number(body.hours) || 0;
      const expires_at = hours > 0 ? new Date(Date.now() + hours * 3600 * 1000).toISOString() : null;
      const reason = body.reason || "";
      try {
        const r = await fetch(supabaseUrl() + "/rest/v1/bans", {
          method: "POST",
          headers: { Authorization: "Bearer " + k, apikey: k, "Content-Type": "application/json", Prefer: "return=representation,resolution=merge-duplicates" },
          body: JSON.stringify({ uid: target, reason, expires_at }),
        });
        const out = r.ok ? await r.json() : [];
        return json({ ok: true, row: out[0] || null });
      } catch (e) { return json({ ok: false, msg: String(e) }, 500); }
    }
    case "unban": {
      const target = body.target || body.uid;
      const bl = await blocked(target, ident);
      if (!bl.ok) return json({ ok: false, msg: bl.msg }, 403);
      try {
        await fetch(supabaseUrl() + "/rest/v1/bans?uid=eq." + encodeURIComponent(target), {
          method: "DELETE", headers: { Authorization: "Bearer " + k, apikey: k, Prefer: "return=representation" },
        });
        return json({ ok: true });
      } catch (e) { return json({ ok: false, msg: String(e) }, 500); }
    }
    // ===== v34 新增：管理员/站长发通知（单向；target='*' 或空 = 全体广播）=====
    case "sendmsg": {
      const rawTarget = String(body.target || body.uid || "").trim();
      const msgText = String(body.text || "").trim();
      if (!msgText) return json({ ok: false, msg: "消息内容不能为空" }, 400);
      if (msgText.length > 2000) return json({ ok: false, msg: "消息最多 2000 字" }, 400);
      // 定向单人时也走 blocked 校验（不能给站长/其他管理员发）
      if (rawTarget && rawTarget !== "*") {
        const bl = await blocked(rawTarget, ident);
        if (!bl.ok) return json({ ok: false, msg: bl.msg }, 403);
      }
      // 广播：只有站长能发全体广播
      if ((!rawTarget || rawTarget === "*") && role !== "owner") {
        return json({ ok: false, msg: "只有站长能发全体广播，管理员请发给指定成员" }, 403);
      }
      const targetUid = (!rawTarget || rawTarget === "*") ? null : rawTarget;
      const senderName = role === "owner" ? "站长" : "管理员";
      try {
        const r = await fetch(supabaseUrl() + "/rest/v1/admin_messages", {
          method: "POST",
          headers: { Authorization: "Bearer " + k, apikey: k, "Content-Type": "application/json", Prefer: "return=representation" },
          body: JSON.stringify({ target_uid: targetUid, sender_name: senderName, body: msgText }),
        });
        const out = r.ok ? await r.json() : [];
        return json({ ok: r.ok, row: out[0] || null, msg: r.ok ? "已发送" : "发送失败" });
      } catch (e) { return json({ ok: false, msg: String(e) }, 500); }
    }
    // ===== v34 新增：成员删除自己收到的某条通知 =====
    case "delmsg": {
      const uid = ident.uid;
      if (!uid) return json({ ok: false, msg: "未登录" }, 401);
      const id = Number(body.id) || 0;
      if (!id) return json({ ok: false, msg: "缺少通知 id" }, 400);
      try {
        await fetch(supabaseUrl() + "/rest/v1/admin_messages?id=eq." + id + "&target_uid=eq." + encodeURIComponent(uid), {
          method: "DELETE", headers: { Authorization: "Bearer " + k, apikey: k, Prefer: "return=representation" },
        });
        return json({ ok: true });
      } catch (e) { return json({ ok: false, msg: String(e) }, 500); }
    }
    // ===== v52 新增：设备封禁（设备号不对应 auth 账号，只有管理员写，前端可读）=====
    case "ban_device": {
      const device = String(body.device || body.target || "").trim();
      if (!device) return json({ ok: false, msg: "缺少设备号" }, 400);
      const hours = Number(body.hours) || 0; // 0 = 永久
      const expires_at = hours > 0 ? new Date(Date.now() + hours * 3600 * 1000).toISOString() : null;
      const reason = String(body.reason || "").slice(0, 500);
      const name = String(body.name || "").slice(0, 60);
      const label = String(body.label || "").slice(0, 60);
      try {
        const r = await fetch(supabaseUrl() + "/rest/v1/banned_devices", {
          method: "POST",
          headers: { Authorization: "Bearer " + k, apikey: k, "Content-Type": "application/json", Prefer: "return=representation,resolution=merge-duplicates" },
          body: JSON.stringify({ device, reason, expires_at, name, label }),
        });
        if (!r.ok) return json({ ok: false, msg: "写入封禁失败 " + r.status + " " + (await r.text()).slice(0, 120) }, 500);
        const out = await r.json();
        return json({ ok: true, row: out[0] || null });
      } catch (e) { return json({ ok: false, msg: String(e) }, 500); }
    }
    case "unban_device": {
      const device = String(body.device || body.target || "").trim();
      if (!device) return json({ ok: false, msg: "缺少设备号" }, 400);
      try {
        await fetch(supabaseUrl() + "/rest/v1/banned_devices?device=eq." + encodeURIComponent(device), {
          method: "DELETE", headers: { Authorization: "Bearer " + k, apikey: k, Prefer: "return=representation" },
        });
        return json({ ok: true });
      } catch (e) { return json({ ok: false, msg: String(e) }, 500); }
    }
    case "list_banned_devices": {
      try {
        const r = await fetch(supabaseUrl() + "/rest/v1/banned_devices?select=device,reason,expires_at,name,label,created_at&order=created_at.desc", {
          headers: { Authorization: "Bearer " + k, apikey: k },
        });
        return json({ ok: true, devices: r.ok ? await r.json() : [] });
      } catch (_) { return json({ ok: true, devices: [] }); }
    }
    case "setpw": {
      const target = body.target || body.uid;
      const bl = await blocked(target, ident);
      if (!bl.ok) return json({ ok: false, msg: bl.msg }, 403);
      const newpw = String(body.password || "");
      if (newpw.length < 6) return json({ ok: false, msg: "新密码至少 6 位" }, 400);
      try {
        const r = await fetch(supabaseUrl() + "/auth/v1/admin/users/" + encodeURIComponent(target), {
          method: "PATCH", headers: { Authorization: "Bearer " + k, apikey: k, "Content-Type": "application/json" },
          body: JSON.stringify({ password: newpw }),
        });
        const j = r.ok ? await r.json() : {};
        return json({ ok: r.ok, msg: r.ok ? "已重置" : j.msg || "重置失败" });
      } catch (e) { return json({ ok: false, msg: String(e) }, 500); }
    }
    case "del": {
      const target = body.target || body.uid;
      const bl = await blocked(target, ident);
      if (!bl.ok) return json({ ok: false, msg: bl.msg }, 403);
      try {
        const r = await fetch(supabaseUrl() + "/auth/v1/admin/users/" + encodeURIComponent(target), { method: "DELETE", headers: { Authorization: "Bearer " + k, apikey: k } });
        /* v55：auth 删除成功后，保留 site_users 行作为墓碑（好友端显示原名），
           已是好友的关系改成 deleted（显示「该账户已删除」），仅清掉 pending 申请和封禁。 */
        if (r.ok) {
          const q = encodeURIComponent(target);
          await markFriendRowsDeleted(target);
          await deleteRestTable("bans?uid=eq." + q);
          await deleteRestTable("device_users?uid=eq." + q);
        }
        return json({ ok: r.ok });
      } catch (e) { return json({ ok: false, msg: String(e) }, 500); }
    }
    case "addstaff":
    case "delstaff": {
      if (role !== "owner") return json({ ok: false, msg: "只有站长能任命 / 撤销管理员" }, 403);
      const target = body.target || body.uid;
      try {
        if (action === "addstaff") {
          const r = await fetch(supabaseUrl() + "/rest/v1/admin_staff", {
            method: "POST",
            headers: { Authorization: "Bearer " + k, apikey: k, "Content-Type": "application/json", Prefer: "return=representation,resolution=merge-duplicates" },
            body: JSON.stringify({ uid: target, added_at: new Date().toISOString() }),
          });
          const out = r.ok ? await r.json() : [];
          return json({ ok: r.ok, row: out[0] || null });
        } else {
          await fetch(supabaseUrl() + "/rest/v1/admin_staff?uid=eq." + encodeURIComponent(target), {
            method: "DELETE", headers: { Authorization: "Bearer " + k, apikey: k, Prefer: "return=representation" },
          });
          return json({ ok: true });
        }
      } catch (e) { return json({ ok: false, msg: String(e) }, 500); }
    }
    default:
      return json({ ok: false, msg: "未知操作" }, 400);
  }
});

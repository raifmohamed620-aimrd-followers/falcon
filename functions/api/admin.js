// لوحة تحكم مصنع فالكون — دالة الحفظ والنشر + كلمة السر
// بتشتغل على Cloudflare Pages Functions.
// كلمة السر بتتحفظ مشفّرة (PBKDF2) في ملف admin-auth.json جوه ريبو الموقع.
// المحتوى بيتحفظ في data.js في نفس الريبو، و Cloudflare بينشر أوتوماتيك بعد الحفظ.

const REPO_DEFAULT = "raifmohamed620-aimrd-followers/falcon";
const BRANCH_DEFAULT = "main";
const AUTH_PATH = "admin-auth.json";
const MAX_JSON = 300 * 1024;
const MAX_IMAGE = 3 * 1024 * 1024;
const ITER = 150000;

function json(obj, status) {
  return new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-robots-tag": "noindex, nofollow"
    }
  });
}

function safeEqual(a, b) {
  a = String(a == null ? "" : a);
  b = String(b == null ? "" : b);
  if (a.length !== b.length) return false;
  let out = 0;
  for (let i = 0; i < a.length; i++) out |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return out === 0;
}

function bytesToHex(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i++) s += bytes[i].toString(16).padStart(2, "0");
  return s;
}

function hexToBytes(hex) {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.substr(i * 2, 2), 16);
  return out;
}

function b64utf8(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

async function pbkdf2(pw, saltHex, iter) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: hexToBytes(saltHex), iterations: iter, hash: "SHA-256" },
    key,
    256
  );
  return bytesToHex(new Uint8Array(bits));
}

function ghHeaders(env) {
  return {
    authorization: "Bearer " + env.GH_TOKEN,
    accept: "application/vnd.github+json",
    "user-agent": "falcon-admin",
    "x-github-api-version": "2022-11-28"
  };
}

function repoOf(env) {
  return env.GH_REPO || REPO_DEFAULT;
}
function branchOf(env) {
  return env.GH_BRANCH || BRANCH_DEFAULT;
}

async function ghGet(env, path) {
  const url = "https://api.github.com/repos/" + repoOf(env) + "/contents/" + path + "?ref=" + encodeURIComponent(branchOf(env));
  const res = await fetch(url, { headers: ghHeaders(env) });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error("github-read-" + res.status);
  const info = await res.json();
  const bin = atob(String(info.content || "").replace(/\s/g, ""));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const text = new TextDecoder().decode(bytes);
  return { text: text, sha: info.sha };
}

async function ghPut(env, path, contentBase64, message) {
  const url = "https://api.github.com/repos/" + repoOf(env) + "/contents/" + path;
  let sha;
  const cur = await fetch(url + "?ref=" + encodeURIComponent(branchOf(env)), { headers: ghHeaders(env) });
  if (cur.status === 200) {
    const info = await cur.json();
    sha = info.sha;
  } else if (cur.status !== 404) {
    return { ok: false, error: "github-read-" + cur.status };
  }
  const body = { message: message, content: contentBase64, branch: branchOf(env) };
  if (sha) body.sha = sha;
  const put = await fetch(url, {
    method: "PUT",
    headers: Object.assign({ "content-type": "application/json" }, ghHeaders(env)),
    body: JSON.stringify(body)
  });
  if (!put.ok) {
    const t = await put.text();
    return { ok: false, error: "github-write-" + put.status + ":" + t.slice(0, 200) };
  }
  const done = await put.json();
  return { ok: true, sha: done.commit && done.commit.sha };
}

async function readAuth(env) {
  try {
    const f = await ghGet(env, AUTH_PATH);
    if (!f) return null;
    const obj = JSON.parse(f.text);
    if (!obj || !obj.salt || !obj.hash) return null;
    return obj;
  } catch (e) {
    return null;
  }
}

async function verifyPassword(env, pw, auth) {
  if (!pw) return false;
  if (auth) {
    const h = await pbkdf2(String(pw), auth.salt, auth.iter || ITER);
    return safeEqual(h, auth.hash);
  }
  // لسه مفيش كلمة سر متعيّنة: بنقبل كلمة السر المؤقتة من إعدادات السيرفر
  return env.ADMIN_PASSWORD ? safeEqual(pw, env.ADMIN_PASSWORD) : false;
}

function buildDataFile(data) {
  const head =
    "/* ============================================================\n" +
    "   بيانات الموقع — بتتعدل من لوحة التحكم /admin\n" +
    "   (أي تعديل هنا من لوحة التحكم بينشر على الموقع أوتوماتيك)\n" +
    "   ============================================================ */\n";
  return head + "window.SITE_DATA = " + JSON.stringify(data, null, 2) + ";\n";
}

function cleanImageName(name) {
  const m = String(name || "").match(/^product-([1-9][0-9]?)\.(jpg|jpeg|png|webp)$/i);
  if (!m) return null;
  return "product-" + m[1] + "." + m[2].toLowerCase();
}

function randomHex(bytes) {
  const b = new Uint8Array(bytes);
  crypto.getRandomValues(b);
  return bytesToHex(b);
}

export async function onRequestPost({ request, env }) {
  if (!env.GH_TOKEN) return json({ ok: false, error: "server-not-configured" }, 500);

  let body;
  try {
    body = await request.json();
  } catch (e) {
    return json({ ok: false, error: "bad-json" }, 400);
  }

  const action = body.action;
  const auth = await readAuth(env);

  if (action === "status") {
    return json({ ok: true, hasPassword: !!auth, canSetup: !auth && !!env.ADMIN_SETUP_TOKEN });
  }

  if (action === "setpw") {
    const next = String(body.next || "");
    if (next.length < 8) return json({ ok: false, error: "short-password" }, 400);
    if (auth) {
      const cur = await verifyPassword(env, body.current, auth);
      if (!cur) return json({ ok: false, error: "wrong-password" }, 401);
    } else {
      if (!env.ADMIN_SETUP_TOKEN) return json({ ok: false, error: "setup-disabled" }, 403);
      if (!safeEqual(body.token, env.ADMIN_SETUP_TOKEN)) return json({ ok: false, error: "bad-token" }, 403);
    }
    const salt = randomHex(16);
    const hash = await pbkdf2(next, salt, ITER);
    const payload = JSON.stringify({ salt: salt, hash: hash, iter: ITER, updated: new Date().toISOString() }, null, 2);
    const res = await ghPut(env, AUTH_PATH, b64utf8(payload), "لوحة التحكم: تحديث كلمة السر");
    if (!res.ok) return json(res, 502);
    return json({ ok: true });
  }

  const ok = await verifyPassword(env, body.pw, auth);
  if (!ok) return json({ ok: false, error: "wrong-password" }, 401);

  if (action === "login") return json({ ok: true, hasPassword: !!auth });

  if (action === "save") {
    const data = body.data;
    if (!data || typeof data !== "object" || !Array.isArray(data.products)) {
      return json({ ok: false, error: "bad-data" }, 400);
    }
    const text = buildDataFile(data);
    if (text.length > MAX_JSON) return json({ ok: false, error: "too-big" }, 413);
    const res = await ghPut(env, "data.js", b64utf8(text), "لوحة التحكم: تحديث بيانات الموقع");
    if (!res.ok) return json(res, 502);
    return json({ ok: true, commit: res.sha });
  }

  if (action === "upload") {
    const name = cleanImageName(body.file);
    if (!name) return json({ ok: false, error: "bad-file-name" }, 400);
    const b64 = String(body.b64 || "").replace(/^data:[^,]*,/, "");
    if (!b64 || b64.length > MAX_IMAGE) return json({ ok: false, error: "bad-image" }, 400);
    const res = await ghPut(env, name, b64, "لوحة التحكم: صورة منتج " + name);
    if (!res.ok) return json(res, 502);
    return json({ ok: true, commit: res.sha });
  }

  return json({ ok: false, error: "unknown-action" }, 400);
}

export async function onRequestGet() {
  return json({ ok: false, error: "post-only" }, 405);
}

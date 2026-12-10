// لوحة تحكم مصنع فالكون — دالة الحفظ والنشر
// بتشتغل على Cloudflare Pages Functions. المحتوى بيتحفظ في data.js في نفس الريبو،
// و Cloudflare بينشر أوتوماتيك بعد الحفظ.
// الحماية: المسار السري + مفتاح في الهيدر (x-admin-key) + توكن جيت هاب اللي على السيرفر بس.

const REPO_DEFAULT = "raifmohamed620-aimrd-followers/falcon";
const BRANCH_DEFAULT = "main";
const ADMIN_KEY = "c279d044d2d1355c27c7791abf35533b458132e40a90c174";
const MAX_JSON = 300 * 1024;
const MAX_IMAGE = 3 * 1024 * 1024;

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

function b64utf8(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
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

function buildDataFile(data) {
  const head =
    "/* ============================================================\n" +
    "   بيانات الموقع — بتتعدل من لوحة التحكم\n" +
    "   (أي تعديل هنا من لوحة التحكم بينشر على الموقع أوتوماتيك)\n" +
    "   ============================================================ */\n";
  return head + "window.SITE_DATA = " + JSON.stringify(data, null, 2) + ";\n";
}

function cleanImageName(name) {
  const m = String(name || "").match(/^product-([1-9][0-9]?)\.(jpg|jpeg|png|webp)$/i);
  if (!m) return null;
  return "product-" + m[1] + "." + m[2].toLowerCase();
}

export async function onRequestPost({ request, env }) {
  if (!env.GH_TOKEN) return json({ ok: false, error: "server-not-configured" }, 500);

  const given = request.headers.get("x-admin-key") || "";
  if (!safeEqual(given, ADMIN_KEY)) return json({ ok: false, error: "not-found" }, 404);

  let body;
  try {
    body = await request.json();
  } catch (e) {
    return json({ ok: false, error: "bad-json" }, 400);
  }

  const action = body.action;

  if (action === "ping") return json({ ok: true });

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
  return json({ ok: false, error: "not-found" }, 404);
}

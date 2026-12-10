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


const SITE_URL = "https://falcon-electric.pages.dev/";

function priceNum(v) {
  const s = String(v == null ? "" : v).replace(/,/g, "").replace(/[^0-9.]/g, "");
  const n = parseFloat(s);
  return isFinite(n) ? String(n) : null;
}

function priceLabel(p) {
  const bits = [];
  if (p.piece) bits.push("سعر القطعة " + p.piece);
  if (p.carton) bits.push("كارتونة " + (p.cartonQtyShort || p.cartonQty || "") + " بـ" + p.carton);
  return bits.join("، ");
}

// بيولّد بلوك الـSEO (noscript + بيانات منظمة) اللي جوه index.html عشان الأسعار تفضل مظبوطة
function buildSeoBlock(data) {
  const prods = Array.isArray(data.products) ? data.products : [];
  const items = prods.map((p, i) => {
    const offer = {
      "@type": "Offer",
      priceCurrency: "EGP",
      availability: "https://schema.org/InStock",
      url: SITE_URL + "#products",
      seller: { "@type": "Organization", name: "مصنع فالكون" }
    };
    const pr = priceNum(p.piece);
    if (pr) offer.price = pr;
    return {
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "Product",
        name: p.name || "",
        description: p.desc || "",
        image: SITE_URL + (p.img || "product-1.jpg"),
        brand: { "@type": "Brand", name: "FALCON" },
        offers: offer
      }
    };
  });
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Store",
        "@id": SITE_URL + "#store",
        name: "مصنع فالكون",
        alternateName: "FALCON Magic Smart Pro",
        url: SITE_URL,
        image: SITE_URL + "logo.png",
        logo: SITE_URL + "logo.png",
        description: (data.brand && data.brand.description) || "",
        telephone: "+201026179641",
        priceRange: "1.5 - 1800 EGP",
        currenciesAccepted: "EGP",
        address: { "@type": "PostalAddress", streetAddress: "المقطم الهضبه الوسطي الحي الثامن وراء بنزينه وطنيه علي الدائري", addressLocality: "المقطم، القاهرة", addressCountry: "EG" },
        openingHoursSpecification: [
          {
            "@type": "OpeningHoursSpecification",
            dayOfWeek: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"],
            opens: "09:00",
            closes: "19:00"
          }
        ],
        sameAs: ["https://wa.me/201026179641"]
      },
      {
        "@type": "WebSite",
        "@id": SITE_URL + "#website",
        url: SITE_URL,
        name: "مصنع فالكون",
        inLanguage: "ar",
        publisher: { "@id": SITE_URL + "#store" }
      },
      { "@type": "ItemList", "@id": SITE_URL + "#products", name: "منتجات وأسعار مصنع فالكون", itemListElement: items }
    ]
  };
  let out = "\n<!--SEO:PRODUCTS:START-->\n";
  out += '<noscript>\n  <div class="seo-fallback" style="padding:14px;border:1px solid rgba(255,255,255,.14);border-radius:14px;margin-bottom:12px">\n';
  out += '    <h2 style="margin:0 0 10px;font-size:1.1rem">منتجاتنا وأسعارها</h2>\n    <ul style="margin:0;padding-inline-start:18px;line-height:2">\n';
  prods.forEach((p) => {
    out += "      <li><strong>" + (p.name || "") + "</strong> — " + priceLabel(p) + ". " + (p.desc || "") + "</li>\n";
  });
  out += '    </ul>\n    <p style="margin:10px 0 0">للطلب: <a href="tel:01026179641">01026179641</a> — <a href="https://wa.me/201026179641">واتساب</a></p>\n';
  out += "  </div>\n</noscript>\n";
  out += '<script type="application/ld+json">\n' + JSON.stringify(graph) + "\n</script>\n";
  out += "<!--SEO:PRODUCTS:END-->\n";
  return out;
}

async function ghGetText(env, path) {
  const url = "https://api.github.com/repos/" + repoOf(env) + "/contents/" + path + "?ref=" + encodeURIComponent(branchOf(env));
  const res = await fetch(url, { headers: ghHeaders(env) });
  if (!res.ok) return null;
  const info = await res.json();
  const bin = atob(String(info.content || "").replace(/\s/g, ""));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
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
    // نحدّث بلوك الـSEO في index.html كمان عشان الأسعار المعلنة في جوجل تفضل زي الموقع
    let seoOk = true;
    try {
      const html = await ghGetText(env, "index.html");
      if (html && html.indexOf("<!--SEO:PRODUCTS:START-->") !== -1) {
        const re = /<!--SEO:PRODUCTS:START-->[\s\S]*?<!--SEO:PRODUCTS:END-->\n?/;
        const next = html.replace(re, buildSeoBlock(data));
        if (next !== html) {
          const r2 = await ghPut(env, "index.html", b64utf8(next), "لوحة التحكم: تحديث بيانات SEO للمنتجات");
          seoOk = !!r2.ok;
        }
      }
    } catch (e) {
      seoOk = false;
    }
    return json({ ok: true, commit: res.sha, seo: seoOk });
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

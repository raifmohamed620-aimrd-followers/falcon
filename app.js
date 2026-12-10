/* ============================================================
   Falcon — سكربت الصفحة
   بيرسم الخدمات والأعمال والآراء من data.js وبيشغّل القائمة والفورم
   ============================================================ */
(function () {
  "use strict";

  var D = window.SITE_DATA || {};

  /* ---------- أيقونات ---------- */
  var ICONS = {
    cable: '<path d="M4 16c3 0 3-8 6-8s3 8 6 8 4-4 4-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="4" cy="16" r="1.6" fill="currentColor"/><circle cx="20" cy="12" r="1.6" fill="currentColor"/>',
    panel: '<rect x="4" y="3" width="16" height="18" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 8h3M13 8h3M8 12h3M13 12h3M8 16h3M13 16h3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    wrench: '<path d="M15.5 3.5a4.5 4.5 0 0 0-5.9 5.9L4 15v5h5l5.6-5.6a4.5 4.5 0 0 0 5.9-5.9l-2.9 2.9-2.9-2.9 2.9-2.9z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
    bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.5.4.8 1 .8 1.6V16h5.4v-.5c0-.6.3-1.2.8-1.6A6 6 0 0 0 12 3z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    shield: '<path d="M12 3l7 3v6c0 4.3-3 7.6-7 9-4-1.4-7-4.7-7-9V6l7-3z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M8.8 12.2l2.2 2.2 4.2-4.4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
    badge: '<circle cx="12" cy="9" r="5.2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M9 13.6L8 21l4-2.2 4 2.2-1-7.4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
    doc: '<path d="M7 3h7l4 4v14H7z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M14 3v4h4M9.5 13h5M9.5 16.5h5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    clock: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    box: '<path d="M3.5 8L12 4l8.5 4v8L12 20l-8.5-4V8z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M3.5 8L12 12l8.5-4M12 12v8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
    tag: '<path d="M11 3h7a3 3 0 0 1 3 3v7l-9.5 9.5a2 2 0 0 1-2.8 0L3 16.3a2 2 0 0 1 0-2.8L12.5 4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="16.5" cy="7.5" r="1.4" fill="currentColor"/>',
    bolt: '<path d="M13.5 2.5L5 14h5.5L10 21.5 18.5 10H13l.5-7.5z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>'
  };
  function svg(name, size) {
    return '<svg viewBox="0 0 24 24" width="' + (size || 24) + '" height="' + (size || 24) + '" aria-hidden="true">' + (ICONS[name] || ICONS.bolt) + "</svg>";
  }

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  /* ---------- روابط التواصل ---------- */
  var C = D.contact || {};
  function waLink(msg) {
    return "https://wa.me/" + (C.whatsapp || "") + "?text=" + encodeURIComponent(msg || C.waMessage || "");
  }

  /* ---------- الهوية ---------- */
  var brand = D.brand || {};
  document.title = brand.title || "Falcon";
  var md = document.querySelector('meta[name="description"]');
  if (md) md.setAttribute("content", brand.description || "");
  var ogt = document.querySelector('meta[property="og:title"]');
  if (ogt) ogt.setAttribute("content", brand.title || "");
  var ogd = document.querySelector('meta[property="og:description"]');
  if (ogd) ogd.setAttribute("content", brand.description || "");

  document.querySelectorAll('[data-bind="brand"]').forEach(function (n) { n.textContent = brand.name || "Falcon"; });
  document.querySelectorAll('[data-bind="brandAr"]').forEach(function (n) { n.textContent = brand.nameAr || ""; });
  document.querySelectorAll('[data-bind="tagline"]').forEach(function (n) { n.textContent = brand.tagline || ""; });
  document.querySelectorAll('[data-bind="phoneDisplay"]').forEach(function (n) { n.textContent = C.phoneDisplay || ""; });
  document.querySelectorAll('[data-bind="address"]').forEach(function (n) { n.textContent = C.address || ""; });
  document.querySelectorAll('[data-href="tel"]').forEach(function (n) { n.setAttribute("href", "tel:" + (C.phoneIntl || "")); });
  document.querySelectorAll('[data-href="wa"]').forEach(function (n) { n.setAttribute("href", waLink()); });

  /* ---------- شريط الأرقام ---------- */
  var statsRow = document.getElementById("statsRow");
  if (statsRow && D.stats) {
    D.stats.forEach(function (s) {
      statsRow.appendChild(el("div", "stat", "<strong>" + esc(s.n) + "</strong><span>" + esc(s.l) + "</span>"));
    });
  }

  /* ---------- الخدمات ---------- */
  var servicesGrid = document.getElementById("servicesGrid");
  if (servicesGrid && D.services) {
    D.services.forEach(function (s) {
      var card = el("article", "service reveal");
      card.innerHTML =
        '<div class="service-icon">' + svg(s.icon, 26) + "</div>" +
        "<h3>" + esc(s.title) + "</h3>" +
        "<p>" + esc(s.desc) + "</p>" +
        '<div class="price"><b>' + esc(s.price) + "</b>" + (s.unit ? "<small>" + esc(s.unit) + "</small>" : "") + "</div>";
      servicesGrid.appendChild(card);
    });
  }
  var pn = document.getElementById("pricesNote");
  if (pn) pn.textContent = D.pricesNote || "";

  /* ---------- عن المصنع ---------- */
  var about = D.about || {};
  var aK = document.querySelector('[data-bind="aboutKicker"]'); if (aK) aK.textContent = about.kicker || "";
  var aT = document.querySelector('[data-bind="aboutTitle"]'); if (aT) aT.textContent = about.title || "";
  var aS = document.querySelector('[data-bind="aboutSub"]'); if (aS) aS.textContent = about.sub || "";
  var aP = document.getElementById("aboutPoster");
  if (aP && about.poster) { aP.src = about.poster; aP.alt = about.title || ""; }
  var aboutPoints = document.getElementById("aboutPoints");
  if (aboutPoints && about.points) {
    about.points.forEach(function (pt) {
      var item = el("div", "about-point reveal");
      item.innerHTML =
        '<div class="ap-ico">' + svg(pt.icon, 22) + "</div>" +
        "<div><h3>" + esc(pt.title) + "</h3><p>" + esc(pt.desc) + "</p></div>";
      aboutPoints.appendChild(item);
    });
  }

  /* ---------- المنتجات ---------- */
  var productsGrid = document.getElementById("productsGrid");
  if (productsGrid && D.products) {
    D.products.forEach(function (p) {
      var card = el("article", "product reveal");
      var rows = "";
      if (p.piece) rows += '<li><span>سعر القطعة</span><b>' + esc(p.piece) + "</b></li>";
      if (p.carton) rows += '<li><span>كارتونة ' + esc(p.cartonQtyShort || p.cartonQty) + "</span><b>" + esc(p.carton) + "</b></li>";
      card.innerHTML =
        '<div class="product-media"><img src="' + esc(p.img) + '" alt="' + esc(p.name) + '" loading="lazy" width="1200" height="750"></div>' +
        '<div class="product-body">' +
          "<h3>" + esc(p.name) + "</h3>" +
          '<ul class="product-prices">' + rows + "</ul>" +
          '<p class="product-desc">' + esc(p.desc) + "</p>" +
          (D.shipping && D.shipping.short ? '<p class="product-ship">' + esc(D.shipping.short) + "</p>" : "") +
          '<a class="btn btn-primary btn-sm btn-block product-cta" href="' + waLink(p.wa) + '" target="_blank" rel="noopener">اطلب على واتساب</a>' +
        "</div>";
      productsGrid.appendChild(card);
    });
  }
  var pnote = document.getElementById("productsNote");
  if (pnote) pnote.textContent = D.productsNote || "";

  /* ---------- الشحن ---------- */
  var ship = D.shipping || {};
  var shipBar = document.getElementById("shipBar");
  if (shipBar && ship.label) {
    shipBar.innerHTML = '<span class="ship-ico" aria-hidden="true">' + svg("box", 18) + "</span>" +
      '<span class="ship-label">' + esc(ship.label) + "</span>" +
      '<b class="ship-cost">' + esc(ship.cost || "") + "</b>";
  }
  var shipContact = document.getElementById("shipContact");
  if (shipContact && ship.text) shipContact.textContent = ship.text;

  /* ---------- ليه إحنا ---------- */
  var whyList = document.getElementById("whyList");
  if (whyList && D.why) {
    D.why.forEach(function (w) {
      var item = el("div", "why-item reveal");
      item.innerHTML =
        '<div class="wi">' + svg(w.icon, 22) + "</div>" +
        "<div><h3>" + esc(w.title) + "</h3><p>" + esc(w.desc) + "</p></div>";
      whyList.appendChild(item);
    });
  }

  /* ---------- الخطوات ---------- */
  var stepsList = document.getElementById("stepsList");
  if (stepsList && D.steps) {
    D.steps.forEach(function (s, i) {
      var li = el("li", "step reveal");
      li.innerHTML = '<div class="num">' + (i + 1) + "</div><h3>" + esc(s.t) + "</h3><p>" + esc(s.d) + "</p>";
      stepsList.appendChild(li);
    });
  }

  /* ---------- الأعمال ---------- */
  var galleryGrid = document.getElementById("galleryGrid");
  if (galleryGrid && D.gallery) {
    D.gallery.forEach(function (g) {
      var fig = el("figure", "work reveal");
      fig.innerHTML =
        '<img src="' + esc(g.img) + '" alt="' + esc(g.title + " — " + g.place) + '" loading="lazy" width="1200" height="750">' +
        "<figcaption><strong>" + esc(g.title) + "</strong><span>" + esc(g.place) + "</span></figcaption>";
      galleryGrid.appendChild(fig);
    });
  }

  /* ---------- الآراء ---------- */
  var reviewsGrid = document.getElementById("reviewsGrid");
  if (reviewsGrid && D.testimonials) {
    D.testimonials.forEach(function (t) {
      var initials = (t.name || "").trim().split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0); }).join("");
      var card = el("article", "review reveal");
      card.innerHTML =
        '<div class="stars" aria-label="5 من 5">★★★★★</div>' +
        "<blockquote>" + esc(t.text) + "</blockquote>" +
        "<footer><span class=\"avatar\">" + esc(initials) + "</span>" +
        '<span class="who"><strong>' + esc(t.name) + "</strong><span>" + esc(t.place) + "</span></span></footer>";
      reviewsGrid.appendChild(card);
    });
  }

  /* ---------- المواعيد والمناطق ---------- */
  var hoursList = document.getElementById("hoursList");
  if (hoursList && C.hours) {
    C.hours.forEach(function (h) {
      hoursList.appendChild(el("li", null, "<b>" + esc(h.d) + "</b><span>" + esc(h.t) + "</span>"));
    });
  }
  var areasList = document.getElementById("areasList");
  if (areasList && D.areas) {
    D.areas.forEach(function (a) { areasList.appendChild(el("li", null, esc(a))); });
  }

  /* ---------- الفورم ---------- */
  var sel = document.getElementById("fService");
  if (sel && D.services) {
    D.services.forEach(function (s) {
      var o = document.createElement("option");
      o.value = s.title;
      o.textContent = s.title;
      sel.appendChild(o);
    });
    var other = document.createElement("option");
    other.value = "استفسار عام";
    other.textContent = "استفسار عام";
    sel.appendChild(other);
  }

  var form = document.getElementById("leadForm");
  var hint = document.getElementById("formHint");
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = (document.getElementById("fName").value || "").trim();
      var phone = (document.getElementById("fPhone").value || "").trim();
      var service = sel ? sel.value : "";
      var note = (document.getElementById("fNote").value || "").trim();

      if (name.length < 2 || phone.replace(/\D/g, "").length < 9) {
        hint.textContent = "اكتب اسمك ورقم موبايل صحيح الأول.";
        hint.classList.add("is-error");
        return;
      }
      var lines = [
        "السلام عليكم، عايز أحجز معاينة.",
        "الاسم: " + name,
        "الموبايل: " + phone,
        "الخدمة: " + service
      ];
      if (note) lines.push("تفاصيل: " + note);
      window.open(waLink(lines.join("\n")), "_blank", "noopener");
      hint.textContent = "لو واتساب مفتحش، كلمنا على " + (C.phoneDisplay || "");
      hint.classList.remove("is-error");
    });
  }

  /* ---------- القائمة على الموبايل ---------- */
  var header = document.getElementById("siteHeader");
  var toggle = document.getElementById("navToggle");
  if (toggle && header) {
    toggle.addEventListener("click", function () {
      var open = header.classList.toggle("nav-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    document.querySelectorAll("#nav a").forEach(function (a) {
      a.addEventListener("click", function () {
        header.classList.remove("nav-open");
        toggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* ---------- ظل الهيدر عند التمرير ---------- */
  var onScroll = function () {
    if (!header) return;
    header.classList.toggle("is-stuck", window.scrollY > 8);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- السنة ---------- */
  var y = document.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();

  /* ---------- ظهور تدريجي ---------- */
  var items = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    items.forEach(function (n, i) {
      n.style.transitionDelay = (Math.min(i % 6, 5) * 45) + "ms";
      io.observe(n);
    });
  } else {
    items.forEach(function (n) { n.classList.add("in"); });
  }
})();

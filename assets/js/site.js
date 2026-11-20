// Tilawah Key · design option "Night": the scroll-linked motion, in plain JavaScript (no GSAP, no Lenis). Without the
// `motion` class (reduced motion) only the menu, the progress bar and the reveals run, and the page simply stacks.
(function () {
  "use strict";
  var root = document.documentElement;
  var motion = root.classList.contains("motion");
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var wide = function () { return window.innerWidth > 900; };

  // Menu.
  var hdr = $("[data-hdr]");
  var menu = $("[data-menu]");
  var moreBtn = $("[data-more]");
  var moreLabel = $("[data-more-label]");
  function setMenu(open) {
    hdr.classList.toggle("is-open", open);
    menu.setAttribute("aria-expanded", String(open));
    if (moreBtn) { moreBtn.setAttribute("aria-expanded", String(open)); moreLabel.textContent = open ? "Close" : "More"; }
    root.classList.toggle("menu-open", open);
  }
  if (moreBtn) moreBtn.addEventListener("click", function () { setMenu(!hdr.classList.contains("is-open")); });
  menu.addEventListener("click", function () { setMenu(!hdr.classList.contains("is-open")); });
  $$(".hdr__nav a").forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });

  // Reveals.
  var reveals = $$("[data-reveal]");
  if ("IntersectionObserver" in window && motion) {
    // A row clipped to nothing never counts as visible, so rows that wipe in are watched through their list.
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var group = e.target._wipes;
        (group || [e.target]).forEach(function (el) { el.classList.add("is-in"); });
        io.unobserve(e.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    reveals.forEach(function (el) {
      if (el.getAttribute("data-reveal") !== "wipe") { io.observe(el); return; }
      var list = el.parentElement;
      if (!list._wipes) { list._wipes = []; io.observe(list); }
      el.style.transitionDelay = list._wipes.length * 0.09 + "s";
      list._wipes.push(el);
    });
  } else {
    reveals.forEach(function (el) { el.classList.add("is-in"); });
  }

  // The quotes run as a marquee: the list is doubled so it loops without a seam.
  var marquee = $("[data-marquee]");
  if (marquee && motion) {
    $$("li", marquee).forEach(function (li) {
      var c = li.cloneNode(true);
      c.setAttribute("aria-hidden", "true");
      marquee.appendChild(c);
    });
  }

  // The knockout word's letters, so the zoom can aim at the "l".
  var knockWord = $("[data-knock-layer] .again__word");
  if (knockWord) {
    knockWord.innerHTML = knockWord.textContent.split("").map(function (ch) { return "<span>" + ch + "</span>"; }).join("");
  }

  var bar = $(".progress");
  var hero = $("[data-hero]");
  var heroCard = $("[data-hero-card]");
  var letters = $$("[data-letters] span");
  var rails = $("[data-rails]");
  var track = $("[data-track]");
  var covers = $$(".cover", track);
  var knock = $("[data-knock]");
  var knockLayer = $("[data-knock-layer]");
  var knockCard = knock ? $(".again__card", knock) : null;
  var steps = $$("[data-steps] .step");
  var shots = $$("[data-gallery] .shot");
  var parallax = $$("[data-parallax]");

  function sizeRails() {
    if (!rails) return;
    if (motion && wide()) {
      var extra = Math.max(0, track.scrollWidth - window.innerWidth);
      rails.style.setProperty("--rails-h", Math.round(extra + window.innerHeight) + "px");
    } else {
      rails.style.removeProperty("--rails-h");
      track.style.transform = "";
      covers.forEach(function (c) { c.style.transform = ""; });
    }
  }

  function progressOf(el) {
    var r = el.getBoundingClientRect();
    var span = r.height - window.innerHeight;
    return clamp(-r.top / (span > 0 ? span : 1), 0, 1);
  }

  var ticking = false;
  function frame() {
    ticking = false;
    var vh = window.innerHeight, vw = window.innerWidth;
    var max = document.documentElement.scrollHeight - vh;
    bar.style.transform = "scaleX(" + (max > 0 ? window.scrollY / max : 0).toFixed(4) + ")";
    if (!motion) return;

    // Hero: the card settles back and tilts while "Tilawah" springs apart, letter by letter.
    if (hero && heroCard && getComputedStyle(heroCard).position === "sticky") {
      var p = progressOf(hero);
      heroCard.style.transform = "scale(" + (1 - 0.1 * p).toFixed(4) + ") rotate(" + (-1.6 * p).toFixed(3) + "deg)";
      letters.forEach(function (s, i) {
        var o = i - (letters.length - 1) / 2;
        var e = Math.pow(p, 1.4);
        s.style.transform = "translate(" + (o * 38 * e).toFixed(1) + "%," + (-(70 + Math.abs(o) * 40) * e).toFixed(1) + "%) rotate(" + (o * 16 * e).toFixed(2) + "deg)";
        s.style.opacity = String(clamp(1 - e * 1.25, 0, 1));
      });
    } else if (heroCard) {
      heroCard.style.transform = "";
      letters.forEach(function (s) { s.style.transform = ""; s.style.opacity = ""; });
    }

    // The rail moves sideways while its section is pinned; each cover leans as it passes.
    if (rails && wide()) {
      var rp = progressOf(rails);
      var extra = Math.max(0, track.scrollWidth - vw);
      track.style.transform = "translate3d(" + (-rp * extra).toFixed(1) + "px,0,0)";
      covers.forEach(function (c) {
        var r = c.getBoundingClientRect();
        var d = clamp((r.left + r.width / 2 - vw / 2) / (vw / 2), -1.5, 1.5);
        c.style.transform = "rotate(" + (d * -3.5).toFixed(2) + "deg) translateY(" + (Math.abs(d) * 18).toFixed(1) + "px)";
      });
    }

    // "Slow": zoom into the word until the photograph behind it fills the screen, then the card.
    if (knock) {
      var kp = progressOf(knock);
      var z = clamp((kp - 0.12) / 0.55, 0, 1);
      var l = $$("span", knockWord)[1];
      if (l) {
        if (!knockLayer._o) {
          // The origin is the letter's centre in the layer's own, unscaled, coordinates: measured once.
          knockLayer.style.transform = "none";
          var lr = l.getBoundingClientRect(), sr = knockLayer.getBoundingClientRect();
          knockLayer._o = [lr.left + lr.width / 2 - sr.left, lr.top + lr.height * 0.55 - sr.top];
          knockLayer.style.transformOrigin = knockLayer._o[0].toFixed(1) + "px " + knockLayer._o[1].toFixed(1) + "px";
        }
        knockLayer.style.transform = "scale(" + (1 + Math.pow(z, 2.4) * 26).toFixed(3) + ")";
      }
      knockCard.style.setProperty("--card-o", clamp((kp - 0.6) / 0.18, 0, 1).toFixed(3));
    }

    // Steps stack: each card settles back as the next one slides over it.
    steps.forEach(function (st, i) {
      var next = steps[i + 1];
      if (!next) { st.style.transform = ""; st.style.filter = ""; return; }
      var a = st.getBoundingClientRect(), b = next.getBoundingClientRect();
      var k = clamp(1 - (b.top - a.top) / a.height, 0, 1);
      st.style.transform = "scale(" + (1 - 0.07 * k).toFixed(4) + ") rotate(" + (-1.4 * k).toFixed(3) + "deg)";
      st.style.filter = "brightness(" + (1 - 0.3 * k).toFixed(3) + ")";
    });

    // Photographs drift at their own speeds.
    shots.concat(parallax).forEach(function (el) {
      if (!wide()) { el.style.translate = ""; return; }
      var r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      var sp = Number(el.getAttribute("data-speed")) || 0.08;
      el.style.translate = "0 " + ((r.top + r.height / 2 - vh / 2) * -sp).toFixed(1) + "px";
    });
  }
  function request() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  window.addEventListener("scroll", request, { passive: true });
  window.addEventListener("resize", function () { if (knockLayer) knockLayer._o = null; sizeRails(); request(); });
  sizeRails();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (knockLayer) knockLayer._o = null; sizeRails(); request(); });
  window.addEventListener("load", function () { sizeRails(); request(); });
  frame();

  // ---------- Phone (≤760px): the page as an app ----------
  var tabbar = $("[data-tabbar]");
  if (tabbar) {
    var tabLinks = $$("[data-tab]", tabbar);
    var showTabs = function () { tabbar.classList.toggle("is-shown", window.scrollY > window.innerHeight * 0.55); };
    window.addEventListener("scroll", showTabs, { passive: true });
    showTabs();
    if ("IntersectionObserver" in window) {
      var tabWatch = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          var tab = tabLinks.filter(function (a) { return a.getAttribute("data-tab") === entry.target.id; })[0];
          if (entry.isIntersecting) tabLinks.forEach(function (a) { a.classList.toggle("is-current", a === tab); });
          else if (tab) tab.classList.remove("is-current");
        });
      }, { rootMargin: "-40% 0px -55% 0px" });
      ["hero", "story", "rails", "prices", "slow", "steps", "week", "words", "gallery", "faq", "visit"].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) tabWatch.observe(el);
      });
    }
  }

  // The rail's covers lean and settle with their distance from the middle as you swipe, with dots beneath.
  var railDots = $('[data-dots="rails"]');
  if (railDots && track) {
    railDots.innerHTML = covers.map(function () { return "<i></i>"; }).join("");
    var dots = $$("i", railDots);
    var queued = false;
    var railFlow = function () {
      queued = false;
      if (wide()) return;
      var tr = track.getBoundingClientRect(), mid = tr.left + tr.width / 2, best = 0, bestD = Infinity;
      covers.forEach(function (c, i) {
        var r = c.getBoundingClientRect();
        var d = (r.left + r.width / 2 - mid) / r.width, k = clamp(d, -1.5, 1.5);
        c.style.transform = "rotate(" + (k * -4).toFixed(2) + "deg) translateY(" + (Math.abs(k) * 14).toFixed(1) + "px) scale(" + (1 - Math.min(Math.abs(k), 1) * 0.06).toFixed(3) + ")";
        if (Math.abs(d) < bestD) { bestD = Math.abs(d); best = i; }
      });
      dots.forEach(function (dot, i) { dot.classList.toggle("is-on", i === best); });
    };
    track.addEventListener("scroll", function () { if (!queued) { queued = true; requestAnimationFrame(railFlow); } }, { passive: true });
    window.addEventListener("resize", railFlow);
    window.addEventListener("load", railFlow);
    railFlow();
  }
})();

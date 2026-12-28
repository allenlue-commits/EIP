/* ===== 集中設定（之後只需改這兩個常數） =====
   DEMO_URL：Demo 網站網址決定後填入，例如 "https://demo.example.com"。
             目前 "#" 表示尚未推出，點擊顯示「即將推出」提示。
   FORM_ENDPOINT：聯絡表單服務 endpoint（Formspree 格式）。
             到 https://formspree.io 註冊、用自己的信箱建立表單後，
             把取得的 endpoint 貼進來，例如 "https://formspree.io/f/abcdwxyz"。
             未設定（空字串）時送出會顯示「表單尚未啟用」提示，不會假裝送出成功。 */
const DEMO_URL = "#";
const FORM_ENDPOINT = "https://formspree.io/f/mkjbqppg";

(function () {
  "use strict";
  var LANGS = ["zh-Hant", "zh-Hans", "en", "ja"];
  var HTML_LANG = { "zh-Hant": "zh-Hant", "zh-Hans": "zh-Hans", "en": "en", "ja": "ja" };
  /* 靜態語言頁：語言由頁面本身決定（window.PAGE_LANG），選單改跳到對應語言頁 */
  var PAGE_DIRS = { "zh-Hant": "", "zh-Hans": "zh-Hans/", "en": "en/", "ja": "ja/" };
  var current = LANGS.indexOf(window.PAGE_LANG) >= 0 ? window.PAGE_LANG : "zh-Hant";

  function dict() { return window.I18N[current] || window.I18N["zh-Hant"]; }
  function t(key) { return dict()[key] || window.I18N["zh-Hant"][key] || key; }

  function applyLang(lang) {
    current = LANGS.indexOf(lang) >= 0 ? lang : "zh-Hant";
    try { localStorage.setItem("flowsign-site-lang", current); } catch (e) {}
    document.documentElement.lang = HTML_LANG[current];
    document.title = t("metaTitle");
    var meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute("content", t("metaDesc"));
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      el.textContent = t(el.getAttribute("data-i18n"));
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach(function (el) {
      el.setAttribute("placeholder", t(el.getAttribute("data-i18n-placeholder")));
    });
    document.querySelectorAll("[data-i18n-aria]").forEach(function (el) {
      el.setAttribute("aria-label", t(el.getAttribute("data-i18n-aria")));
    });
    var sel = document.getElementById("langSelect");
    if (sel) sel.value = current;
  }

  var toastTimer = null;
  function toast(msg) {
    var el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 3600);
  }

  document.addEventListener("DOMContentLoaded", function () {
    applyLang(current);

    var sel = document.getElementById("langSelect");
    if (sel) sel.addEventListener("change", function () {
      try { localStorage.setItem("flowsign-site-lang", sel.value); } catch (e) {}
      var root = current === "zh-Hant" ? "" : "../";
      location.href = root + PAGE_DIRS[sel.value];
    });

    /* Demo 按鈕：DEMO_URL 設定後自動連過去，未設定顯示即將推出 */
    document.querySelectorAll(".demo-link").forEach(function (a) {
      if (DEMO_URL && DEMO_URL !== "#") {
        a.href = DEMO_URL;
        a.target = "_blank";
        a.rel = "noopener";
      } else {
        a.href = "#";
        a.addEventListener("click", function (ev) {
          ev.preventDefault();
          toast(t("demoComing"));
        });
      }
    });

    /* 手機選單 */
    var toggle = document.getElementById("navToggle");
    var nav = document.getElementById("mainNav");
    if (toggle && nav) {
      toggle.addEventListener("click", function () {
        var open = nav.classList.toggle("open");
        toggle.setAttribute("aria-expanded", String(open));
      });
      nav.querySelectorAll("a").forEach(function (a) {
        a.addEventListener("click", function () { nav.classList.remove("open"); });
      });
    }

    /* 捲動進場動畫 */
    var revealEls = document.querySelectorAll(".reveal");
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            io.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12 });
      revealEls.forEach(function (el) { io.observe(el); });
    } else {
      revealEls.forEach(function (el) { el.classList.add("visible"); });
    }

    /* 聯絡詢價表單：POST 到 FORM_ENDPOINT（Formspree 格式） */
    var form = document.getElementById("contactForm");
    if (form) {
      form.addEventListener("submit", function (ev) {
        ev.preventDefault();
        var err = document.getElementById("formError");
        function showError(msg) {
          if (err) { err.textContent = msg; err.hidden = !msg; }
        }
        var data = new FormData(form);
        var company = String(data.get("company") || "").trim();
        var name = String(data.get("name") || "").trim();
        var email = String(data.get("email") || "").trim();
        if (!company || !name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          showError(t("formRequired"));
          return;
        }
        if (!FORM_ENDPOINT) {
          showError("");
          toast(t("formNotEnabled"));
          return;
        }
        showError("");
        var btn = form.querySelector('button[type="submit"]');
        var original = btn ? btn.textContent : "";
        if (btn) { btn.disabled = true; btn.textContent = t("formSending"); }
        data.append("_subject", "[FlowSign 詢價] " + company);
        data.append("language", current);
        fetch(FORM_ENDPOINT, {
          method: "POST",
          body: data,
          headers: { "Accept": "application/json" }
        }).then(function (res) {
          if (!res.ok) throw new Error("HTTP " + res.status);
          form.reset();
          toast(t("formSuccess"));
        }).catch(function () {
          toast(t("formFail"));
        }).finally(function () {
          if (btn) { btn.disabled = false; btn.textContent = t("formSubmit") || original; }
        });
      });
    }
  });
})();

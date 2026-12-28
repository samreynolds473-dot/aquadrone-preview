(function () {
  "use strict";

  var STORAGE_KEY = "aq_cookie_consent_v1";
  var DEFAULT_DENIED = {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "denied",
    functionality_storage: "granted",
    security_storage: "granted",
    wait_for_update: 500
  };
  var GRANT_OPTIONAL = {
    ad_storage: "granted",
    ad_user_data: "granted",
    ad_personalization: "granted",
    analytics_storage: "granted"
  };
  var DENY_OPTIONAL = {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "denied"
  };

  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== "function") {
    window.gtag = function () {
      window.dataLayer.push(arguments);
    };
  }

  window.gtag("consent", "default", DEFAULT_DENIED);

  function isEnglish() {
    var lang = (document.documentElement.getAttribute("lang") || "").toLowerCase();
    return lang.indexOf("en") === 0;
  }

  function copy() {
    if (isEnglish()) {
      return {
        notice:
          "This site uses essential cookies to operate, and with your consent, analytics and advertising cookies (Google Analytics and Google Ads).",
        policy: "Privacy & Cookies",
        accept: "Accept all",
        essential: "Essential only",
        dialog: "Cookie consent"
      };
    }
    return {
      notice:
        "אתר זה משתמש בעוגיות הכרחיות לתפעולו, ובכפוף להסכמתכם גם בעוגיות ניתוח ופרסום (Google Analytics ו-Google Ads).",
      policy: "מדיניות פרטיות ועוגיות",
      accept: "אישור הכל",
      essential: "הכרחיים בלבד",
      dialog: "הסכמה לעוגיות"
    };
  }

  function readSaved() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (parsed && (parsed.choice === "all" || parsed.choice === "essential")) {
        return parsed;
      }
    } catch (err) {}
    return null;
  }

  function saveChoice(choice) {
    var payload = { choice: choice, updatedAt: new Date().toISOString() };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (err) {}
    return payload;
  }

  function applyConsent(choice) {
    window.gtag("consent", "update", choice === "all" ? GRANT_OPTIONAL : DENY_OPTIONAL);
  }

  function siteRootPrefix() {
    var path = window.location.pathname || "/";
    var marker = "/versions/banner-clean-swap-title-v2/";
    var idx = path.indexOf(marker);
    var rest = idx >= 0 ? path.slice(idx + marker.length) : path.replace(/^\//, "");
    if (!rest || rest.endsWith(".html") && rest.indexOf("/") === -1) return "";
    var parts = rest.split("/").filter(Boolean);
    if (parts.length && parts[parts.length - 1].indexOf(".") !== -1) parts.pop();
    var prefix = "";
    for (var i = 0; i < parts.length; i++) prefix += "../";
    return prefix;
  }

  function privacyHref() {
    var tagged = document.querySelector("script[data-privacy-href]");
    if (tagged && tagged.getAttribute("data-privacy-href")) {
      return tagged.getAttribute("data-privacy-href");
    }
    var existing = document.querySelector('.footer .aq-legal a[href*="privacy"]');
    if (existing && existing.getAttribute("href")) {
      return existing.getAttribute("href");
    }
    var prefix = siteRootPrefix();
    return isEnglish() ? prefix + "en/privacy/" : prefix + "privacy/";
  }

  var banner = null;

  function hideBanner() {
    if (!banner) return;
    banner.hidden = true;
    banner.setAttribute("aria-hidden", "true");
  }

  function showBanner() {
    ensureBanner();
    banner.hidden = false;
    banner.removeAttribute("aria-hidden");
    banner.setAttribute("tabindex", "-1");
    banner.focus();
  }

  function choose(choice) {
    var payload = saveChoice(choice);
    applyConsent(choice);
    hideBanner();
    try {
      document.dispatchEvent(
        new CustomEvent("aq:consent-updated", { detail: payload })
      );
    } catch (err) {}
  }

  function ensureBanner() {
    if (banner && document.body.contains(banner)) return banner;
    var t = copy();
    banner = document.createElement("div");
    banner.className = "aq-cookie-banner";
    banner.id = "aq-cookie-banner";
    banner.setAttribute("role", "dialog");
    banner.setAttribute("aria-modal", "false");
    banner.setAttribute("aria-labelledby", "aq-cookie-title");
    banner.setAttribute("aria-describedby", "aq-cookie-desc");
    banner.hidden = true;

    var title = document.createElement("p");
    title.id = "aq-cookie-title";
    title.className = "aq-cookie-sr";
    title.textContent = t.dialog;
    title.style.cssText =
      "position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);";

    var desc = document.createElement("p");
    desc.id = "aq-cookie-desc";
    desc.appendChild(document.createTextNode(t.notice + " "));
    var link = document.createElement("a");
    link.href = privacyHref();
    link.textContent = t.policy;
    desc.appendChild(link);

    var actions = document.createElement("div");
    actions.className = "aq-cookie-actions";

    var accept = document.createElement("button");
    accept.type = "button";
    accept.textContent = t.accept;
    accept.addEventListener("click", function () {
      choose("all");
    });

    var essential = document.createElement("button");
    essential.type = "button";
    essential.textContent = t.essential;
    essential.addEventListener("click", function () {
      choose("essential");
    });

    actions.appendChild(accept);
    actions.appendChild(essential);
    banner.appendChild(title);
    banner.appendChild(desc);
    banner.appendChild(actions);
    document.body.appendChild(banner);
    return banner;
  }

  function bindSettings() {
    document.querySelectorAll("[data-cookie-settings]").forEach(function (el) {
      if (el.getAttribute("data-aq-bound") === "1") return;
      el.setAttribute("data-aq-bound", "1");
      el.addEventListener("click", function (event) {
        event.preventDefault();
        showBanner();
      });
    });
  }

  window.openCookieSettings = function () {
    showBanner();
  };

  var saved = readSaved();
  if (saved && saved.choice === "all") {
    window.gtag("consent", "update", GRANT_OPTIONAL);
  }

  function initUi() {
    bindSettings();
    if (!saved) showBanner();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initUi);
  } else {
    initUi();
  }
})();

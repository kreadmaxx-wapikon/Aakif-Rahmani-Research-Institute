const I18N = (() => {
  const STORAGE_KEY = "lang";
  const LEGACY_KEY = "arri_lang";
  const SUPPORTED = [
    { code: "en", label: "English", dir: "ltr" },
    { code: "roman", label: "English Roman", dir: "ltr" },
    { code: "hi", label: "हिंदी", dir: "ltr" },
    { code: "ur", label: "اردو", dir: "rtl" },
    { code: "ar", label: "العربية", dir: "rtl" },
  ];

  let activeLang = "en";
  let dictionary = {};

  const getSavedLang = () => {
    const v = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_KEY);
    return SUPPORTED.some((s) => s.code === v) ? v : null;
  };

  const saveLang = (lang) => {
    // Keep legacy key for backward compatibility.
    localStorage.setItem(STORAGE_KEY, lang);
    localStorage.setItem(LEGACY_KEY, lang);
  };

  const getLangMeta = (lang) => SUPPORTED.find((s) => s.code === lang) || SUPPORTED[0];

  const fetchLocale = async (lang) => {
    const candidates = [`./locales/${lang}.json`, `locales/${lang}.json`, `/locales/${lang}.json`];
    let lastErr = null;
    for (const path of candidates) {
      try {
        const res = await fetch(path, { cache: "no-store" });
        if (res.ok) return await res.json();
        lastErr = new Error(`Locale not found at ${path}`);
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr || new Error(`Failed to load locale: ${lang}`);
  };

  const setDocDirection = (lang) => {
    const meta = getLangMeta(lang);
    document.documentElement.lang = lang;
    document.body.dir = meta.dir;
    document.body.classList.toggle("font-ar", meta.dir === "rtl");
  };

  const resolveKey = (obj, key) => {
    if (!key) return undefined;
    if (!key.includes(".")) return obj?.[key];
    return key.split(".").reduce((acc, part) => (acc ? acc[part] : undefined), obj);
  };

  const applyTextNodes = () => {
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      const val = resolveKey(dictionary, key);
      if (typeof val === "string") {
        el.textContent = val;
      } else if (el.dataset.default) {
        el.textContent = el.dataset.default;
      }
    });

    document.querySelectorAll("[data-i18n-html]").forEach((el) => {
      const key = el.getAttribute("data-i18n-html");
      const val = resolveKey(dictionary, key);
      if (typeof val === "string") {
        el.innerHTML = val;
      } else if (el.dataset.default) {
        el.innerHTML = el.dataset.default;
      }
    });

    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      const key = el.getAttribute("data-i18n-placeholder");
      const val = resolveKey(dictionary, key);
      if (typeof val === "string") {
        el.setAttribute("placeholder", val);
      } else if (el.dataset.default) {
        el.setAttribute("placeholder", el.dataset.default);
      }
    });
  };

  const applyNavLangSwitcher = () => {
    const selects = Array.from(document.querySelectorAll("[data-lang-switcher]"));
    if (!selects.length) return;
    for (const select of selects) {
      select.innerHTML = "";
      for (const s of SUPPORTED) {
        const opt = document.createElement("option");
        opt.value = s.code;
        opt.textContent = s.label;
        select.appendChild(opt);
      }
      select.value = activeLang;
    }
  };

  const applyActiveNavLink = () => {
    const hash = location.hash || "#home";
    document.querySelectorAll("[data-nav-link]").forEach((a) => {
      const href = (a.getAttribute("href") || "").toLowerCase();
      const isActive = href === hash.toLowerCase();
      a.classList.toggle("text-emerald-900", isActive);
      a.classList.toggle("font-semibold", isActive);
      a.classList.toggle("text-slate-800", !isActive);
      if (isActive) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
  };

  const applyAll = () => {
    setDocDirection(activeLang);
    applyTextNodes();
    applyNavLangSwitcher();
    applyActiveNavLink();
    document.dispatchEvent(new CustomEvent("i18n:updated", { detail: { lang: activeLang } }));
  };

  const setLanguage = async (lang, { persist = true } = {}) => {
    const meta = getLangMeta(lang);
    activeLang = meta.code;
    dictionary = await fetchLocale(activeLang);
    if (persist) saveLang(activeLang);
    applyAll();
  };

  const init = async () => {
    window.addEventListener("hashchange", applyActiveNavLink);
    const saved = getSavedLang();
    if (saved) {
      await setLanguage(saved, { persist: true });
      return { hasSavedLanguage: true, lang: saved };
    }
    // Default language for pre-selection UI; modal will still show.
    await setLanguage("en", { persist: false });
    return { hasSavedLanguage: false, lang: "en" };
  };

  const getSupported = () => [...SUPPORTED];
  const getActiveLang = () => activeLang;
  const t = (key) => resolveKey(dictionary, key);

  return { init, setLanguage, getSupported, getActiveLang, t, getSavedLang };
})();

window.I18N = I18N;


(() => {
  document.documentElement.classList.add("js");
  const $ = (q, root = document) => root.querySelector(q);
  const $$ = (q, root = document) => Array.from(root.querySelectorAll(q));
  const getLangModal = () => $("#languageModal") || $("#lang-modal");

  const openLangModal = () => {
    const modal = getLangModal();
    if (!modal) return;
    modal.classList.add("is-open");
    modal.classList.remove("is-closing");
    document.body.style.overflow = "hidden";
  };
  const closeLangModal = () => {
    const modal = getLangModal();
    if (!modal) return;
    modal.classList.add("is-closing");
    setTimeout(() => {
      modal.classList.remove("is-open", "is-closing");
      document.body.style.overflow = "";
    }, 260);
  };

  const initStickyNavbar = () => {
    const nav = $("#site-navbar");
    if (!nav) return;
    const set = () => nav.classList.toggle("is-sticky", window.scrollY > 8);
    set();
    window.addEventListener("scroll", set, { passive: true });
  };

  const initReveal = () => {
    const items = $$(".reveal");
    if (!items.length) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    items.forEach((it) => io.observe(it));
  };

  const initSmoothAnchors = () => {
    document.addEventListener("click", (e) => {
      const link = e.target.closest("a[href^='#']");
      if (!link) return;
      const id = link.getAttribute("href");
      if (!id || id === "#") return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      if (history.replaceState) history.replaceState(null, "", id);
      window.dispatchEvent(new HashChangeEvent("hashchange"));
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const initMobileMenu = () => {
    const btn = $("#nav-toggle");
    const panel = $("#nav-panel");
    if (!btn || !panel) return;
    const close = () => { panel.classList.add("hidden"); btn.setAttribute("aria-expanded", "false"); };
    const open = () => { panel.classList.remove("hidden"); btn.setAttribute("aria-expanded", "true"); };
    close();
    btn.addEventListener("click", () => panel.classList.contains("hidden") ? open() : close());
    panel.addEventListener("click", (e) => { if (e.target.closest("a")) close(); });
  };

  const initCounters = () => {
    const counters = $$("[data-counter]");
    if (!counters.length) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const max = Number(el.getAttribute("data-counter")) || 0;
        const start = performance.now();
        const duration = 1200;
        const tick = (now) => {
          const p = Math.min((now - start) / duration, 1);
          el.textContent = `${Math.floor(max * p)}+`;
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        io.unobserve(el);
      });
    }, { threshold: 0.6 });
    counters.forEach((c) => io.observe(c));
  };


  const initLang = async () => {
    const initState = await window.I18N.init();
    if (!initState.hasSavedLanguage) openLangModal();

    document.addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-lang]");
      if (!btn) return;
      const lang = btn.getAttribute("data-lang");
      if (!lang) return;
      await window.selectLanguage(lang);
    });

    document.addEventListener("change", async (e) => {
      const select = e.target.closest("[data-lang-switcher]");
      if (!select) return;
      await window.I18N.setLanguage(select.value, { persist: true });
    });
  };

  const init = async () => {
    initStickyNavbar();
    initSmoothAnchors();
    initMobileMenu();
    initReveal();
    initCounters();
    await initLang();
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  window.showLanguageModal = openLangModal;
  window.hideLanguageModal = closeLangModal;
  window.selectLanguage = async (lang) => {
    try {
      await window.I18N.setLanguage(lang, { persist: true });
      document.body.dir = (lang === "ur" || lang === "ar") ? "rtl" : "ltr";
      closeLangModal();
    } catch (err) {
      // Keep UX functional even if locale fetch fails in restrictive environments.
      localStorage.setItem("lang", lang);
      localStorage.setItem("arri_lang", lang);
      document.body.dir = (lang === "ur" || lang === "ar") ? "rtl" : "ltr";
      closeLangModal();
      console.error("Language load failed:", err);
    }
  };
})();


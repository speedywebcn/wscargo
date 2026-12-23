(function () {
  const slides = [...document.querySelectorAll(".hero-slide")];
  const dots = [...document.querySelectorAll(".dots button")];
  let index = 0;
  function show(next) {
    if (!slides.length) return;
    index = (next + slides.length) % slides.length;
    slides.forEach((slide, i) => slide.classList.toggle("active", i === index));
    dots.forEach((dot, i) => dot.classList.toggle("active", i === index));
  }
  document.querySelector("[data-hero-prev]")?.addEventListener("click", () => show(index - 1));
  document.querySelector("[data-hero-next]")?.addEventListener("click", () => show(index + 1));
  dots.forEach((dot, i) => dot.addEventListener("click", () => show(i)));
  if (slides.length > 1) setInterval(() => show(index + 1), 6000);

  const toggle = document.querySelector("[data-nav-toggle]");
  toggle?.addEventListener("click", () => {
    document.querySelector(".nav")?.classList.toggle("open");
    document.querySelector(".search")?.classList.toggle("open");
  });

  const navDetails = [...document.querySelectorAll(".nav details")];
  const desktopNav = () => window.matchMedia("(min-width: 1201px)").matches;
  const closeNavMenus = (except) => {
    navDetails.forEach((item) => {
      if (item !== except) item.open = false;
    });
  };
  navDetails.forEach((details) => {
    const summary = details.querySelector("summary");
    let hoverTimer = 0;
    let pointerClick = false;
    details.addEventListener("toggle", () => {
      if (details.open) closeNavMenus(details);
    });
    details.addEventListener("mouseenter", () => {
      if (!desktopNav()) return;
      window.clearTimeout(hoverTimer);
      closeNavMenus(details);
      details.open = true;
    });
    details.addEventListener("mouseleave", () => {
      if (!desktopNav()) return;
      hoverTimer = window.setTimeout(() => {
        details.open = false;
      }, 120);
    });
    summary?.addEventListener("pointerdown", () => {
      pointerClick = true;
    });
    summary?.addEventListener("click", (event) => {
      if (!desktopNav() || !pointerClick || !window.matchMedia("(hover: hover)").matches) {
        pointerClick = false;
        return;
      }
      event.preventDefault();
      closeNavMenus(details);
      details.open = true;
      pointerClick = false;
    });
  });
  document.addEventListener("click", (event) => {
    if (!event.target.closest(".nav details")) closeNavMenus();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeNavMenus();
  });
  window.addEventListener("resize", () => {
    if (!desktopNav()) closeNavMenus();
  });

  const lightbox = document.querySelector(".lightbox");
  const lightboxImg = lightbox?.querySelector("img");
  document.querySelectorAll("[data-full]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!lightbox || !lightboxImg) return;
      lightboxImg.src = btn.getAttribute("data-full");
      lightboxImg.alt = btn.querySelector("img")?.alt || "";
      lightbox.classList.add("open");
    });
  });
  lightbox?.addEventListener("click", () => {
    lightbox.classList.remove("open");
    if (lightboxImg) {
      lightboxImg.removeAttribute("src");
      lightboxImg.alt = "";
    }
  });

  const toTop = document.querySelector(".to-top");
  window.addEventListener("scroll", () => {
    toTop?.classList.toggle("show", window.scrollY > 400);
  });
  toTop?.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

  const form = document.querySelector("[data-contact-form]");
  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    const honey = form.querySelector('[name="_honey"]');
    if (honey && honey.value) return;

    const inbox = form.getAttribute("data-inbox") || "zhuang@wscargo.com";
    const data = {};
    new FormData(form).forEach((value, key) => {
      data[key] = String(value);
    });
    const name = String(data.name || "").trim();
    const email = String(data.email || "").trim();
    const message = String(data.message || "").trim();
    const lang = document.documentElement.lang.startsWith("zh") ? "zh" : "en";
    const subject = (lang === "zh" ? "网站留言 — " : "Website inquiry — ") + name;
    const body = `Name: ${name}\nEmail: ${email}\n\n${message}`;
    data.name = name;
    data.email = email;
    data.message = message;
    data._subject = subject;
    data._replyto = email;

    const status = form.querySelector("[data-form-status]");
    const mailto = status?.querySelector("[data-mailto]");
    if (mailto) {
      mailto.href = `mailto:${inbox}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    }
    const showStatus = (title, note) => {
      if (!status) return;
      const titleEl = status.querySelector("strong");
      const noteEl = status.querySelector("p");
      if (titleEl) titleEl.textContent = title;
      if (noteEl) noteEl.textContent = note;
      status.hidden = false;
      status.scrollIntoView({ behavior: "smooth", block: "center" });
    };

    const submitBtn = form.querySelector('button[type="submit"]');
    const originalText = submitBtn ? submitBtn.textContent : "";
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = form.getAttribute("data-sending") || originalText;
    }

    fetch(`https://formsubmit.co/ajax/${encodeURIComponent(inbox)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(data),
    })
      .then((res) =>
        res.json().then(
          (payload) => ({ ok: res.ok, payload }),
          () => ({ ok: res.ok, payload: {} })
        )
      )
      .then(({ payload }) => {
        const succeeded = payload && (payload.success === true || payload.success === "true");
        if (succeeded) {
          form.reset();
          if (submitBtn) submitBtn.textContent = form.getAttribute("data-sent-btn") || originalText;
          showStatus(form.getAttribute("data-sent-title"), form.getAttribute("data-sent-note"));
          return;
        }
        const reason = payload?.message
          ? `${form.getAttribute("data-fail-note")} (${payload.message})`
          : form.getAttribute("data-fail-note");
        showStatus(form.getAttribute("data-fail-title"), reason);
      })
      .catch(() => {
        showStatus(form.getAttribute("data-net-title"), form.getAttribute("data-fail-note"));
      })
      .finally(() => {
        if (!submitBtn) return;
        submitBtn.disabled = false;
        setTimeout(() => {
          submitBtn.textContent = originalText;
        }, 3000);
      });
  });

  const searchRoot = document.querySelector("[data-search-page]");
  if (searchRoot) {
    const params = new URLSearchParams(location.search);
    const q = (params.get("q") || "").trim().toLowerCase();
    const input = searchRoot.querySelector("input[name=q]");
    if (input && q) input.value = params.get("q");
    const hint = searchRoot.querySelector("[data-search-hint]");
    if (hint && q) hint.hidden = true;
    const lang = document.documentElement.lang.startsWith("zh") ? "zh" : "en";
    fetch("/search-index.json")
      .then((res) => res.json())
      .then((items) => {
        const box = searchRoot.querySelector("[data-search-results]");
        if (!q) return;
        const hits = items.filter((item) => item.lang === lang && item.text.toLowerCase().includes(q));
        if (!hits.length) {
          box.innerHTML = `<p>${searchRoot.getAttribute("data-empty")}</p>`;
          return;
        }
        box.innerHTML = hits
          .map((item) => `<article class="card"><div class="body"><h3><a href="${item.url}">${item.title}</a></h3><p>${item.summary}</p></div></article>`)
          .join("");
      });
  }
})();

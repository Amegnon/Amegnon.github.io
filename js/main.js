/* =====================================================================
   PORTFOLIO — script commun à toutes les pages.
   Chaque fonction ne s'active que si la page contient ce qu'elle anime.
   Le contenu reste lisible si GSAP ne charge pas.
   ===================================================================== */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const ROOT = document.body.dataset.root || "";
  const G = window.gsap;
  const ST = window.ScrollTrigger;
  const anim = !!(G && ST) && !reduce;
  if (anim) G.registerPlugin(ST);

  /* ---------- Découpage des titres en lettres, des paragraphes en mots ---------- */
  $$(".split").forEach((el) => {
    const t = el.textContent;
    el.textContent = "";
    [...t].forEach((c) => {
      const s = document.createElement("span");
      s.className = "ch";
      s.textContent = c === " " ? " " : c;
      el.appendChild(s);
    });
  });
  const words = [];
  const splitWords = (node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
          const w = document.createElement("span");
          w.className = "w";
          w.textContent = part;
          words.push(w);
          frag.appendChild(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && !n.classList.contains("inline-img")) splitWords(n);
      else if (n.nodeType === 1) words.push(n);
    });
  };
  $$(".reveal-words").forEach(splitWords);

  /* ---------- Menu mobile ---------- */
  const menuBtn = $(".menu-btn");
  const menu = $("#menu");
  if (menuBtn && menu) {
    const setMenu = (open) => {
      menu.hidden = !open;
      menuBtn.setAttribute("aria-expanded", String(open));
      menuBtn.textContent = open ? "fermer" : "menu";
      document.body.classList.toggle("menu-open", open);
    };
    menuBtn.addEventListener("click", () => setMenu(menu.hidden));
    menu.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
    addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) setMenu(false); });
  }

  /* ---------- Barre de progression ---------- */
  const prog = $("#progress");
  if (prog) {
    let ticking = false;
    const update = () => {
      const h = document.documentElement.scrollHeight - innerHeight;
      prog.style.transform = `scaleX(${h > 0 ? scrollY / h : 0})`;
      ticking = false;
    };
    addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  }

  /* ---------- En-tête clair sur les sections sombres ---------- */
  // On regarde directement quelle section se trouve sous l'en-tête (à 40 px du haut).
  const darks = $$(".char");
  if (darks.length) {
    let pending = false;
    const check = () => {
      pending = false;
      const y = 40;
      const dark = darks.some((d) => { const r = d.getBoundingClientRect(); return r.top <= y && r.bottom > y; });
      document.body.classList.toggle("on-dark", dark);
    };
    const schedule = () => { if (!pending) { pending = true; requestAnimationFrame(check); } };
    addEventListener("scroll", schedule, { passive: true });
    addEventListener("resize", schedule);
    check();
  }

  /* ---------- Intro (accueil) ---------- */
  const loader = $("#loader");
  const heroChars = $$(".hero .ch");
  const arrow = $(".hero__note path");
  const playHero = (tl) => {
    tl.to(".hero__art", { opacity: 1, scale: 1, duration: 1.4, ease: "power3.out" }, 0)
      .to(heroChars, { yPercent: 0, duration: 1, ease: "power4.out", stagger: 0.022 }, 0.05)
      .to(".hero__role .amp", { opacity: 1, scale: 1, rotate: 0, duration: 0.8, ease: "back.out(2)" }, 0.5)
      .to(".hero__badge", { scale: 1, rotate: 0, duration: 1.1, ease: "elastic.out(1, 0.6)" }, 0.35)
      .to(["[data-fade]", ".hero__scroll"], { opacity: 1, y: 0, duration: 0.7, stagger: 0.08, ease: "power3.out" }, 0.4)
      .to(".hero__note", { opacity: 1, duration: 0.3 }, 0.9)
      .to(arrow, { strokeDashoffset: 0, duration: 0.8, ease: "power2.inOut" }, 0.9);
  };
  if ($(".hero")) {
    if (anim) {
      G.set(heroChars, { yPercent: 115 });
      G.set(".hero__role .amp", { opacity: 0, scale: 0.4, rotate: -30 });
      G.set(["[data-fade]", ".hero__scroll"], { opacity: 0, y: 24 });
      G.set(".hero__badge", { scale: 0, rotate: -120 });
      G.set(".hero__art", { opacity: 0, scale: 1.06 });
      if (arrow) { const len = arrow.getTotalLength(); G.set(arrow, { strokeDasharray: len, strokeDashoffset: len }); }
      G.set(".hero__note", { opacity: 0 });
    }
    const showLoader = loader && anim && getComputedStyle(loader).display !== "none";
    if (showLoader) {
      try { sessionStorage.setItem("intro-vue", "1"); } catch (e) {}
      const count = $("#count");
      const c = { v: 0 };
      const tl = G.timeline();
      tl.to(c, { v: 100, duration: 0.9, ease: "power2.inOut", onUpdate: () => (count.textContent = String(Math.round(c.v)).padStart(3, "0")) })
        .to(loader, { yPercent: -115, duration: 0.8, ease: "power4.inOut" }, "+=0.1")
        .add(() => loader.remove());
      const hero = G.timeline({ paused: true });
      playHero(hero);
      tl.add(() => hero.play(), "-=0.45");
    } else {
      if (loader) loader.remove();
      if (anim) playHero(G.timeline({ delay: 0.05 }));
    }
  }

  /* ---------- En-tête des pages intérieures ---------- */
  if (anim && $(".p-hero")) {
    G.from(".p-hero h1 .ch", { yPercent: 115, duration: 1, ease: "power4.out", stagger: 0.028, delay: 0.05 });
    G.from(".p-hero [data-in]", { y: 28, opacity: 0, duration: 0.8, ease: "power3.out", stagger: 0.07, delay: 0.25 });
    if ($(".p-cover .shot")) G.from(".p-cover .shot", { y: 100, rotate: -3, opacity: 0, duration: 1.2, ease: "power3.out", delay: 0.4 });
    if ($(".p-cover .phone")) {
      G.from(".p-cover .phone", { y: 140, rotate: 12, opacity: 0, duration: 1.2, ease: "power3.out", delay: 0.6 });
      G.to(".p-cover .phone", { yPercent: -16, ease: "none", scrollTrigger: { trigger: ".p-cover", start: "top 60%", end: "bottom top", scrub: true } });
    }
  }

  /* ---------- Révélations au scroll ---------- */
  if (anim) {
    const from = (sel, vars, trigger, start = "top 85%") => {
      const els = typeof sel === "string" ? $$(sel) : sel;
      if (!els.length) return;
      G.from(els, { ...vars, scrollTrigger: { trigger: trigger || els[0], start } });
    };
    if ($(".hero__art")) G.to(".hero__art", { yPercent: 12, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
    if ($(".hero__ring")) G.to(".hero__ring", { rotate: "+=240", ease: "none", scrollTrigger: { trigger: "body", start: "top top", end: "bottom bottom", scrub: 0.6 } });
    if (words.length) G.fromTo(words, { opacity: 0.14 }, { opacity: 1, ease: "none", stagger: 0.1, scrollTrigger: { trigger: ".reveal-words", start: "top 78%", end: "bottom 45%", scrub: true } });
    $$("[data-count]").forEach((el) => {
      const o = { v: 0 };
      G.to(o, { v: +el.dataset.count, duration: 1.5, ease: "power3.out", onUpdate: () => (el.textContent = String(Math.round(o.v)).padStart(2, "0")), scrollTrigger: { trigger: el, start: "top 88%", once: true } });
    });
    $$(".label, .big, .certs__count, [data-reveal]").forEach((el) => from([el], { y: 50, opacity: 0, duration: 0.9, ease: "power3.out", clearProps: "transform,opacity" }, el, "top 88%"));
    $$(".card-grid").forEach((grid) => from([...grid.children], { y: 140, opacity: 0, rotate: () => G.utils.random(-14, 14), duration: 1, ease: "power3.out", stagger: 0.09, clearProps: "transform,opacity", onComplete: () => [...grid.children].forEach((s) => s.classList.add("is-ready")) }, grid, "top 85%"));
    from(".case > *", { y: 60, opacity: 0, duration: 0.85, ease: "power3.out", stagger: 0.07, clearProps: "transform,opacity" }, ".cases", "top 82%");
    from(".table tbody tr", { y: 30, opacity: 0, duration: 0.7, ease: "power3.out", stagger: 0.06, clearProps: "transform,opacity" }, ".table", "top 85%");
    from(".about__grid > *", { y: 70, opacity: 0, duration: 1, ease: "power3.out", stagger: 0.12, clearProps: "transform,opacity" }, ".about__grid");
    from(".p-sec-list li, .contact__list li", { y: 36, opacity: 0, duration: 0.75, ease: "power3.out", stagger: 0.07, clearProps: "transform,opacity" }, ".p-sec-list, .contact__list");
    from(".p-chips span, .pills span", { y: 24, opacity: 0, rotate: () => G.utils.random(-10, 10), duration: 0.6, ease: "back.out(2)", stagger: 0.035, clearProps: "transform,opacity" }, ".p-chips, .pills", "top 90%");
    from(".p-gallery figure", { y: 120, opacity: 0, rotate: () => G.utils.random(-8, 8), duration: 1, ease: "power3.out", stagger: 0.14, clearProps: "transform,opacity" }, ".p-gallery");
    from(".contact__title .ch", { yPercent: 115, duration: 1, ease: "power4.out", stagger: 0.03 }, ".contact__title");
    from(".p-next__name .ch", { yPercent: 115, duration: 0.9, ease: "power4.out", stagger: 0.025 }, ".p-next", "top 75%");
    if ($(".contact__art")) G.fromTo(".contact__art", { yPercent: -6 }, { yPercent: 5, ease: "none", scrollTrigger: { trigger: ".contact", start: "top bottom", end: "bottom bottom", scrub: true } });
  } else {
    $$(".card-grid > *").forEach((s) => s.classList.add("is-ready"));
  }

  /* ---------- Bandeaux d'outils : défilement continu, plus vite quand on scrolle ---------- */
  const bands = $$(".marquee").map((m) => ({ el: m, track: $(".marquee__track", m), dir: +m.dataset.dir || -1, x: +m.dataset.dir > 0 ? -50 : 0, hover: false, visible: false }));
  if (bands.length) {
    bands.forEach((b) => {
      b.el.addEventListener("mouseenter", () => (b.hover = true));
      b.el.addEventListener("mouseleave", () => (b.hover = false));
    });
    let lastY = scrollY, boost = 0, prev = performance.now(), running = false;
    const BASE = reduce ? 0.6 : 2.2;
    const run = (now) => {
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      const dy = scrollY - lastY;
      lastY = scrollY;
      boost += (Math.min(40, Math.abs(dy) * 0.9) - boost) * 0.1;
      let any = false;
      bands.forEach((b) => {
        if (!b.visible) return;
        any = true;
        b.x += b.dir * ((b.hover ? BASE * 0.25 : BASE) + boost) * dt;
        if (b.x <= -50) b.x += 50;
        if (b.x > 0) b.x -= 50;
        b.track.style.transform = `translate3d(${b.x}%,0,0)`;
      });
      if (any) requestAnimationFrame(run); else running = false;
    };
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { const b = bands.find((x) => x.el === e.target); if (b) b.visible = e.isIntersecting; });
      if (!running && bands.some((b) => b.visible)) { running = true; prev = performance.now(); requestAnimationFrame(run); }
    });
    bands.forEach((b) => io.observe(b.el));
  }

  /* ---------- Curseur et aperçus qui suivent la souris ---------- */
  const cur = $("#cursor");
  const pv = $("#preview");
  if (finePointer && cur) {
    const pvb = $("#preview-body");
    let mx = innerWidth / 2, my = innerHeight / 2, cx = mx, cy = my, px = mx, py = my, moving = false;
    const loop = () => {
      cx += (mx - cx) * 0.35; cy += (my - cy) * 0.35;
      cur.style.transform = `translate3d(${cx}px,${cy}px,0)`;
      if (pv && pv.classList.contains("is-on")) {
        px += (mx - px) * 0.12; py += (my - py) * 0.12;
        const tilt = Math.max(-12, Math.min(12, (mx - px) * 0.06));
        pv.style.transform = `translate3d(${px + 28}px,${py - pv.offsetHeight / 2}px,0) rotate(${tilt}deg)`;
      }
      if (Math.abs(mx - cx) + Math.abs(my - cy) > 0.3 || (pv && pv.classList.contains("is-on"))) requestAnimationFrame(loop);
      else moving = false;
    };
    addEventListener("mousemove", (e) => { mx = e.clientX; my = e.clientY; if (!moving) { moving = true; requestAnimationFrame(loop); } }, { passive: true });
    $$("a, button, .zoomable, .table tbody tr").forEach((el) => {
      el.addEventListener("mouseenter", () => cur.classList.add("is-hover"));
      el.addEventListener("mouseleave", () => cur.classList.remove("is-hover"));
    });
    if (pv && pvb) {
      $$(".case[data-img], .table tbody tr[data-img]").forEach((el) => {
        el.addEventListener("mouseenter", () => {
          const img = new Image();
          img.src = el.dataset.img;
          img.alt = "";
          pvb.replaceChildren(img);
          px = mx; py = my;
          pv.classList.add("is-on");
          if (!moving) { moving = true; requestAnimationFrame(loop); }
        });
        el.addEventListener("mouseleave", () => pv.classList.remove("is-on"));
      });
    }
  }

  /* ---------- Agrandissement (certifications, captures) ---------- */
  const lb = $("#lightbox");
  if (lb && typeof lb.showModal === "function") {
    const lbImg = $("#lightbox-img"), lbTitle = $("#lightbox-title"), lbLink = $("#lightbox-link");
    const open = (src, alt, title, link) => {
      lbImg.src = src;
      lbImg.alt = alt;
      lbTitle.textContent = title;
      if (lbLink) { lbLink.hidden = !link; if (link) lbLink.href = link; }
      if (pv) pv.classList.remove("is-on");
      lb.showModal();
    };
    $$(".table tbody tr[data-img]").forEach((tr) => {
      const go = () => open(tr.dataset.img, "Certificat : " + tr.dataset.title, tr.dataset.title, tr.dataset.link);
      tr.addEventListener("click", go);
      tr.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
    });
    $$(".zoomable").forEach((el) => {
      el.setAttribute("tabindex", "0");
      el.setAttribute("role", "button");
      const img = $("img", el);
      const go = () => open(img.currentSrc || img.src, img.alt, el.dataset.caption || img.alt);
      el.addEventListener("click", go);
      el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
    });
    lb.addEventListener("click", (e) => { if (e.target === lb) lb.close(); });
    $("#lightbox-close").addEventListener("click", () => lb.close());
  }

  /* ---------- Braises (sections sombres visibles uniquement) ---------- */
  if (!reduce) {
    $$(".embers").forEach((cv) => {
      const ctx = cv.getContext("2d");
      let w = 0, h = 0, running = false, parts = [];
      const size = () => { w = cv.clientWidth; h = cv.clientHeight; cv.width = w; cv.height = h; };
      const spawn = (top) => ({ x: Math.random() * w, y: top ? Math.random() * 80 : h - Math.random() * 110, vx: (Math.random() - 0.5) * 0.4, vy: -(0.25 + Math.random() * 0.9), r: 0.7 + Math.random() * 1.7, life: 0, max: 200 + Math.random() * 240, seed: Math.random() * 100 });
      const frame = () => {
        if (!running) return;
        ctx.clearRect(0, 0, w, h);
        if (parts.length < 40 && Math.random() < 0.5) parts.push(spawn(Math.random() < 0.3));
        parts = parts.filter((p) => p.life < p.max && p.y > -20);
        for (const p of parts) {
          p.life++;
          p.x += p.vx + Math.sin((p.life + p.seed) * 0.03) * 0.35;
          p.y += p.vy;
          const a = Math.sin((p.life / p.max) * Math.PI);
          ctx.fillStyle = `rgba(255,110,40,${0.13 * a})`;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 3.5, 0, 6.283); ctx.fill();
          ctx.fillStyle = `rgba(255,${170 + ((p.seed * 7) % 60)},90,${0.85 * a})`;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
        }
        requestAnimationFrame(frame);
      };
      new IntersectionObserver(([e]) => {
        if (e.isIntersecting && !running) { size(); running = true; requestAnimationFrame(frame); }
        else if (!e.isIntersecting) running = false;
      }).observe(cv);
      addEventListener("resize", () => running && size());
    });
  }

  /* ---------- Date de la dernière capture d'un site en ligne ---------- */
  const live = $("[data-live]");
  if (live && window.fetch && location.protocol !== "file:") {
    fetch(ROOT + "assets/projects/captures.json", { cache: "no-cache" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const info = data && data[live.dataset.live];
        if (info && info.captured) live.append(" · capturé le " + new Date(info.captured + "T12:00:00").toLocaleDateString("fr-FR"));
      })
      .catch(() => {});
  }

  console.log("%cTu lis le code source ? Bon réflexe.", "font: italic 20px Georgia, serif; color: #d2361f");
})();

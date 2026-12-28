/* Shared behavior: nav, reveal-on-scroll, menu filter, forms. */
(function () {
  const nav = document.querySelector(".nav");
  const links = document.querySelector(".nav-links");
  const toggle = document.querySelector(".nav-toggle");
  if (toggle) toggle.addEventListener("click", () => {
    const open = links.classList.toggle("open"); toggle.setAttribute("aria-expanded", open);
  });
  /* Desktop: a single pill rests on the current page's link (Order on the home page, as the
     call to action). It starts where it was on the previous page and slides over. */
  if (links) {
    const items = [...links.querySelectorAll('a')];
    const pill = document.createElement('li');
    pill.className = 'nav-pill snap'; pill.setAttribute('aria-hidden', 'true');
    links.prepend(pill);
    const home = () => {
      const page = location.pathname.split('/').pop() || 'index.html';
      const i = items.findIndex((a) => {
        const u = new URL(a.href);
        return (u.pathname.split('/').pop() || 'index.html') === page && u.hash === (location.hash === '#contact' ? '#contact' : '');
      });
      return i < 0 ? items.findIndex((a) => a.getAttribute('href') === 'order.html') : i;
    };
    const place = (i) => {
      const a = items[i]; if (!a) return;
      pill.style.width = a.offsetWidth + 'px';
      pill.style.transform = 'translateX(' + a.offsetLeft + 'px)';
      items.forEach((x, k) => x.classList.toggle('on', k === i));
    };
    let from = null; try { from = sessionStorage.getItem('navPill'); } catch (e) {}
    place(from === null ? home() : +from);
    const settle = () => { pill.classList.remove('snap'); place(home()); try { sessionStorage.setItem('navPill', home()); } catch (e) {} };
    requestAnimationFrame(() => requestAnimationFrame(settle));
    // The pill moves only when a link is chosen, never on hover.
    items.forEach((a, i) => a.addEventListener('click', () => place(i)));
    addEventListener('hashchange', settle);
    addEventListener('resize', () => place(home()));
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => place(home()));
    links.addEventListener('click', (e) => { if (e.target.closest('a')) { links.classList.remove('open'); toggle && toggle.setAttribute('aria-expanded', false); } });
  }
  const onScroll = () => nav && nav.classList.toggle("scrolled", scrollY > 20);
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  // Scroll-grown plants: full size when centred in the viewport, small toward its top and bottom edges.
  const sprigs = [...document.querySelectorAll('.sprig')];
  if (sprigs.length && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    let queued = false;
    const grow = () => {
      queued = false;
      sprigs.forEach((el) => {
        const r = el.parentElement.getBoundingClientRect(), top = r.top + el.offsetTop + el.offsetHeight / 2;
        const d = Math.abs(top - innerHeight / 2) / (innerHeight * 0.62);
        const t = Math.max(0, Math.min(1, 1.25 - d * 1.25));
        el.style.setProperty('--g', (t * t * (3 - 2 * t)).toFixed(3));
      });
    };
    const ask = () => { if (!queued) { queued = true; requestAnimationFrame(grow); } };
    addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); addEventListener('load', ask); grow();
  }

  const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add("in")), { threshold: 0.15 });
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

  document.querySelectorAll("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));

  // Menu filter
  const filter = document.querySelector(".filter");
  if (filter) filter.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    filter.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b));
    document.querySelectorAll(".menu-grid .card").forEach((c) => {
      c.hidden = b.dataset.cat !== "all" && !c.dataset.cat.split(" ").includes(b.dataset.cat);
    });
  });

  const wantSize = new URLSearchParams(location.search).get('size');
  if (wantSize === 'minis') { const r = document.querySelector('input[name="size"][value="Dozen minis"]'); if (r) r.checked = true; }
  // Prefill order form from ?flavor=
  const want = new URLSearchParams(location.search).get("flavor");
  if (want) { const box = document.querySelector(`input[name="flavors"][value="${CSS.escape(want)}"]`); if (box) box.checked = true; }
  const date = document.querySelector('input[name="date"]');
  if (date) { const d = new Date(Date.now() + 3 * 864e5); date.min = d.toISOString().slice(0, 10); }

  /* Forms. MOCKUP: with no data-endpoint the form just shows its confirmation.
     To go live, set data-endpoint on the <form> to a form backend URL
     (e.g. a Formspree endpoint) and submissions will be POSTed there. */
  document.querySelectorAll("form[data-form]").forEach((form) => {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const card = form.closest(".form-card"), btn = form.querySelector("button[type=submit]");
      const endpoint = form.dataset.endpoint;
      if (endpoint) {
        btn.disabled = true; btn.textContent = "Sending…";
        try {
          const res = await fetch(endpoint, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } });
          if (!res.ok) throw new Error(res.status);
        } catch (err) {
          btn.disabled = false; btn.textContent = "Try again";
          form.querySelector(".form-foot small").textContent = "Something went wrong sending that. Please try again or DM us on Instagram.";
          return;
        }
      }
      const name = (new FormData(form).get("name") || "").toString().split(" ")[0];
      const who = card.querySelector("[data-who]"); if (who && name) who.textContent = ", " + name;
      card.classList.add("sent"); card.scrollIntoView({ block: "center", behavior: "smooth" });
    });
  });
})();

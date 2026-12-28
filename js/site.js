/* Shared behavior: nav, reveal-on-scroll, menu filter, forms. */
(function () {
  const nav = document.querySelector(".nav");
  const links = document.querySelector(".nav-links");
  const toggle = document.querySelector(".nav-toggle");
  if (toggle) toggle.addEventListener("click", () => {
    const open = links.classList.toggle("open"); toggle.setAttribute("aria-expanded", open);
  });
  const onScroll = () => nav && nav.classList.toggle("scrolled", scrollY > 20);
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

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

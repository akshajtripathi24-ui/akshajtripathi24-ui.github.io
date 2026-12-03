// Akshaj Tech project pages: shared behavior (nav highlight, scroll reveal, copy buttons, image zoom, tabs, checklists).
(function () {
  "use strict";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode: just don't remember */ } },
  };

  // nav: highlight the section you're reading
  const links = [...document.querySelectorAll(".navlinks a[href^='#']")];
  const targets = links.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);
  if ("IntersectionObserver" in window && targets.length) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        links.forEach((a) => a.classList.toggle("on", a.getAttribute("href") === "#" + e.target.id));
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    targets.forEach((t) => spy.observe(t));
  }

  // fade sections in as they scroll into view
  const rev = document.querySelectorAll(".reveal");
  if (!reduced && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }), { rootMargin: "0px 0px -8% 0px" });
    rev.forEach((el) => io.observe(el));
  } else rev.forEach((el) => el.classList.add("in"));

  // copy buttons on code blocks
  document.querySelectorAll(".code").forEach((box) => {
    const btn = document.createElement("button");
    btn.type = "button"; btn.textContent = "Copy"; btn.setAttribute("aria-label", "Copy this command");
    btn.addEventListener("click", async () => {
      const text = box.querySelector("pre").innerText.trim();
      try { await navigator.clipboard.writeText(text); btn.textContent = "Copied ✓"; }
      catch (e) { btn.textContent = "Select it"; }
      setTimeout(() => (btn.textContent = "Copy"), 1600);
    });
    box.appendChild(btn);
  });

  // click a picture to see it big
  const zoom = document.createElement("dialog");
  zoom.className = "zoom";
  zoom.setAttribute("aria-label", "Picture");
  document.body.appendChild(zoom);
  document.addEventListener("click", (e) => {
    const img = e.target.closest("img[data-zoom]");
    if (img) {
      zoom.innerHTML = "";
      const big = document.createElement("img");
      big.src = img.dataset.zoom || img.src; big.alt = img.alt;
      const cap = document.createElement("p"); cap.textContent = img.alt + " (click or press Esc to close)";
      zoom.append(big, cap); zoom.showModal(); return;
    }
    if (e.target === zoom || e.target.closest("dialog.zoom img")) zoom.close();
  });

  // tabs
  document.querySelectorAll("[role='tablist']").forEach((list) => {
    const tabs = [...list.querySelectorAll("[role='tab']")];
    const show = (tab) => tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
    });
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => show(t));
      t.addEventListener("keydown", (e) => {
        const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (d) { const n = tabs[(i + d + tabs.length) % tabs.length]; show(n); n.focus(); }
      });
    });
  });

  // parts checklists that remember what you've ticked (in this browser)
  document.querySelectorAll("[data-checklist]").forEach((list) => {
    const key = "akshajtech:" + list.dataset.checklist;
    const boxes = [...list.querySelectorAll("input[type=checkbox]")];
    const saved = store.get(key) || [];
    boxes.forEach((b, i) => { b.checked = !!saved[i]; });
    const out = document.getElementById(list.dataset.checklist + "-count");
    const bar = document.getElementById(list.dataset.checklist + "-bar");
    const update = () => {
      const n = boxes.filter((b) => b.checked).length;
      if (out) out.textContent = n + " of " + boxes.length + " parts ready";
      if (bar) bar.style.width = (100 * n / boxes.length) + "%";
      store.set(key, boxes.map((b) => b.checked));
    };
    boxes.forEach((b) => b.addEventListener("change", update));
    update();
  });

  // "Every project page": built from the projects list, so a new page shows up on all the others by itself
  document.querySelectorAll("[data-more]").forEach((box) => {
    fetch("../projects.json", { cache: "no-cache" })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d) => {
        const here = location.pathname.replace(/index\.html$/, "");
        d.projects.filter((p) => p.page).forEach((p) => {
          const u = new URL(p.page);
          if (u.pathname === here) return;
          const a = document.createElement("a");
          a.href = u.hostname === location.hostname ? u.pathname : p.page;
          const ico = document.createElement("span"); ico.textContent = p.icon;
          a.append(ico, p.name.replace(/\s*\(.*\)$/, ""));
          box.appendChild(a);
        });
      })
      .catch(() => { /* the "All my projects" link is still there */ });
  });

  const y = document.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();
})();

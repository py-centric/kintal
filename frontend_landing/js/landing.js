const THEME_KEY = "pc_landing_theme_budget_app";
const CALM_KEY = "pc_landing_calm_budget_app";
const ACCENT_KEY = "pc_landing_accent_budget_app";

const fmtZar = (cents) => `R${Math.round(cents / 100).toLocaleString("en-ZA").replace(/,/g, " ")}`;

function setupChrome() {
  const root = document.documentElement;
  const themeBtn = document.getElementById("theme-toggle");
  const calmBtn = document.getElementById("calm-toggle");
  const accentSel = document.getElementById("accent-select");
  const savedTheme = localStorage.getItem(THEME_KEY) ||
    (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");

  const applyTheme = (mode) => {
    root.dataset.theme = mode;
    if (themeBtn) {
      themeBtn.setAttribute("aria-pressed", String(mode === "dark"));
      themeBtn.textContent = mode === "dark" ? "Light" : "Dark";
    }
    localStorage.setItem(THEME_KEY, mode);
  };
  applyTheme(savedTheme);
  themeBtn?.addEventListener("click", () => applyTheme(root.dataset.theme === "dark" ? "light" : "dark"));

  const applyCalm = (on) => {
    if (on) root.dataset.calm = "on";
    else delete root.dataset.calm;
    calmBtn?.setAttribute("aria-pressed", String(on));
    localStorage.setItem(CALM_KEY, on ? "on" : "off");
  };
  applyCalm(localStorage.getItem(CALM_KEY) === "on");
  calmBtn?.addEventListener("click", () => applyCalm(root.dataset.calm !== "on"));

  if (accentSel) {
    const saved = localStorage.getItem(ACCENT_KEY) || "slate";
    root.dataset.accent = saved;
    accentSel.value = saved;
    accentSel.addEventListener("change", () => {
      root.dataset.accent = accentSel.value;
      localStorage.setItem(ACCENT_KEY, accentSel.value);
    });
  }
}

function setupTooltips() {
  let popup = null; let active = null; let timer = null;
  const hideNow = () => {
    clearTimeout(timer);
    if (popup) { popup.remove(); popup = null; }
    if (active) { active.removeAttribute("aria-describedby"); active = null; }
  };
  const scheduleHide = () => { clearTimeout(timer); timer = setTimeout(hideNow, 140); };
  const showFor = (el) => {
    const text = el.getAttribute("data-tooltip");
    if (!text) return;
    hideNow();
    active = el;
    popup = document.createElement("div");
    popup.className = "tooltip-popup";
    popup.id = "pc-tooltip-portal";
    popup.setAttribute("role", "tooltip");
    popup.textContent = text;
    document.body.appendChild(popup);
    el.setAttribute("aria-describedby", popup.id);
    const r = el.getBoundingClientRect();
    const pr = popup.getBoundingClientRect();
    const left = Math.min(Math.max(8, r.left + r.width / 2 - pr.width / 2), window.innerWidth - pr.width - 8);
    const top = r.bottom + 8 + pr.height > window.innerHeight ? r.top - pr.height - 8 : r.bottom + 8;
    popup.style.left = `${left}px`;
    popup.style.top = `${Math.max(8, top)}px`;
    popup.addEventListener("pointerenter", () => clearTimeout(timer));
    popup.addEventListener("pointerleave", scheduleHide);
  };
  document.querySelectorAll("[data-tooltip]").forEach((el) => {
    el.addEventListener("pointerenter", () => showFor(el));
    el.addEventListener("pointerleave", scheduleHide);
    el.addEventListener("focus", () => showFor(el));
    el.addEventListener("blur", hideNow);
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") hideNow(); });
}

function setupHero() {
  const cash = document.getElementById("hero-cash");
  const burn = document.getElementById("hero-burn");
  const update = () => {
    const cashCents = Math.max(0, Math.round(Number(cash.value) * 100));
    const burnCents = Math.max(100, Math.round(Number(burn.value) * 100));
    const months = cashCents / burnCents;
    const t6Cents = burnCents * 6;
    const gapCents = Math.max(0, t6Cents - cashCents);
    document.getElementById("hero-months").textContent = `${months.toFixed(1)} mo`;
    document.getElementById("hero-t6").textContent = fmtZar(t6Cents);
    document.getElementById("hero-gap").textContent = gapCents === 0 ? "Funded" : fmtZar(gapCents);
    document.getElementById("hero-bar").value = Math.min(12, months);
    const b = document.getElementById("hero-badge");
    if (months >= 6) { b.textContent = "Resilient"; b.className = "badge badge-ok"; }
    else if (months >= 3) { b.textContent = "Building"; b.className = "badge badge-warn"; }
    else { b.textContent = "Thin buffer"; b.className = "badge badge-bad"; }
  };
  cash?.addEventListener("input", update);
  burn?.addEventListener("input", update);
  update();
}

function setupWorkbench() {
  const envDefs = [
    ["env-housing", "Housing"],
    ["env-food", "Food & groceries"],
    ["env-transport", "Transport"],
    ["env-utils", "Utilities & data"],
    ["env-debt", "Debt & loans"],
    ["env-savings", "Savings / reserve"],
  ];
  const ids = ["wb-income", "wb-reserve", ...envDefs.map(([id]) => id)];
  const els = Object.fromEntries(ids.map((id) => [id, document.getElementById(id)]));

  const update = () => {
    const incCents = Math.max(0, Math.round(Number(els["wb-income"].value) * 100));
    const resCents = Math.max(0, Math.round(Number(els["wb-reserve"].value) * 100));
    const envs = envDefs.map(([id, label]) => ({
      id,
      label,
      cents: Math.max(0, Math.round(Number(els[id].value) * 100)),
    }));
    const totalOutCents = envs.reduce((sum, e) => sum + e.cents, 0);
    const savCents = envs.find((e) => e.id === "env-savings").cents;
    const burnCents = Math.max(100, totalOutCents - savCents);
    const unallocCents = incCents - totalOutCents;
    const ratePct = incCents > 0 ? (savCents / incCents) * 100 : 0;
    const runwayMo = resCents / burnCents;

    document.getElementById("wb-left").textContent = `${unallocCents < 0 ? "-" : ""}${fmtZar(Math.abs(unallocCents))}`;
    document.getElementById("wb-rate").textContent = `${ratePct.toFixed(1)}%`;
    document.getElementById("wb-runway").textContent = `${runwayMo.toFixed(1)} mo`;

    const st = document.getElementById("wb-status");
    if (unallocCents > 0) { st.textContent = "Surplus"; st.className = "badge badge-ok"; }
    else if (unallocCents === 0) { st.textContent = "Zero-based"; st.className = "badge badge-ok"; }
    else { st.textContent = "Over-allocated"; st.className = "badge badge-bad"; }

    const wrap = document.getElementById("wb-envelopes");
    wrap.textContent = "";
    const denom = Math.max(1, incCents, totalOutCents);
    envs.forEach((e) => {
      const row = document.createElement("div");
      row.className = "env-row";
      const top = document.createElement("div");
      top.className = "env-top";
      const name = document.createElement("span");
      name.textContent = e.label;
      const pct = incCents > 0 ? ((e.cents / incCents) * 100).toFixed(1) : "0.0";
      const val = document.createElement("strong");
      val.textContent = `${fmtZar(e.cents)} (${pct}%)`;
      top.append(name, val);
      const bar = document.createElement("progress");
      bar.className = "meter-bar";
      bar.max = denom;
      bar.value = e.cents;
      row.append(top, bar);
      wrap.appendChild(row);
    });

    document.getElementById("wb-targets").textContent =
      `Essential burn: ${fmtZar(burnCents)}/mo | 3-mo target: ${fmtZar(burnCents * 3)} | 6-mo target: ${fmtZar(burnCents * 6)} | 12-mo target: ${fmtZar(burnCents * 12)}.`;
  };
  ids.forEach((id) => els[id]?.addEventListener("input", update));
  update();
}

setupChrome();
setupTooltips();
setupHero();
setupWorkbench();

const STORAGE_KEY = "kanban-demandas-lucas";
const AUTH_KEY = "kanban-demandas-auth";
const CRED_HASH = "a3f3d401c5a694b849b79f90bac764ae70e04669f05d08a1a01e29dcd0beb514";
const STATUSES = ["backlog", "andamento", "revisao", "concluido"];

async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

(function setupLock() {
  const lockForm = document.getElementById("lockForm");
  const lockError = document.getElementById("lockError");

  if (localStorage.getItem(AUTH_KEY) === "1") {
    document.body.classList.remove("locked");
  }

  lockForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const user = document.getElementById("lUser").value.trim();
    const pass = document.getElementById("lPass").value;
    const hash = await sha256(`${user}:${pass}`);
    if (hash === CRED_HASH) {
      localStorage.setItem(AUTH_KEY, "1");
      document.body.classList.remove("locked");
      lockError.classList.remove("show");
    } else {
      lockError.classList.add("show");
    }
  });
})();

function loadCards() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveCards(cards) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cards));
}

let cards = loadCards();

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function render() {
  STATUSES.forEach((status) => {
    const list = document.getElementById(`list-${status}`);
    const countEl = document.getElementById(`count-${status}`);
    const items = cards.filter((c) => c.status === status);

    if (countEl.textContent !== String(items.length)) {
      countEl.textContent = items.length;
      countEl.classList.remove("bump");
      void countEl.offsetWidth;
      countEl.classList.add("bump");
    }
    list.innerHTML = "";

    if (items.length === 0) {
      const hint = document.createElement("div");
      hint.className = "empty-hint";
      hint.textContent = "Arraste um card aqui";
      list.appendChild(hint);
      return;
    }

    items.forEach((card) => list.appendChild(renderCard(card)));
  });
}

function renderCard(card) {
  const el = document.createElement("article");
  el.className = "card";
  el.draggable = true;
  el.dataset.id = card.id;
  el.dataset.priority = card.priority;

  const title = document.createElement("h3");
  title.textContent = card.title;
  el.appendChild(title);

  if (card.desc) {
    const p = document.createElement("p");
    p.textContent = card.desc;
    el.appendChild(p);
  }

  const meta = document.createElement("div");
  meta.className = "card-meta";
  if (card.project) {
    const chip = document.createElement("span");
    chip.className = "chip";
    chip.textContent = card.project;
    meta.appendChild(chip);
  }
  const prioChip = document.createElement("span");
  prioChip.className = `chip prio-${card.priority}`;
  prioChip.textContent = card.priority;
  meta.appendChild(prioChip);
  el.appendChild(meta);

  el.addEventListener("click", () => openModal(card));
  el.addEventListener("dragstart", () => {
    el.classList.add("dragging");
    el.dataset.dragging = "true";
  });
  el.addEventListener("dragend", () => el.classList.remove("dragging"));

  return el;
}

function setupDropZones() {
  document.querySelectorAll(".col-body").forEach((zone) => {
    zone.addEventListener("dragover", (e) => {
      e.preventDefault();
      zone.classList.add("drag-over");
    });
    zone.addEventListener("dragleave", () => zone.classList.remove("drag-over"));
    zone.addEventListener("drop", (e) => {
      e.preventDefault();
      zone.classList.remove("drag-over");
      const dragging = document.querySelector(".card.dragging");
      if (!dragging) return;
      const id = dragging.dataset.id;
      const status = zone.dataset.status;
      const card = cards.find((c) => c.id === id);
      if (card) {
        card.status = status;
        saveCards(cards);
        render();
      }
    });
  });
}

// Modal
const modal = document.getElementById("modal");
const form = document.getElementById("cardForm");
const modalTitle = document.getElementById("modalTitle");
const deleteBtn = document.getElementById("deleteBtn");

function openModal(card) {
  form.reset();
  document.getElementById("cardId").value = card ? card.id : "";
  document.getElementById("fTitle").value = card ? card.title : "";
  document.getElementById("fDesc").value = card ? card.desc || "" : "";
  document.getElementById("fProject").value = card ? card.project || "" : "";
  document.getElementById("fPriority").value = card ? card.priority : "media";
  document.getElementById("fStatus").value = card ? card.status : "backlog";
  modalTitle.textContent = card ? "Editar demanda" : "Nova demanda";
  deleteBtn.style.display = card ? "inline-flex" : "none";
  document.getElementById("fDesc").classList.remove("expanded");
  document.getElementById("expandDescBtn").textContent = "⤢ Expandir";
  modal.classList.add("open");
}

function closeModal() {
  modal.classList.remove("open");
}

document.getElementById("expandDescBtn").addEventListener("click", () => {
  const desc = document.getElementById("fDesc");
  const btn = document.getElementById("expandDescBtn");
  desc.classList.toggle("expanded");
  btn.textContent = desc.classList.contains("expanded") ? "⤡ Recolher" : "⤢ Expandir";
});

document.getElementById("addBtn").addEventListener("click", () => openModal(null));
document.getElementById("cancelBtn").addEventListener("click", closeModal);
document.getElementById("modalBackdrop").addEventListener("click", closeModal);

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const id = document.getElementById("cardId").value;
  const data = {
    title: document.getElementById("fTitle").value.trim(),
    desc: document.getElementById("fDesc").value.trim(),
    project: document.getElementById("fProject").value.trim(),
    priority: document.getElementById("fPriority").value,
    status: document.getElementById("fStatus").value,
  };
  if (!data.title) return;

  if (id) {
    const card = cards.find((c) => c.id === id);
    Object.assign(card, data);
  } else {
    cards.push({ id: uid(), createdAt: Date.now(), ...data });
  }
  saveCards(cards);
  render();
  closeModal();
});

deleteBtn.addEventListener("click", () => {
  const id = document.getElementById("cardId").value;
  cards = cards.filter((c) => c.id !== id);
  saveCards(cards);
  render();
  closeModal();
});

// Tema dia/noite
const themeToggle = document.getElementById("themeToggle");
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  themeToggle.setAttribute("aria-pressed", theme === "night");
  localStorage.setItem("kanban-theme", theme);
}
const savedTheme = localStorage.getItem("kanban-theme") ||
  (window.matchMedia("(prefers-color-scheme: dark)").matches ? "night" : "day");
applyTheme(savedTheme);
themeToggle.addEventListener("click", () => {
  themeToggle.classList.add("flip");
  setTimeout(() => {
    applyTheme(document.documentElement.dataset.theme === "night" ? "day" : "night");
    themeToggle.classList.remove("flip");
  }, 180);
});

// Reveal ao entrar na tela
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("in");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.15 }
);
document.querySelectorAll(".reveal").forEach((el) => revealObserver.observe(el));

// Sugestões do agente (geradas via chat com o Claude, aprovadas aqui)
const HANDLED_KEY = "kanban-demandas-handled-suggestions";

function getHandled() {
  try {
    return JSON.parse(localStorage.getItem(HANDLED_KEY)) || {};
  } catch {
    return {};
  }
}

function markHandled(id) {
  const handled = getHandled();
  handled[id] = true;
  localStorage.setItem(HANDLED_KEY, JSON.stringify(handled));
}

async function loadSuggestions() {
  const wrap = document.getElementById("suggestionsWrap");
  const list = document.getElementById("suggestionsList");
  try {
    const res = await fetch(`data/suggestions.json?t=${Date.now()}`, { cache: "no-store" });
    const all = await res.json();
    const handled = getHandled();
    const pending = all.filter((s) => !handled[s.id]);

    if (pending.length === 0) {
      wrap.hidden = true;
      return;
    }
    wrap.hidden = false;
    list.innerHTML = "";
    pending.forEach((s) => list.appendChild(renderSuggestion(s)));
  } catch {
    wrap.hidden = true;
  }
}

function renderSuggestion(s) {
  const el = document.createElement("article");
  el.className = "suggestion";
  el.innerHTML = `
    <span class="sg-tag">🤖 Sugestão do agente</span>
    <h3></h3>
    <p class="sg-desc"></p>
    <div class="sg-reasoning"></div>
    <div class="card-meta"></div>
    <div class="suggestion-actions">
      <button type="button" class="btn btn-primary sg-approve">Aprovar</button>
      <button type="button" class="btn btn-ghost sg-reject">Pedir ajuste</button>
    </div>
    <div class="sg-adjust">
      <textarea rows="2" placeholder="O que está errado ou faltando?"></textarea>
      <button type="button" class="btn btn-ghost sg-copy">Copiar feedback pro chat</button>
      <p class="hint">Cole esse texto aqui no chat com o Claude pra ele regenerar a sugestão.</p>
    </div>
  `;
  el.querySelector("h3").textContent = s.title;
  el.querySelector(".sg-desc").textContent = s.desc || "";
  el.querySelector(".sg-reasoning").textContent = `Por que: ${s.reasoning || "sem raciocínio informado"}`;

  const meta = el.querySelector(".card-meta");
  if (s.project) {
    const chip = document.createElement("span");
    chip.className = "chip";
    chip.textContent = s.project;
    meta.appendChild(chip);
  }
  const prioChip = document.createElement("span");
  prioChip.className = `chip prio-${s.priority}`;
  prioChip.textContent = s.priority;
  meta.appendChild(prioChip);

  el.querySelector(".sg-approve").addEventListener("click", () => {
    cards.push({
      id: uid(),
      createdAt: Date.now(),
      title: s.title,
      desc: s.desc || "",
      project: s.project || "",
      priority: s.priority || "media",
      status: s.status || "backlog",
    });
    saveCards(cards);
    markHandled(s.id);
    render();
    el.remove();
    if (!document.querySelector(".suggestion")) document.getElementById("suggestionsWrap").hidden = true;
  });

  el.querySelector(".sg-reject").addEventListener("click", () => {
    el.querySelector(".sg-adjust").classList.toggle("open");
  });

  el.querySelector(".sg-copy").addEventListener("click", async () => {
    const feedback = el.querySelector("textarea").value.trim();
    const text = `Ajusta a sugestão "${s.title}" (id: ${s.id}): ${feedback}`;
    try {
      await navigator.clipboard.writeText(text);
      el.querySelector(".sg-copy").textContent = "Copiado!";
      setTimeout(() => (el.querySelector(".sg-copy").textContent = "Copiar feedback pro chat"), 1500);
    } catch {
      prompt("Copie o texto abaixo e cole no chat:", text);
    }
  });

  return el;
}

// Botão "Gerar com IA": abre uma issue pré-formatada no GitHub
const aiBtn = document.getElementById("aiBtn");
const issueTitle = encodeURIComponent("[demanda] ");
const issueBody = encodeURIComponent(
  "Título curto da demanda (escreva acima, no campo Title).\n\n" +
  "Cole aqui embaixo o texto ou print da conversa/demanda (pode arrastar ou colar a imagem direto nesta caixa):\n\n"
);
aiBtn.href = `https://github.com/DevvLucasLima/kanban-demandas/issues/new?title=${issueTitle}&body=${issueBody}`;

setupDropZones();
render();
loadSuggestions();

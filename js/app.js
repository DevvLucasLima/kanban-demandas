const STORAGE_KEY = "kanban-demandas-lucas";
const STATUSES = ["backlog", "andamento", "revisao", "concluido"];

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
    countEl.textContent = items.length;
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
  modal.classList.add("open");
}

function closeModal() {
  modal.classList.remove("open");
}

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
  applyTheme(document.documentElement.dataset.theme === "night" ? "day" : "night");
});

setupDropZones();
render();

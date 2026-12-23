"use strict";

// Для изменения призов у всех участников отредактируйте эти списки
// и опубликуйте новую версию сайта. Названия должны быть уникальными.
const DEFAULT_PRIZES = {
  client: [
    "6 занятий в подарок",
    "4 занятия в подарок",
    "8 занятий в подарок",
    "Новогодний бокс",
    "500 ₽ в Золотое Яблоко",
    "1 000 ₽ в Золотое Яблоко"
  ],
  admin: ["5", "10", "15", "20", "25", "30"]
};

// Ориентир: около 10 вращений на одного администратора за период акции.
const ADMIN_COEFFICIENT = 17;

const STORAGE = {
  prizes: "td-wheel-prizes-v2",
  history: "td-wheel-history-v1"
};
const mode = new URLSearchParams(location.search).get("mode") === "admin" ? "admin" : "client";
const $ = (id) => document.getElementById(id);
const canvas = $("wheelCanvas");
const context = canvas.getContext("2d");
let activeTicket = null;
let currentRotation = 0;
let spinning = false;
let prizeLists = loadPrizeLists();
let history = loadHistory();

function safeJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function loadPrizeLists() {
  const saved = safeJSON(STORAGE.prizes, null);
  if (Array.isArray(saved?.client)) {
    saved.client = saved.client.map((prize) => prize === "3 занятия в подарок" ? "6 занятий в подарок" : prize);
  }
  if (!saved || !validList(saved.client) || !validPointList(saved.admin)) return {
    client: [...DEFAULT_PRIZES.client], admin: [...DEFAULT_PRIZES.admin]
  };
  return saved;
}

function loadHistory() {
  const saved = safeJSON(STORAGE.history, []);
  return Array.isArray(saved) ? saved.filter((row) => row && typeof row === "object") : [];
}

function validList(list) {
  return Array.isArray(list) && list.length >= 4 && list.length <= 12 &&
    list.every((item) => typeof item === "string" && item.trim().length > 0 && item.length <= 48) &&
    new Set(list.map((item) => item.trim().toLocaleLowerCase("ru"))).size === list.length;
}

function validPointList(list) {
  return validList(list) && list.every((item) => /^\d+$/.test(item) &&
    String(Number(item)) === item && Number(item) >= 1 && Number(item) <= 30);
}

function pointLabel(points) {
  const last = points % 10;
  const lastTwo = points % 100;
  const ending = last === 1 && lastTwo !== 11 ? "балл" :
    last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14) ? "балла" : "баллов";
  return `${points} ${ending}`;
}

function wheelLabel(prize) {
  return mode === "admin" ? pointLabel(Number(prize)) : prize;
}

function uniformIndex(count) {
  if (!globalThis.crypto?.getRandomValues) throw new Error("Для случайного розыгрыша откройте сайт через HTTPS или localhost.");
  const range = 0x100000000;
  const limit = Math.floor(range / count) * count;
  const data = new Uint32Array(1);
  do { crypto.getRandomValues(data); } while (data[0] >= limit);
  return data[0] % count;
}

function labelLines(label) {
  const words = label.split(/\s+/);
  const lines = [];
  let line = "";
  for (const word of words) {
    const proposed = line ? `${line} ${word}` : word;
    if (proposed.length > 14 && line) {
      lines.push(line);
      line = word;
    } else {
      line = proposed;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

function drawWheel() {
  const prizes = prizeLists[mode];
  const size = canvas.width;
  const center = size / 2;
  const radius = center - 9;
  const step = Math.PI * 2 / prizes.length;
  const colors = ["#e7eef3", "#f6ead7", "#d5e3eb", "#fbf8ef", "#dce8ed", "#f0dfc1", "#e5edf0", "#f9f2e7", "#d6e3ea", "#f5ead8", "#e8eff2", "#f9f7f1"];

  context.clearRect(0, 0, size, size);
  prizes.forEach((prize, index) => {
    const start = -Math.PI / 2 + index * step;
    const end = start + step;
    context.beginPath();
    context.moveTo(center, center);
    context.arc(center, center, radius, start, end);
    context.closePath();
    context.fillStyle = colors[index];
    context.fill();
    context.strokeStyle = "#ffffff";
    context.lineWidth = 5;
    context.stroke();

    const angle = start + step / 2;
    const textRadius = radius * 0.66;
    const x = center + Math.cos(angle) * textRadius;
    const y = center + Math.sin(angle) * textRadius;
    context.save();
    context.translate(x, y);
    context.rotate(Math.cos(angle) < 0 ? angle + Math.PI : angle);
    context.fillStyle = "#263b58";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = `700 ${prizes.length > 9 ? 29 : 37}px "Times New Roman", Times, serif`;
    const lines = labelLines(wheelLabel(prize));
    const lineHeight = prizes.length > 9 ? 33 : 42;
    lines.forEach((line, lineIndex) => {
      context.fillText(line, 0, (lineIndex - (lines.length - 1) / 2) * lineHeight, radius * 0.55);
    });
    context.restore();
  });
  context.beginPath();
  context.arc(center, center, radius - 4, 0, Math.PI * 2);
  context.strokeStyle = "rgba(255,255,255,.82)";
  context.lineWidth = 8;
  context.stroke();
  canvas.setAttribute("aria-label", `Барабан: ${prizes.map(wheelLabel).join(", ")}`);
  $("oddsPill").textContent = `ШАНС 1/${prizes.length}`;
}

function setModeCopy() {
  $("modeTag").textContent = mode === "admin" ? "Для команды" : "Для клиентов";
  $("heroCopy").textContent = "Пусть новый год принесёт лёгкость в каждом движении, яркие моменты и приятные сюрпризы!";
  $("controlTitle").textContent = mode === "admin" ? "Баллы для команды" : "Подарок для вас";
  $("resultLabel").textContent = mode === "admin" ? "ВАШИ БАЛЛЫ" : "ВАШ ПРИЗ";
  $("controlCopy").textContent = mode === "admin"
    ? "24 занятия — 1 вращение. 48 занятий — 2. 96, 144 или 192 занятия — 3 вращения."
    : "После покупки абонемента назовите сотруднику имя и инициалы. Результат появится сразу после вращения.";
  $("nameLabel").textContent = mode === "admin" ? "Имя и инициалы администратора" : "Имя и инициалы клиента";
  $("participantName").placeholder = mode === "admin" ? "Например, Мария П." : "Например, Анна К.";
  $("planField").hidden = mode !== "admin";
  $("desk").hidden = mode !== "admin";
  $("year").textContent = String(new Date().getFullYear());
  document.title = `${mode === "admin" ? "Команда" : "Клиенты"} · Барабан подарков TD Stretching`;
}

function showError(element, message) {
  element.textContent = message;
  element.hidden = false;
}

function clearError(element) {
  element.textContent = "";
  element.hidden = true;
}

function openTicket(event) {
  event.preventDefault();
  clearError($("formError"));
  clearError($("spinError"));
  const name = $("participantName").value.trim().replace(/\s+/g, " ");
  if (name.length < 2) {
    showError($("formError"), "Введите имя и инициалы участника.");
    $("participantName").focus();
    return;
  }
  const plan = mode === "admin" ? $("planSelect").value : "client";
  const turnsByPlan = { 24: 1, 48: 2, 96: 3, 144: 3, 192: 3 };
  const turns = mode === "admin" ? (turnsByPlan[plan] || 1) : 1;
  activeTicket = { name, plan, remaining: turns };
  $("entryForm").hidden = true;
  $("ticket").hidden = false;
  $("ticketName").textContent = name;
  $("ticketCount").textContent = String(turns);
  $("spinButton").hidden = false;
  $("spinButton").disabled = false;
  $("result").hidden = true;
  $("newEntryButton").hidden = true;
}

function saveHistory(record) {
  const next = [record, ...history];
  localStorage.setItem(STORAGE.history, JSON.stringify(next));
  history = next;
}

function totalFor(name) {
  const normalized = name.toLocaleLowerCase("ru");
  return history.reduce((sum, item) => item.mode === "admin" &&
    String(item.name || "").toLocaleLowerCase("ru") === normalized && Number.isFinite(item.rubles)
    ? sum + item.rubles : sum, 0);
}

function finishSpin(record) {
  spinning = false;
  $("resultPrize").textContent = mode === "admin" ? pointLabel(record.points) : record.prize;
  const remaining = activeTicket.remaining > 0 ? ` Осталось вращений: ${activeTicket.remaining}.` : "";
  $("resultNote").textContent = mode === "admin"
    ? `${record.points} × ${record.coefficient} = ${record.rubles.toLocaleString("ru-RU")} ₽. Итого на этом устройстве: ${totalFor(record.name).toLocaleString("ru-RU")} ₽.${remaining}`
    : "Результат записан на этом устройстве. Покажите его сотруднику студии.";
  $("result").hidden = false;
  $("spinButton").disabled = activeTicket.remaining === 0;
  $("spinButton").hidden = activeTicket.remaining === 0;
  $("newEntryButton").hidden = activeTicket.remaining > 0;
  renderHistory();
}

function spin() {
  if (spinning || !activeTicket || activeTicket.remaining <= 0) return;
  clearError($("spinError"));
  let index;
  let record;
  try {
    index = uniformIndex(prizeLists[mode].length);
    const prize = prizeLists[mode][index];
    record = { at: new Date().toISOString(), mode, name: activeTicket.name, plan: activeTicket.plan,
      prize: mode === "admin" ? pointLabel(Number(prize)) : prize };
    if (mode === "admin") {
      record.points = Number(prize);
      record.coefficient = ADMIN_COEFFICIENT;
      record.rubles = record.points * record.coefficient;
    }
    saveHistory(record);
  } catch (error) {
    showError($("spinError"), error.message || "Не удалось сохранить результат в этом браузере.");
    return;
  }

  spinning = true;
  activeTicket.remaining -= 1;
  $("ticketCount").textContent = String(activeTicket.remaining);
  $("spinButton").disabled = true;
  $("result").hidden = true;
  const sector = 360 / prizeLists[mode].length;
  const desired = (360 - (index + 0.5) * sector) % 360;
  const current = ((currentRotation % 360) + 360) % 360;
  currentRotation += 360 * 6 + ((desired - current + 360) % 360);
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const duration = reducedMotion ? 0 : 4900;
  canvas.style.transition = `transform ${duration}ms cubic-bezier(.12,.77,.08,1)`;
  requestAnimationFrame(() => { canvas.style.transform = `rotate(${currentRotation}deg)`; });
  setTimeout(() => finishSpin(record), duration + 80);
}

function resetTicket() {
  if (spinning) return;
  activeTicket = null;
  $("entryForm").reset();
  $("entryForm").hidden = false;
  $("ticket").hidden = true;
  $("spinButton").hidden = true;
  $("result").hidden = true;
  $("newEntryButton").hidden = true;
  clearError($("formError"));
  clearError($("spinError"));
  $("participantName").focus();
}

function renderHistory() {
  if (mode !== "admin") return;
  renderTotals();
  const body = $("historyBody");
  body.replaceChildren();
  if (history.length === 0) {
    const row = body.insertRow();
    const cell = row.insertCell();
    cell.colSpan = 7;
    cell.className = "empty-history";
    cell.textContent = "Пока нет вращений на этом устройстве";
    return;
  }
  for (const item of history.slice(0, 30)) {
    const row = body.insertRow();
    const date = new Date(item.at);
    const values = [
      Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("ru-RU"),
      item.mode === "admin" ? "Команда" : "Клиенты",
      String(item.name || ""),
      planLabel(item.plan),
      String(item.prize || ""),
      Number.isFinite(item.coefficient) ? String(item.coefficient) : "—",
      Number.isFinite(item.rubles) ? `${item.rubles.toLocaleString("ru-RU")} ₽` : "—"
    ];
    values.forEach((value) => { row.insertCell().textContent = value; });
  }
}

function planLabel(plan) {
  return ["24", "48", "96", "144", "192"].includes(plan) ? `${plan} занятий` :
    plan === "three" ? "3 месяца" : plan === "six" ? "6 месяцев / 48 занятий" : "—";
}

function renderTotals() {
  const grouped = new Map();
  for (const item of history) {
    if (item.mode !== "admin" || !Number.isFinite(item.rubles)) continue;
    const key = String(item.name || "").toLocaleLowerCase("ru");
    const current = grouped.get(key) || { name: String(item.name || ""), rubles: 0 };
    current.rubles += item.rubles;
    grouped.set(key, current);
  }
  $("totals").hidden = grouped.size === 0;
  $("totalsGrid").replaceChildren();
  for (const item of grouped.values()) {
    const card = document.createElement("div");
    card.className = "total-card";
    const name = document.createElement("span");
    name.textContent = item.name;
    const amount = document.createElement("strong");
    amount.textContent = `${item.rubles.toLocaleString("ru-RU")} ₽`;
    card.append(name, amount);
    $("totalsGrid").append(card);
  }
}

function csvCell(value) {
  let text = String(value ?? "");
  if (/^[\s]*[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

function exportHistory() {
  const header = ["Дата UTC", "Барабан", "Участник", "Абонемент", "Приз / баллы", "Коэффициент", "Начислено ₽"];
  const rows = history.map((item) => [
    item.at,
    item.mode === "admin" ? "Команда" : "Клиенты",
    item.name,
    planLabel(item.plan),
    item.prize,
    Number.isFinite(item.coefficient) ? item.coefficient : "",
    Number.isFinite(item.rubles) ? item.rubles : ""
  ]);
  const csv = "\uFEFF" + [header, ...rows].map((row) => row.map(csvCell).join(";")).join("\r\n");
  const link = document.createElement("a");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  link.href = url;
  link.download = `td-stretching-history-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function parsePrizes(text) {
  return text.split(/\r?\n/).map((item) => item.trim()).filter(Boolean);
}

function savePrizes() {
  clearError($("settingsError"));
  $("settingsSuccess").hidden = true;
  const next = { client: parsePrizes($("clientPrizes").value), admin: parsePrizes($("adminPrizes").value) };
  if (!validList(next.client) || !validPointList(next.admin)) {
    showError($("settingsError"), "Укажите 4–12 разных призов для клиентов и 4–12 разных целых чисел баллов от 1 до 30 для команды.");
    return;
  }
  if (spinning || activeTicket) {
    showError($("settingsError"), "Сначала завершите текущего участника, затем сохраните призы.");
    return;
  }
  try {
    localStorage.setItem(STORAGE.prizes, JSON.stringify(next));
    prizeLists = next;
    currentRotation = 0;
    canvas.style.transition = "none";
    canvas.style.transform = "rotate(0deg)";
    drawWheel();
    $("settingsSuccess").textContent = "Призы и баллы сохранены на этом устройстве.";
    $("settingsSuccess").hidden = false;
  } catch {
    showError($("settingsError"), "Не удалось сохранить призы на этом устройстве.");
  }
}

function resetPrizes() {
  if (spinning || activeTicket) {
    showError($("settingsError"), "Сначала завершите текущего участника, затем верните примеры.");
    return;
  }
  try {
    localStorage.removeItem(STORAGE.prizes);
    prizeLists = { client: [...DEFAULT_PRIZES.client], admin: [...DEFAULT_PRIZES.admin] };
    currentRotation = 0;
    canvas.style.transition = "none";
    canvas.style.transform = "rotate(0deg)";
    drawWheel();
    clearError($("settingsError"));
    $("settingsSuccess").textContent = "Базовые призы и баллы восстановлены на этом устройстве.";
    $("settingsSuccess").hidden = false;
  } catch {
    showError($("settingsError"), "Не удалось сбросить призы на этом устройстве.");
    return;
  }
  $("clientPrizes").value = DEFAULT_PRIZES.client.join("\n");
  $("adminPrizes").value = DEFAULT_PRIZES.admin.join("\n");
}

function setLinks() {
  const clientUrl = new URL(location.href);
  clientUrl.searchParams.set("mode", "client");
  clientUrl.hash = "";
  const adminUrl = new URL(location.href);
  adminUrl.searchParams.set("mode", "admin");
  adminUrl.hash = "";
  $("clientLink").value = clientUrl.href;
  $("adminLink").value = adminUrl.href;
}

async function copyLink(event) {
  const input = $(event.currentTarget.dataset.copy);
  try {
    await navigator.clipboard.writeText(input.value);
    $("copyStatus").textContent = "Ссылка скопирована.";
  } catch {
    input.focus();
    input.select();
    $("copyStatus").textContent = "Скопируйте выделенную ссылку вручную.";
  }
  $("copyStatus").hidden = false;
}

setModeCopy();
setLinks();
drawWheel();
renderHistory();
$("clientPrizes").value = prizeLists.client.join("\n");
$("adminPrizes").value = prizeLists.admin.join("\n");
$("entryForm").addEventListener("submit", openTicket);
$("spinButton").addEventListener("click", spin);
$("newEntryButton").addEventListener("click", resetTicket);
$("exportButton").addEventListener("click", exportHistory);
$("savePrizesButton").addEventListener("click", savePrizes);
$("resetPrizesButton").addEventListener("click", resetPrizes);
document.querySelectorAll("[data-copy]").forEach((button) => button.addEventListener("click", copyLink));

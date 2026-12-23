"use strict";

// Примеры. Для изменения призов у всех участников отредактируйте эти списки
// и опубликуйте новую версию сайта. Названия должны быть уникальными.
const DEFAULT_PRIZES = {
  client: [
    "Гостевое занятие",
    "Мерч TD",
    "Бонус к абонементу",
    "Подарок-сюрприз",
    "Доп. занятие",
    "Фирменная бутылка",
    "Новогодний набор",
    "Персональная растяжка"
  ],
  admin: [
    "Гостевое занятие",
    "Мерч TD",
    "Бонус к абонементу",
    "Подарок-сюрприз",
    "Доп. занятие",
    "Фирменная бутылка",
    "Новогодний набор",
    "Персональная растяжка"
  ]
};

const STORAGE = {
  prizes: "td-wheel-prizes-v1",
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
  if (!saved || !validList(saved.client) || !validList(saved.admin)) return {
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
    const tangent = angle + Math.PI / 2;
    context.save();
    context.translate(x, y);
    context.rotate(Math.cos(tangent) < 0 ? tangent + Math.PI : tangent);
    context.fillStyle = "#263b58";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = `700 ${prizes.length > 9 ? 26 : 32}px Arial, sans-serif`;
    const lines = labelLines(prize);
    const lineHeight = prizes.length > 9 ? 30 : 37;
    lines.forEach((line, lineIndex) => {
      context.fillText(line, 0, (lineIndex - (lines.length - 1) / 2) * lineHeight, radius * 0.49);
    });
    context.restore();
  });
  context.beginPath();
  context.arc(center, center, radius - 4, 0, Math.PI * 2);
  context.strokeStyle = "rgba(255,255,255,.82)";
  context.lineWidth = 8;
  context.stroke();
  canvas.setAttribute("aria-label", `Барабан: ${prizes.join(", ")}`);
  $("oddsPill").textContent = `${JSON.stringify(prizeLists) === JSON.stringify(DEFAULT_PRIZES) ? "ПРИМЕРЫ ПРИЗОВ · " : ""}ШАНС 1/${prizes.length}`;
}

function setModeCopy() {
  $("modeTag").textContent = mode === "admin" ? "Для команды" : "Для клиентов";
  $("heroCopy").textContent = mode === "admin"
    ? "Продажа абонемента открывает одно или два вращения. Введите имя сотрудника, выберите абонемент и запустите барабан."
    : "После покупки абонемента сотрудник студии вводит имя клиента и запускает барабан. Один праздник — один случайный подарок.";
  $("controlTitle").textContent = mode === "admin" ? "Для команды TD" : "Подарок для вас";
  $("controlCopy").textContent = mode === "admin"
    ? "3 месяца — одно вращение. 6 месяцев или 48 занятий — два вращения за продажу. Продажу подтверждает сотрудник студии."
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
  const turns = mode === "admin" && plan === "six" ? 2 : 1;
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

function finishSpin(prize) {
  spinning = false;
  $("resultPrize").textContent = prize;
  $("resultNote").textContent = activeTicket.remaining > 0
    ? `Осталось вращений: ${activeTicket.remaining}. Можно крутить ещё раз.`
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
  try {
    index = uniformIndex(prizeLists[mode].length);
    const prize = prizeLists[mode][index];
    saveHistory({ at: new Date().toISOString(), mode, name: activeTicket.name, plan: activeTicket.plan, prize });
  } catch (error) {
    showError($("spinError"), error.message || "Не удалось сохранить результат в этом браузере.");
    return;
  }

  spinning = true;
  activeTicket.remaining -= 1;
  $("ticketCount").textContent = String(activeTicket.remaining);
  $("spinButton").disabled = true;
  $("result").hidden = true;
  const prize = prizeLists[mode][index];
  const sector = 360 / prizeLists[mode].length;
  const desired = (360 - (index + 0.5) * sector) % 360;
  const current = ((currentRotation % 360) + 360) % 360;
  currentRotation += 360 * 6 + ((desired - current + 360) % 360);
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const duration = reducedMotion ? 0 : 4900;
  canvas.style.transition = `transform ${duration}ms cubic-bezier(.12,.77,.08,1)`;
  requestAnimationFrame(() => { canvas.style.transform = `rotate(${currentRotation}deg)`; });
  setTimeout(() => finishSpin(prize), duration + 80);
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
  const body = $("historyBody");
  body.replaceChildren();
  if (history.length === 0) {
    const row = body.insertRow();
    const cell = row.insertCell();
    cell.colSpan = 5;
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
      item.plan === "three" ? "3 месяца" : item.plan === "six" ? "6 месяцев / 48 занятий" : "—",
      String(item.prize || "")
    ];
    values.forEach((value) => { row.insertCell().textContent = value; });
  }
}

function csvCell(value) {
  let text = String(value ?? "");
  if (/^[\s]*[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

function exportHistory() {
  const header = ["Дата UTC", "Барабан", "Участник", "Абонемент", "Приз"];
  const rows = history.map((item) => [
    item.at,
    item.mode === "admin" ? "Команда" : "Клиенты",
    item.name,
    item.plan === "three" ? "3 месяца" : item.plan === "six" ? "6 месяцев / 48 занятий" : "",
    item.prize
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
  if (!validList(next.client) || !validList(next.admin)) {
    showError($("settingsError"), "Для каждого барабана укажите от 4 до 12 разных призов. Не более 48 символов в названии.");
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
    $("settingsSuccess").textContent = "Призы сохранены на этом устройстве.";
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
    $("settingsSuccess").textContent = "Примеры призов восстановлены на этом устройстве.";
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

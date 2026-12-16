const STORAGE_KEY = "esquadpro-data-v1";
const types = {
  window2: { label: "Janela de correr · 2 folhas", short: "Janela 2 folhas", leaves: 2, aluminum: 6.4, kit: "window2", kind: "sliding" },
  window4: { label: "Janela de correr · 4 folhas", short: "Janela 4 folhas", leaves: 4, aluminum: 9.2, kit: "window4", kind: "sliding4" },
  maxim: { label: "Janela Maxim-Ar · 1 folha", short: "Janela Maxim-Ar", leaves: 1, aluminum: 6.5, kit: "maxim", kind: "maxim" },
  door: { label: "Porta de correr · 2 folhas", short: "Porta 2 folhas", leaves: 2, aluminum: 7.6, kit: "door", kind: "sliding" },
  shower: { label: "Box frontal · 1 fixa + 1 correr", short: "Box frontal", leaves: 2, aluminum: 0, kit: "shower", kind: "shower" },
  fixed: { label: "Vidro fixo / vitrine", short: "Vidro fixo", leaves: 1, aluminum: 4.1, kit: "fixed", kind: "fixed" }
};
const lines = { suprema: "Linha Suprema", gold: "Linha Gold", tempered: "Temperado Engenharia" };
const finishes = { white: "Branco eletrostático", black: "Preto fosco", natural: "Anodizado natural fosco", bronze: "Bronze", wood: "Amadeirado" };
const finishColors = { white: "#e5e7eb", black: "#263142", natural: "#9ca3af", bronze: "#806247", wood: "#76513a" };
const glassNames = { clear8: "Temperado 8mm incolor", green8: "Temperado 8mm verde", smoke8: "Temperado 8mm fumê", clear10: "Temperado 10mm incolor", laminated: "Laminado 8mm (4+4)", common4: "Comum 4mm" };
const glassTints = { clear8: "rgba(147,197,253,.3)", green8: "rgba(34,150,120,.35)", smoke8: "rgba(71,85,105,.42)", clear10: "rgba(147,197,253,.34)", laminated: "rgba(191,219,254,.35)", common4: "rgba(186,230,253,.28)" };
const typeNames = Object.fromEntries(Object.entries(types).map(([key, val]) => [key, val.label]));
const defaults = {
  prices: {
    aluminum: { white: 48, black: 53, natural: 45, bronze: 52, wood: 68 },
    glass: { clear8: 260, green8: 310, smoke8: 325, clear10: 390, laminated: 360, common4: 95 },
    kits: { window2: 95, window4: 165, maxim: 105, door: 150, shower: 185, fixed: 35 },
    waste: 12, labor: 24, margin: 35
  },
  company: { name: "Vidraçaria Modelo", cnpj: "12.345.678/0001-90", phone: "(11) 3333-2020", address: "Rua das Oficinas, 245 · São Paulo - SP" },
  quotes: [],
  sequence: 2
};
const $ = selector => document.querySelector(selector);
const money = value => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(value) || 0);
const number = value => new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 }).format(Number(value) || 0);
const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
const round50 = value => Math.ceil(value / 50) * 50;

function seedData() {
  const data = structuredClone(defaults);
  const first = {
    type: "window2", line: "suprema", finish: "black", glass: "clear8", environment: "Sala",
    width: 1200, height: 1000, quantity: 2
  };
  const second = {
    type: "shower", line: "tempered", finish: "natural", glass: "clear8", environment: "Banheiro",
    width: 1400, height: 1900, quantity: 1
  };
  data.quotes.push({
    id: "ORC-0001", client: "Mariana Costa", phone: "(11) 98888-1234", address: "Rua das Palmeiras, 120 · São Paulo - SP",
    delivery: 15, validity: 10, payment: "50% de entrada + 50% na entrega", status: "Enviado",
    createdAt: new Date().toISOString(), items: [calculateItem(first, data.prices), calculateItem(second, data.prices)]
  });
  return data;
}

function loadData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return seedData();
    const parsed = JSON.parse(saved);
    if (!parsed || !parsed.prices || !parsed.company || !Array.isArray(parsed.quotes)) throw new Error("Formato de dados inválido.");
    return { ...structuredClone(defaults), ...parsed, prices: { ...structuredClone(defaults.prices), ...parsed.prices }, company: { ...defaults.company, ...parsed.company } };
  } catch (error) {
    console.error("Não foi possível carregar os dados locais:", error);
    return seedData();
  }
}
let state = loadData();
let activeQuote = null;
let currentItem = null;
let toastTimer;

function persist() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
function notify(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
}
function quoteFromForm() {
  return {
    client: $("#client").value.trim(), phone: $("#phone").value.trim(), address: $("#address").value.trim(),
    delivery: Math.max(1, Number($("#delivery").value) || 1), validity: Math.max(1, Number($("#validity").value) || 1),
    payment: $("#payment").value.trim()
  };
}
function getItemInput() {
  return {
    type: $("#type").value, line: $("#line").value, finish: $("#finish").value, glass: $("#glass").value,
    environment: $("#environment").value.trim() || "Ambiente", width: Number($("#width").value),
    height: Number($("#height").value), quantity: Math.max(1, Number($("#quantity").value) || 1)
  };
}
function calculateItem(input, prices = state.prices) {
  const meta = types[input.type] || types.window2;
  const width = Math.max(100, Number(input.width) || 100);
  const height = Math.max(100, Number(input.height) || 100);
  const quantity = Math.max(1, Number(input.quantity) || 1);
  const glassHeight = round50(height);
  const panelWidths = meta.kind === "sliding4"
    ? [width / 4, width / 4, width / 4, width / 4]
    : meta.kind === "sliding" || meta.kind === "shower"
      ? [width / 2, width / 2]
      : [width];
  const glassWidth = round50(panelWidths[0]);
  const glassAreaPerPiece = panelWidths.reduce(
    (area, panelWidth) => area + Math.max(round50(panelWidth) * glassHeight / 1000000, 0.25),
    0
  );
  const glassArea = glassAreaPerPiece * quantity;
  const lineFactor = input.line === "gold" ? 1.16 : input.line === "tempered" ? 0.93 : 1;
  const perimeterM = (width + height) * 2 / 1000;
  const divisionsM = meta.kind === "sliding4" ? width / 1000 * 2 : meta.leaves > 1 ? width / 1000 : 0;
  const aluminumKg = (perimeterM + divisionsM) * meta.aluminum * lineFactor * quantity * (1 + prices.waste / 100);
  const aluminumCost = aluminumKg * (prices.aluminum[input.finish] || 0);
  const glassCost = glassArea * (prices.glass[input.glass] || 0);
  const kitCost = (prices.kits[meta.kit] || 0) * quantity;
  const materials = aluminumCost + glassCost + kitCost;
  const laborCost = materials * prices.labor / 100;
  const productionCost = materials + laborCost;
  const profit = productionCost * prices.margin / 100;
  const total = productionCost + profit;
  return {
    ...input, width, height, quantity, glassWidth, glassHeight, glassAreaPerPiece, glassArea,
    aluminumKg, aluminumCost, glassCost, kitCost, laborCost, productionCost, profit, total,
    unitPrice: total / quantity, meta: { type: meta.label, line: lines[input.line], finish: finishes[input.finish], glass: glassNames[input.glass] }
  };
}
function currentFormCalc() {
  return calculateItem(getItemInput());
}

function cadSvg(item, compact = false) {
  const meta = types[item.type] || types.window2;
  const stroke = finishColors[item.finish] || finishColors.black;
  const glass = glassTints[item.glass] || glassTints.clear8;
  const w = 360, h = 260;
  const left = 67, top = 38, width = 228, height = 166, right = left + width, bottom = top + height;
  const frame = 7;
  const parts = [];
  parts.push(`<rect x="${left}" y="${top}" width="${width}" height="${height}" rx="1" fill="${glass}" stroke="${stroke}" stroke-width="8"/>`);
  if (meta.kind === "sliding") {
    parts.push(`<line x1="${left + width / 2}" y1="${top + 2}" x2="${left + width / 2}" y2="${bottom - 2}" stroke="${stroke}" stroke-width="6"/>`);
    parts.push(`<line x1="${left + 9}" y1="${top + height / 2}" x2="${right - 9}" y2="${top + height / 2}" stroke="${stroke}" stroke-width="2" opacity=".65"/>`);
    parts.push(`<path d="M${left + 55} ${top + 85}h38m-9-8 9 8-9 8M${right - 55} ${top + 85}h-38m9-8-9 8 9 8" fill="none" stroke="#2563eb" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`);
  } else if (meta.kind === "sliding4") {
    for (let i = 1; i < 4; i++) parts.push(`<line x1="${left + width * i / 4}" y1="${top + 2}" x2="${left + width * i / 4}" y2="${bottom - 2}" stroke="${stroke}" stroke-width="5"/>`);
    parts.push(`<path d="M${left + 105} ${top + 85}h25m-7-7 7 7-7 7M${left + 122} ${top + 108}h-25m7-7-7 7 7 7" fill="none" stroke="#2563eb" stroke-width="2"/>`);
  } else if (meta.kind === "maxim") {
    parts.push(`<line x1="${left + 2}" y1="${top + 12}" x2="${right - 2}" y2="${bottom - 12}" stroke="${stroke}" stroke-width="4"/>`);
    parts.push(`<path d="M${left + 113} ${bottom - 42}v-37m-7 9 7-9 7 9" fill="none" stroke="#2563eb" stroke-width="3"/>`);
    parts.push(`<path d="M${left + 12} ${bottom - 6}h18" stroke="${stroke}" stroke-width="3"/>`);
  } else if (meta.kind === "shower") {
    parts.push(`<line x1="${left + width * .54}" y1="${top + 2}" x2="${left + width * .54}" y2="${bottom - 2}" stroke="${stroke}" stroke-width="6"/>`);
    parts.push(`<line x1="${left + width * .54}" y1="${top + height / 2}" x2="${right - 5}" y2="${top + height / 2}" stroke="${stroke}" stroke-width="2" opacity=".65"/>`);
    parts.push(`<circle cx="${right - 17}" cy="${top + height / 2}" r="3" fill="${stroke}"/>`);
    parts.push(`<path d="M${left + width * .65} ${top + 85}h35m-8-8 8 8-8 8" fill="none" stroke="#2563eb" stroke-width="2"/>`);
  } else {
    parts.push(`<circle cx="${left + width / 2}" cy="${top + height / 2}" r="12" fill="none" stroke="#2563eb" stroke-width="2"/>`);
    parts.push(`<text x="${left + width / 2}" y="${top + height / 2 + 5}" text-anchor="middle" fill="#2563eb" font-size="13" font-family="sans-serif">F</text>`);
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(meta.label)}, ${item.width} por ${item.height} milímetros">
    <defs><marker id="arrow" markerWidth="7" markerHeight="7" refX="3.5" refY="3.5" orient="auto-start-reverse"><path d="M0 0 7 3.5 0 7z" fill="#64748b"/></marker></defs>
    <g fill="none" stroke="#94a3b8" stroke-width="1">
      <path d="M${left} 20v12M${right} 20v12M${left} 25h${width}" marker-start="url(#arrow)" marker-end="url(#arrow)"/>
      <path d="M${left - 22} ${top}h16M${left - 22} ${bottom}h16M${left - 17} ${top}v${height}" marker-start="url(#arrow)" marker-end="url(#arrow)"/>
    </g>
    <text x="${left + width / 2}" y="17" text-anchor="middle" fill="#475569" font-size="11" font-family="sans-serif">${number(item.width)} mm</text>
    <text x="15" y="${top + height / 2}" text-anchor="middle" fill="#475569" font-size="11" font-family="sans-serif" transform="rotate(-90 15 ${top + height / 2})">${number(item.height)} mm</text>
    ${parts.join("")}
    <text x="${left}" y="${bottom + 25}" fill="#64748b" font-size="9" font-family="sans-serif">${meta.kind === "fixed" ? "F = FIXO" : meta.kind === "maxim" ? "PROJEÇÃO" : "SENTIDO DE ABERTURA"}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function refreshPreview() {
  const item = currentFormCalc();
  $("#cadPreview").innerHTML = `<img src="${cadSvg(item)}" alt="Desenho técnico esquemático da esquadria">`;
  $("#cadDimensions").textContent = `${number(item.width)} × ${number(item.height)} mm`;
  $("#specName").textContent = types[item.type].label;
  $("#specSystem").textContent = `${lines[item.line]} · ${finishes[item.finish]}`;
  $("#specArea").textContent = `${number(item.width * item.height / 1000000)} m²`;
  $("#specGlassArea").textContent = `${number(item.glassArea)} m²`;
  $("#specPrice").textContent = money(item.unitPrice);
}
function addItem() {
  if (!$("#quoteForm").reportValidity()) return;
  const item = currentFormCalc();
  if (!activeQuote) activeQuote = { id: null, status: "Rascunho", items: [] };
  activeQuote.items.push(item);
  renderItems();
  refreshPreview();
  notify("Item adicionado ao orçamento.");
}
function renderItems() {
  const list = $("#itemsList");
  $("#itemCount").textContent = activeQuote?.items?.length || 0;
  if (!activeQuote?.items?.length) {
    list.innerHTML = `<div class="empty-items"><span>▧</span><strong>Seu projeto começa aqui</strong><p>Configure a esquadria acima e adicione o primeiro item.</p></div>`;
  } else {
    list.innerHTML = activeQuote.items.map((item, index) => `<div class="item-row">
      <img class="item-thumb" src="${cadSvg(item, true)}" alt="">
      <div class="item-description"><strong>${esc(item.environment)} <small>× ${item.quantity}</small></strong><span>${esc(types[item.type].short)} · ${number(item.width)} × ${number(item.height)} mm</span><span>${esc(lines[item.line])} · ${esc(glassNames[item.glass])}</span></div>
      <div class="item-price"><strong>${money(item.total)}</strong><small>${money(item.unitPrice)} / un.</small></div>
      <button class="icon-button remove-item" data-index="${index}" aria-label="Remover item">×</button></div>`).join("");
  }
  const total = (activeQuote?.items || []).reduce((sum, item) => sum + item.total, 0);
  $("#grandTotal").textContent = money(total);
  renderXray();
}
function renderXray() {
  const items = activeQuote?.items || [];
  const sums = items.reduce((all, item) => {
    ["glassCost", "aluminumCost", "kitCost", "laborCost", "productionCost", "profit"].forEach(key => all[key] += Number(item[key]) || 0);
    return all;
  }, { glassCost: 0, aluminumCost: 0, kitCost: 0, laborCost: 0, productionCost: 0, profit: 0 });
  $("#xrayNumbers").innerHTML = [
    ["Vidro", sums.glassCost], ["Alumínio", sums.aluminumCost], ["Ferragens & acessórios", sums.kitCost],
    ["Mão de obra / instalação", sums.laborCost], ["Custo de produção", sums.productionCost], ["Lucro líquido estimado", sums.profit]
  ].map(([label, amount], index) => `<div class="cost-item ${index > 3 ? "cost-emphasis" : ""}"><span>${label}</span><strong>${money(amount)}</strong>${index === 4 ? `<small>Margem aplicada: ${number(state.prices.margin)}%</small>` : ""}</div>`).join("");
}
function saveQuote(status = "Rascunho") {
  const data = quoteFromForm();
  if (!data.client) {
    $("#client").focus();
    notify("Informe o nome do cliente para salvar.");
    return false;
  }
  if (!activeQuote) activeQuote = { id: null, items: [] };
  activeQuote = { ...activeQuote, ...data, status, updatedAt: new Date().toISOString() };
  if (!activeQuote.id) {
    activeQuote.id = `ORC-${String(state.sequence++).padStart(4, "0")}`;
    activeQuote.createdAt = new Date().toISOString();
    state.quotes.unshift(activeQuote);
  } else {
    const existing = state.quotes.findIndex(quote => quote.id === activeQuote.id);
    if (existing < 0) state.quotes.unshift(activeQuote);
    else state.quotes[existing] = activeQuote;
  }
  persist();
  $("#quoteNumber").textContent = activeQuote.id;
  renderHistory();
  return true;
}
function loadQuote(quote, duplicate = false) {
  activeQuote = structuredClone(quote);
  if (duplicate) {
    activeQuote.id = null;
    activeQuote.status = "Rascunho";
  }
  $("#client").value = duplicate ? `${quote.client} (cópia)` : quote.client;
  $("#phone").value = quote.phone || "";
  $("#address").value = quote.address || "";
  $("#delivery").value = quote.delivery || 15;
  $("#validity").value = quote.validity || 10;
  $("#payment").value = quote.payment || "";
  $("#quoteNumber").textContent = duplicate ? "NOVO" : quote.id;
  renderItems();
}
function blankQuote() {
  activeQuote = { id: null, status: "Rascunho", items: [] };
  $("#quoteForm").reset();
  $("#delivery").value = 15; $("#validity").value = 10; $("#payment").value = "50% de entrada + 50% na entrega";
  $("#width").value = 1200; $("#height").value = 1000; $("#quantity").value = 1; $("#environment").value = "Sala";
  $("#quoteNumber").textContent = "NOVO";
  renderItems(); refreshPreview();
}
function renderProposal() {
  if (!activeQuote || !activeQuote.items?.length) {
    notify("Adicione pelo menos um item antes de gerar a proposta.");
    return false;
  }
  const form = quoteFromForm();
  const quote = { ...activeQuote, ...form };
  const total = quote.items.reduce((sum, item) => sum + item.total, 0);
  const quoteId = quote.id || "NOVO";
  const itemRows = quote.items.map((item, index) => `<tr>
    <td class="proposal-item-cell"><img src="${cadSvg(item, true)}" alt="Desenho ${esc(types[item.type].short)}"><div><strong>${esc(item.environment)} · ${esc(types[item.type].short)}</strong><small>${item.quantity} un. · ${number(item.width)} × ${number(item.height)} mm</small></div></td>
    <td>${esc(lines[item.line])}<br><small>${esc(finishes[item.finish])}</small></td>
    <td>${esc(glassNames[item.glass])}</td><td>${money(item.unitPrice)}</td><td><strong>${money(item.total)}</strong></td>
  </tr>`).join("");
  $("#proposalDocument").innerHTML = `<div class="proposal-brand"><div class="proposal-logo"><span class="brand-mark">E</span><div><strong>${esc(state.company.name)}</strong><small>${esc(state.company.cnpj)}</small></div></div><div class="company-contact">${esc(state.company.phone)}<br>${esc(state.company.address)}</div></div>
    <div class="proposal-title-row"><div><p class="eyebrow">PROPOSTA COMERCIAL</p><h1>Esquadrias feitas para durar.</h1><p class="proposal-lead">Obrigado por escolher nosso trabalho. Confira os detalhes do seu projeto.</p></div><div class="proposal-ref"><strong>${esc(quoteId)}</strong><span>EMITIDA EM ${new Date().toLocaleDateString("pt-BR")}</span><span>VÁLIDA POR ${Number(quote.validity) || 10} DIAS</span></div></div>
    <div class="client-block"><div><span>PROPOSTA PARA</span><strong>${esc(quote.client || "—")}</strong><small>${esc(quote.phone || "")}</small></div><div><span>ENDEREÇO DA OBRA</span><strong>${esc(quote.address || "A combinar")}</strong></div><div><span>PRAZO ESTIMADO</span><strong>${Number(quote.delivery) || 15} dias úteis</strong></div></div>
    <h3 class="proposal-section-title">Itens e especificações</h3><div class="proposal-table-wrap"><table class="proposal-table"><thead><tr><th>ITEM / DESENHO</th><th>SISTEMA / ACABAMENTO</th><th>VIDRO</th><th>VALOR UNITÁRIO</th><th>TOTAL</th></tr></thead><tbody>${itemRows}</tbody></table></div>
    <div class="proposal-bottom"><div class="proposal-terms"><h3>Condições comerciais</h3><p><strong>Pagamento:</strong> ${esc(quote.payment || "A combinar")}</p><p><strong>Prazo:</strong> até ${Number(quote.delivery) || 15} dias úteis após aprovação e confirmação das medidas.</p><p><strong>Garantia:</strong> 12 meses contra defeitos de fabricação, conforme condições acordadas. Vidros e instalação devem ser inspecionados no recebimento.</p><p class="fine-print">Medidas e valores sujeitos à conferência técnica do vão. Este documento não substitui projeto executivo nem normas técnicas aplicáveis.</p></div><div class="proposal-total"><span>INVESTIMENTO TOTAL</span><strong>${money(total)}</strong><small>Valor estimado para os itens descritos</small></div></div>
    <div class="signature-row"><div><span></span><small>${esc(state.company.name)} · Responsável</small></div><div><span></span><small>${esc(quote.client || "Cliente")} · Aprovação</small></div></div>
    <div class="proposal-footer"><span>${esc(state.company.name)} · ${esc(state.company.phone)}</span><span>Proposta ${esc(quoteId)} · ${new Date().toLocaleDateString("pt-BR")}</span></div>`;
  return true;
}

function renderSettings() {
  $("#aluminumPrices").innerHTML = Object.entries(finishes).map(([key, label]) => `<label class="field">${label}<span class="input-suffix"><span>R$/kg</span><input type="number" min="0" step=".5" data-price="aluminum.${key}" value="${state.prices.aluminum[key]}"></span></label>`).join("");
  $("#glassPrices").innerHTML = Object.entries(glassNames).map(([key, label]) => `<label class="field">${label}<span class="input-suffix"><span>R$/m²</span><input type="number" min="0" step="1" data-price="glass.${key}" value="${state.prices.glass[key]}"></span></label>`).join("");
  $("#kitPrices").innerHTML = Object.entries(types).map(([key, meta]) => `<label class="field">${meta.short}<span class="input-suffix"><span>R$/kit</span><input type="number" min="0" step="1" data-price="kits.${key}" value="${state.prices.kits[key]}"></span></label>`).join("");
  $("#wasteSetting").value = state.prices.waste;
  $("#laborSetting").value = state.prices.labor;
  $("#marginSetting").value = state.prices.margin;
  $("#companyName").value = state.company.name;
  $("#companyCnpj").value = state.company.cnpj;
  $("#companyPhone").value = state.company.phone;
  $("#companyAddress").value = state.company.address;
}
function saveSettings() {
  document.querySelectorAll("[data-price]").forEach(input => {
    const [group, key] = input.dataset.price.split(".");
    state.prices[group][key] = Math.max(0, Number(input.value) || 0);
  });
  state.prices.waste = Math.min(100, Math.max(0, Number($("#wasteSetting").value) || 0));
  state.prices.labor = Math.min(100, Math.max(0, Number($("#laborSetting").value) || 0));
  state.prices.margin = Math.min(300, Math.max(0, Number($("#marginSetting").value) || 0));
  state.company = {
    name: $("#companyName").value.trim() || "Minha vidraçaria",
    cnpj: $("#companyCnpj").value.trim(), phone: $("#companyPhone").value.trim(), address: $("#companyAddress").value.trim()
  };
  persist();
  refreshPreview();
  renderItems();
  if (activeQuote?.items?.length) {
    activeQuote.items = activeQuote.items.map(item => calculateItem(item));
    renderItems();
  }
  notify("Preços e dados da empresa salvos.");
}
function renderHistory() {
  const quotes = state.quotes || [];
  const approved = quotes.filter(quote => quote.status === "Aprovado").length;
  $("#historySummary").innerHTML = `<div><span>ORÇAMENTOS</span><strong>${quotes.length}</strong></div><div><span>APROVADOS</span><strong>${approved}</strong></div><div><span>VALOR EM PROPOSTAS</span><strong>${money(quotes.reduce((sum, quote) => sum + (quote.items || []).reduce((value, item) => value + item.total, 0), 0))}</strong></div>`;
  const query = ($("#historySearch")?.value || "").toLocaleLowerCase("pt-BR");
  const filtered = quotes.filter(quote => `${quote.client} ${quote.id}`.toLocaleLowerCase("pt-BR").includes(query));
  if (!filtered.length) {
    $("#historyList").innerHTML = `<div class="empty-history"><span>◷</span><strong>Nenhum orçamento encontrado</strong><p>Salve uma proposta para vê-la aqui.</p></div>`;
    return;
  }
  $("#historyList").innerHTML = `<div class="history-table-head"><span>CLIENTE / REFERÊNCIA</span><span>ITENS</span><span>DATA</span><span>VALOR</span><span>STATUS</span><span>AÇÕES</span></div>` + filtered.map(quote => {
    const total = (quote.items || []).reduce((sum, item) => sum + item.total, 0);
    return `<div class="history-row"><div class="history-client"><span class="client-avatar">${esc((quote.client || "?").slice(0, 1).toUpperCase())}</span><div><strong>${esc(quote.client || "Sem cliente")}</strong><small>${esc(quote.id)}</small></div></div><span>${quote.items?.length || 0} ${quote.items?.length === 1 ? "item" : "itens"}</span><span>${new Date(quote.createdAt || Date.now()).toLocaleDateString("pt-BR")}</span><strong>${money(total)}</strong><select class="status-select" data-status="${esc(quote.id)}"><option ${quote.status === "Rascunho" ? "selected" : ""}>Rascunho</option><option ${quote.status === "Enviado" ? "selected" : ""}>Enviado</option><option ${quote.status === "Aprovado" ? "selected" : ""}>Aprovado</option><option ${quote.status === "Em Produção" ? "selected" : ""}>Em Produção</option></select><div class="row-actions"><button data-action="edit" data-id="${esc(quote.id)}" title="Editar">↗</button><button data-action="duplicate" data-id="${esc(quote.id)}" title="Duplicar">▣</button><button data-action="delete" data-id="${esc(quote.id)}" title="Excluir">×</button></div></div>`;
  }).join("");
}
function setTab(tab) {
  document.querySelectorAll(".tab").forEach(button => button.classList.toggle("active", button.dataset.tab === tab));
  document.querySelectorAll(".view").forEach(view => view.classList.toggle("active", view.id === `${tab}View`));
  if (tab === "proposal") renderProposal();
  if (tab === "history") renderHistory();
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function exportBackup() {
  const blob = new Blob([JSON.stringify({ app: "EsquadPro", version: 1, exportedAt: new Date().toISOString(), ...state }, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `esquadpro-backup-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(link.href);
  notify("Backup exportado.");
}
async function importBackup(file) {
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    if (!parsed.prices || !parsed.company || !Array.isArray(parsed.quotes)) throw new Error("O arquivo não contém um backup EsquadPro válido.");
    const quoteIds = new Set();
    for (const quote of parsed.quotes) {
      if (!quote.id || !Array.isArray(quote.items) || quoteIds.has(quote.id)) throw new Error("O backup contém orçamentos inválidos ou referências repetidas.");
      quoteIds.add(quote.id);
    }
    state = { ...structuredClone(defaults), ...parsed, prices: { ...structuredClone(defaults.prices), ...parsed.prices }, company: { ...defaults.company, ...parsed.company } };
    persist();
    renderSettings(); renderHistory(); renderItems(); refreshPreview();
    notify("Backup restaurado com sucesso.");
  } catch (error) {
    console.error("Falha ao importar backup:", error);
    notify(`Não foi possível importar: ${error.message}`);
  } finally {
    $("#importBackup").value = "";
  }
}

document.querySelectorAll(".tab").forEach(button => button.addEventListener("click", () => setTab(button.dataset.tab)));
$("#addItem").addEventListener("click", addItem);
$("#itemsList").addEventListener("click", event => {
  const button = event.target.closest(".remove-item");
  if (!button) return;
  activeQuote.items.splice(Number(button.dataset.index), 1);
  renderItems();
});
["type", "line", "finish", "glass", "width", "height", "quantity"].forEach(id => $(`#${id}`).addEventListener("input", refreshPreview));
$("#saveDraft").addEventListener("click", () => { if (saveQuote("Rascunho")) notify("Rascunho salvo no histórico."); });
$("#showProposal").addEventListener("click", () => {
  if (!saveQuote(activeQuote?.status === "Aprovado" ? "Aprovado" : "Enviado")) return;
  renderProposal();
  setTab("proposal");
});
$("#modeToggle").addEventListener("click", () => {
  const hidden = $("#xrayCard").classList.toggle("client-mode");
  $("#modeToggle").innerHTML = hidden ? "Modo Empresário <span>◉</span>" : "Modo Cliente <span>◉</span>";
});
$("#saveSettings").addEventListener("click", saveSettings);
$("#openCompany").addEventListener("click", () => setTab("settings"));
$("#printButton").addEventListener("click", () => window.print());
$("#whatsappButton").addEventListener("click", () => {
  if (!renderProposal()) return;
  const quote = { ...activeQuote, ...quoteFromForm() };
  const total = quote.items.reduce((sum, item) => sum + item.total, 0);
  const itemText = quote.items.map(item => `• ${item.environment}: ${types[item.type].short} ${item.width}×${item.height} mm (${item.quantity} un.) — ${money(item.total)}`).join("\n");
  const message = `Olá, ${quote.client || "tudo bem"}! Segue o resumo da proposta ${quote.id || ""}:\n\n${itemText}\n\n*Total: ${money(total)}*\nPagamento: ${quote.payment}\nPrazo: ${quote.delivery} dias úteis\n\n${state.company.name}`;
  const digits = (quote.phone || "").replace(/\D/g, "");
  window.open(`https://wa.me/${digits}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
});
$("#newQuote").addEventListener("click", () => { blankQuote(); setTab("builder"); });
$("#historySearch").addEventListener("input", renderHistory);
$("#historyList").addEventListener("change", event => {
  const id = event.target.dataset.status;
  if (!id) return;
  const quote = state.quotes.find(item => item.id === id);
  if (quote) { quote.status = event.target.value; persist(); renderHistory(); }
});
$("#historyList").addEventListener("click", event => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const quote = state.quotes.find(item => item.id === button.dataset.id);
  if (!quote) return;
  if (button.dataset.action === "delete") {
    if (!window.confirm(`Excluir o orçamento ${quote.id} de ${quote.client}? Esta ação não pode ser desfeita.`)) return;
    state.quotes = state.quotes.filter(item => item.id !== quote.id);
    if (activeQuote?.id === quote.id) blankQuote();
    persist(); renderHistory(); notify("Orçamento excluído.");
  } else if (button.dataset.action === "edit") {
    loadQuote(quote); setTab("builder"); notify(`Editando ${quote.id}.`);
  } else {
    loadQuote(quote, true); setTab("builder"); notify("Cópia criada. Salve para gerar uma nova referência.");
  }
});
$("#exportBackup").addEventListener("click", exportBackup);
$("#importBackup").addEventListener("change", event => importBackup(event.target.files[0]));
$("#quoteForm").addEventListener("submit", event => event.preventDefault());

renderSettings();
renderHistory();
const exampleQuote = state.quotes[0];
if (exampleQuote) loadQuote(exampleQuote);
else blankQuote();
refreshPreview();

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(error => console.error("Falha ao registrar o service worker:", error)));
}
let installPrompt;
window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  installPrompt = event;
  $("#installButton").hidden = false;
});
$("#installButton").addEventListener("click", async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  $("#installButton").hidden = true;
});

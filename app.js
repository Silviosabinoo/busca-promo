(() => {
  "use strict";

  const $ = id => document.getElementById(id);

  // LOJAS
  const stores = [
    {id:"google",name:"Google Shopping",url:q=>`https://www.google.com/search?tbm=shop&q=${q}`},
    {id:"mercadolivre",name:"Mercado Livre",url:q=>`https://lista.mercadolivre.com.br/${q}`},
    {id:"amazon",name:"Amazon Brasil",url:q=>`https://www.amazon.com.br/s?k=${q}`},
    {id:"shopee",name:"Shopee",url:q=>`https://shopee.com.br/search?keyword=${q}`},
    {id:"magalu",name:"Magazine Luiza",url:q=>`https://www.magazineluiza.com.br/busca/${q}/`},
    {id:"kabum",name:"KaBuM!",url:q=>`https://www.kabum.com.br/busca/${q}`},
    {id:"aliexpress",name:"AliExpress",url:q=>`https://pt.aliexpress.com/w/wholesale-${q}.html`},
    {id:"casasbahia",name:"Casas Bahia",url:q=>`https://www.casasbahia.com.br/${q}/b`},
    {id:"carrefour",name:"Carrefour",url:q=>`https://www.google.com/search?q=site%3Acarrefour.com.br+${q}`}
  ];

  // SELEÇÃO DE LOJAS
  const choices = $("storeChoices");

  stores.forEach(store => {
    const label = document.createElement("label");
    label.className = "store-option";

    const input = document.createElement("input");
    input.type = "checkbox";
    input.value = store.id;
    input.checked = true;

    label.append(input, document.createTextNode(store.name));
    choices.append(label);
  });

  $("selectAll").addEventListener("click", () => {
    choices.querySelectorAll("input").forEach(input => {
      input.checked = true;
    });
  });

  // PESQUISA SEM API
  $("searchForm").addEventListener("submit", event => {
    event.preventDefault();

    const product = $("product").value.trim();
    if (!product) return;

    const query = [
      product,
      $("sortHint").value,
      $("maxPrice").value
        ? `até R$ ${$("maxPrice").value}`
        : ""
    ].filter(Boolean).join(" ");

    const encoded = encodeURIComponent(query).replace(/%20/g, "+");

    const normalizeName = value =>
  String(value || "").trim().toLowerCase().replace(/\s+/g, " ");

const matchingOffers = readOffers().filter(item =>
  normalizeName(item.name) === normalizeName(product)
);

const priceByStore = new Map();

matchingOffers.forEach(item => {
  if (item.shippingInfo === "Frete a consultar") return;

  const total = Number(item.price) + Number(item.shipping);

  if (!Number.isFinite(total)) return;

  const current = priceByStore.get(item.store);

  if (current === undefined || total < current) {
    priceByStore.set(item.store, total);
  }
});

const selected = stores.filter(store => {
  const input = choices.querySelector(
    `input[value="${store.id}"]`
  );
  return input && input.checked;
});

selected.sort((a, b) => {
  const priceA = priceByStore.get(a.name);
  const priceB = priceByStore.get(b.name);

  if (priceA === undefined && priceB === undefined) return 0;
  if (priceA === undefined) return 1;
  if (priceB === undefined) return -1;

  return priceA - priceB;
});

    if (!selected.length) {
      alert("Selecione pelo menos uma loja.");
      return;
    }

    const list = $("resultLinks");
    list.replaceChildren();

    selected.forEach(store => {
      const link = document.createElement("a");
      link.className = "result-link";
      link.href = store.url(encoded);
      link.target = "_blank";
      link.rel = "noopener noreferrer";

      const name = document.createElement("span");
      name.textContent = store.name;

      const hint = document.createElement("small");
      hint.textContent = "Abrir pesquisa ↗";

      link.append(name, hint);
      list.append(link);
    });

    $("resultSummary").textContent =
      `Pesquisas preparadas para "${product}".`;

    $("resultsPanel").hidden = false;
    $("resultsPanel").scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  });

  // CADASTRO DE OFERTAS
  const OFFER_KEY = "buscapromo_offers_v1";

  function readOffers() {
    try {
      const items = JSON.parse(localStorage.getItem(OFFER_KEY) || "[]");
      let changed = false;
      items.forEach((item, index) => {
        if (!item.id) {
          item.id = `migrated-${Date.now()}-${index}`;
          changed = true;
        }
      });
      if (changed) localStorage.setItem(OFFER_KEY, JSON.stringify(items));
      return items;
    } catch {
      return [];
    }
  }

  function saveOffers(items) {
    localStorage.setItem(OFFER_KEY, JSON.stringify(items));
    renderOffers();
  }

  // CRIA A ÁREA DE CADASTRO E CARDS
  const offersPanel = document.createElement("section");
  offersPanel.className = "panel offers-manager";
  offersPanel.innerHTML = `
    <h2>Cadastro de ofertas</h2>
    <p class="muted">Cadastre ofertas encontradas nas lojas. O Busca Promo destaca as cinco menores ofertas com preço e frete confirmados.</p>
    <form id="offerForm" class="compare-form">
      <div class="grow"><label for="offerName">Nome do produto</label><input id="offerName" required placeholder="Ex.: Smart TV Samsung 50"></div>
      <div class="grow"><label for="offerStore">Loja</label><select id="offerStore"><option value="">Escolha a loja</option>${stores.map(s => `<option value="${s.name}">${s.name}</option>`).join("")}<option value="Outra loja">Outra loja</option></select></div>
      <div class="price-field"><label for="offerPrice">Preço atual (R$)</label><input id="offerPrice" type="number" min="0.01" step="0.01" required placeholder="1500"></div>
      <div class="price-field"><label for="offerShipping">Frete (R$)</label><input id="offerShipping" type="number" min="0" step="0.01" value="0" required></div>
      <div class="grow"><label for="offerShippingInfo">Situação do frete</label><select id="offerShippingInfo"><option value="Frete a consultar">Frete a consultar</option><option value="Frete grátis confirmado">Frete grátis confirmado</option><option value="Frete informado">Frete informado</option></select></div>
      <div class="grow">
  <label for="offerPix">Preço no Pix (R$)</label>
  <input id="offerPix" type="number" min="0" step="0.01" placeholder="Ex.: 1500">
</div>
<div class="price-field">
  <label for="offerInstallmentCount">Quantidade de parcelas</label>
  <input id="offerInstallmentCount" type="number" min="1" step="1" placeholder="Ex.: 10">
</div>
<div class="price-field">
  <label for="offerInstallmentValue">Valor de cada parcela (R$)</label>
  <input id="offerInstallmentValue" type="number" min="0.01" step="0.01" placeholder="Ex.: 165">
</div>
      <div class="grow"><label for="offerLink">Link da oferta (opcional)</label><input id="offerLink" type="url" placeholder="https://..."></div>
      <button class="btn primary" type="submit">Cadastrar oferta</button>
    </form>
    <h3>As cinco melhores ofertas</h3>
    <p class="note">Ordenadas pelo menor preço total confirmado (produto + frete).</p>
    <div id="offerCards" class="ml-result-list"></div>
    <h3>Ofertas com frete a consultar</h3>
    <div id="incompleteOfferCards" class="ml-result-list"></div>
    <p class="note">Os dados são cadastrados manualmente e ficam salvos neste navegador. Confira as condições diretamente na loja antes de comprar.</p>
  `;

  const watchPanel = $("watchForm").closest(".panel");
  watchPanel.parentNode.insertBefore(offersPanel, watchPanel);

  function money(value) {
    return Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  function dateLabel(value) {
    if (!value) return "Data de cadastro não disponível";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "Data de cadastro não disponível" :
      `Cadastrado em ${date.toLocaleDateString("pt-BR")}`;
  }

  function makeOfferCard(item, isRanked, rank) {
    const card = document.createElement("article");
    card.className = "ml-result";
    if (item.image) {
      const img = document.createElement("img");
      img.src = item.image; img.alt = item.name; img.loading = "lazy";
      img.onerror = () => img.remove();
      card.append(img);
    }
    const info = document.createElement("div");
    info.className = "ml-info";
    const title = document.createElement("strong");
    title.textContent = `${isRanked ? `${rank}º lugar · ` : ""}${item.name}`;
    const store = document.createElement("small"); store.textContent = `Loja: ${item.store || "Loja não informada"}`;
    const price = document.createElement("strong"); price.textContent = `Preço: ${money(item.price)}`;
    const shipping = document.createElement("small");
    shipping.textContent = item.shippingInfo === "Frete a consultar"
      ? "Frete: a consultar — total ainda não confirmado"
      : `${item.shippingInfo}: ${money(item.shipping)}`;
    info.append(title, store, price, shipping);

    if (item.shippingInfo !== "Frete a consultar") {
      const total = document.createElement("strong");
      total.textContent = `TOTAL: ${money(Number(item.price) + Number(item.shipping))}`;
      info.append(total);
    }
    const pix = document.createElement("small");
pix.textContent = item.pix > 0
  ? `Preço no Pix: ${money(item.pix)}${
      item.shippingInfo !== "Frete a consultar"
        ? ` — Total com frete: ${money(item.pix + Number(item.shipping))}`
        : ""
    }`
  : "Preço no Pix: Não informado";

const installment = document.createElement("small");

if (item.installmentCount > 0 && item.installmentValue > 0) {
  const totalInstallment = item.installmentCount * item.installmentValue;

  installment.textContent =
    `Parcelamento: ${item.installmentCount}x de ${money(item.installmentValue)} — Total: ${money(totalInstallment)}`;
} else {
  installment.textContent = "Parcelamento: Não informado";
}

const updated = document.createElement("small");
    updated.textContent = dateLabel(item.createdAt);
    info.append(pix, installment, updated);

    if (item.link) {
      const link = document.createElement("a");
      link.href = item.link; link.target = "_blank"; link.rel = "noopener noreferrer";
      link.textContent = "Ver oferta na loja ↗"; info.append(link);
    }
    const remove = document.createElement("button");
    remove.className = "btn secondary"; remove.type = "button"; remove.textContent = "Excluir oferta";
    remove.addEventListener("click", () => {
      saveOffers(readOffers().filter(entry => entry.id !== item.id));
    });
    card.append(info, remove);
    return card;
  }

  function renderOffers() {
    const rankedRoot = $("offerCards");
    const incompleteRoot = $("incompleteOfferCards");
    rankedRoot.replaceChildren();
    incompleteRoot.replaceChildren();

    const items = readOffers().map(item => ({
      ...item,
      shippingInfo: item.shippingInfo || "Frete a consultar"
    }));
    const confirmed = items
      .filter(item => item.shippingInfo !== "Frete a consultar" &&
        Number.isFinite(Number(item.price)) && Number.isFinite(Number(item.shipping)))
      .sort((a, b) => (Number(a.price) + Number(a.shipping)) - (Number(b.price) + Number(b.shipping)))
      .slice(0, 5);
    const incomplete = items.filter(item => item.shippingInfo === "Frete a consultar");

    if (!confirmed.length) {
      const empty = document.createElement("p");
      empty.className = "muted";
      empty.textContent = "Ainda não há ofertas com frete confirmado para formar o ranking.";
      rankedRoot.append(empty);
    } else {
      confirmed.forEach((item, index) => rankedRoot.append(makeOfferCard(item, true, index + 1)));
    }
    if (!incomplete.length) {
      const empty = document.createElement("p");
      empty.className = "muted";
      empty.textContent = "Nenhuma oferta aguardando consulta de frete.";
      incompleteRoot.append(empty);
    } else {
      incomplete.forEach(item => incompleteRoot.append(makeOfferCard(item, false)));
    }
    const remaining = items.filter(item => item.shippingInfo !== "Frete a consultar" && !confirmed.some(best => best.id === item.id));
    if (remaining.length) {
      const note = document.createElement("p");
      note.className = "note";
      note.textContent = `${remaining.length} outra(s) oferta(s) confirmada(s) ficaram fora das cinco primeiras.`;
      rankedRoot.append(note);
    }
  }

  $("offerForm").addEventListener("submit", event => {
    event.preventDefault();
    const name = $("offerName").value.trim();
    const store = $("offerStore").value;
    const price = Number($("offerPrice").value);
    const shipping = Number($("offerShipping").value);
    const shippingInfo = $("offerShippingInfo").value;
    const pix = Number($("offerPix").value) || 0;
    const installmentCount = Number($("offerInstallmentCount").value) || 0;
    const installmentValue = Number($("offerInstallmentValue").value) || 0;
    const link = $("offerLink").value.trim();

    if (!name || !Number.isFinite(price) || price <= 0 ||
        !Number.isFinite(shipping) || shipping < 0) {
      alert("Confira o produto, a loja, o preço e o frete.");
      return;
    }
    const items = readOffers();
    items.push({
      id: (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`),
      name, store, price, shipping, shippingInfo,
      pix, installmentCount, installmentValue, link, createdAt: new Date().toISOString()
    });
    saveOffers(items);
    event.target.reset();
    $("offerShipping").value = "0";
    alert("Oferta cadastrada com sucesso!");
  });

  renderOffers();

  // LISTA DE DESEJOS
  const WATCH_KEY = "buscapromo_watch_v2";

  function readWatch() {
    try {
      return JSON.parse(localStorage.getItem(WATCH_KEY) || "[]");
    } catch {
      return [];
    }
  }

  function saveWatch(items) {
    localStorage.setItem(WATCH_KEY, JSON.stringify(items));
    renderWatch();
  }

  function renderWatch() {
    const root = $("watchList");
    root.replaceChildren();

    const items = readWatch();

    if (!items.length) {
      const empty = document.createElement("p");
      empty.className = "muted";
      empty.textContent = "Nenhum produto cadastrado ainda.";
      root.append(empty);
      return;
    }

    items.forEach((item, index) => {
      const row = document.createElement("div");
      row.className = "watch-item";

      const info = document.createElement("div");
      const name = document.createElement("strong");
      name.textContent = item.name;

      const price = document.createElement("small");
      price.textContent = `Preço desejado: ${money(item.price)}`;

      info.append(name, price);

      const remove = document.createElement("button");
      remove.className = "remove";
      remove.textContent = "Remover";

      remove.addEventListener("click", () => {
        const current = readWatch();
        current.splice(index, 1);
        saveWatch(current);
      });

      row.append(info, remove);
      root.append(row);
    });
  }

  $("watchForm").addEventListener("submit", event => {
    event.preventDefault();

    const name = $("watchName").value.trim();
    const price = Number($("watchPrice").value);

    if (!name || !Number.isFinite(price) || price <= 0) return;

    const items = readWatch();
    items.push({ name, price });

    saveWatch(items);
    event.target.reset();
  });

  renderWatch();

  // NOTIFICAÇÕES
  $("notifyBtn").addEventListener("click", async () => {
    if (!("Notification" in window)) {
      alert("Este navegador não oferece suporte a notificações.");
      return;
    }

    const permission = await Notification.requestPermission();

    if (permission === "granted") {
      new Notification("Busca Promo", {
        body: "Notificações ativadas neste dispositivo."
      });

      $("notifyBtn").textContent = "Notificações ativadas";
    } else {
      alert("A permissão não foi concedida.");
    }
  });

  // SERVICE WORKER
  if ("serviceWorker" in navigator &&
      location.protocol.startsWith("http")) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    });
  }

})();

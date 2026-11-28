```javascript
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

    const selected = stores.filter(store => {
      const input = choices.querySelector(
        `input[value="${store.id}"]`
      );
      return input && input.checked;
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

    $("mlStatus").textContent =
      "A pesquisa automática por API está desativada. Cadastre abaixo as ofertas encontradas nas lojas.";

    $("mlResults").replaceChildren();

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
      return JSON.parse(localStorage.getItem(OFFER_KEY) || "[]");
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
    <p class="muted">
      Registre ofertas encontradas nas lojas e organize os melhores preços.
    </p>

    <form id="offerForm" class="compare-form">
      <div class="grow">
        <label for="offerName">Nome do produto</label>
        <input id="offerName" required placeholder="Ex.: Smart TV Samsung 50">
      </div>

      <div class="grow">
        <label for="offerStore">Loja</label>
        <select id="offerStore" required>
          <option value="">Escolha a loja</option>
          ${stores.map(s => `<option value="${s.name}">${s.name}</option>`).join("")}
          <option value="Outra loja">Outra loja</option>
        </select>
      </div>

      <div class="grow">
        <label for="offerImage">Link da foto (opcional)</label>
        <input id="offerImage" type="url" placeholder="https://...">
      </div>

      <div class="price-field">
        <label for="offerPrice">Preço atual (R$)</label>
        <input id="offerPrice" type="number" min="0.01" step="0.01" required placeholder="1500">
      </div>

      <div class="price-field">
        <label for="offerOldPrice">Preço anterior (R$)</label>
        <input id="offerOldPrice" type="number" min="0" step="0.01" placeholder="1800">
      </div>

      <div class="price-field">
        <label for="offerShipping">Frete (R$)</label>
        <input id="offerShipping" type="number" min="0" step="0.01" value="0" required>
      </div>

      <div class="grow">
        <label for="offerShippingInfo">Informação do frete</label>
        <select id="offerShippingInfo">
          <option value="Frete a consultar">Frete a consultar</option>
          <option value="Frete grátis confirmado">Frete grátis confirmado</option>
          <option value="Frete informado">Frete informado</option>
        </select>
      </div>

      <div class="grow">
        <label for="offerLink">Link da oferta (opcional)</label>
        <input id="offerLink" type="url" placeholder="https://...">
      </div>

      <button class="btn primary" type="submit">
        Cadastrar oferta
      </button>
    </form>

    <h3>Ofertas cadastradas</h3>

    <div id="offerCards" class="ml-result-list"></div>

    <p class="note">
      Os dados são cadastrados manualmente e ficam salvos neste navegador.
      O desconto é calculado quando você informa o preço anterior.
    </p>
  `;

  const comparePanel = $("comparePanel");
  comparePanel.parentNode.insertBefore(offersPanel, comparePanel);

  // FORMATA MOEDA
  function money(value) {
    return Number(value).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL"
    });
  }

  // MONTA OS CARDS
  function renderOffers() {
    const root = $("offerCards");
    root.replaceChildren();

    const items = readOffers();

    if (!items.length) {
      const empty = document.createElement("p");
      empty.className = "muted";
      empty.textContent = "Nenhuma oferta cadastrada ainda.";
      root.append(empty);
      return;
    }

    items.sort((a, b) =>
      (Number(a.price) + Number(a.shipping)) -
      (Number(b.price) + Number(b.shipping))
    );

    items.forEach((item, index) => {
      const card = document.createElement("article");
      card.className = "ml-result";

      if (item.image) {
        const img = document.createElement("img");
        img.src = item.image;
        img.alt = item.name;
        img.loading = "lazy";
        img.onerror = () => img.remove();
        card.append(img);
      }

      const info = document.createElement("div");
      info.className = "ml-info";

      const title = document.createElement("strong");
      title.textContent = item.name;

      const store = document.createElement("small");
      store.textContent = item.store;

      const price = document.createElement("strong");
      price.textContent = money(item.price);

      const total = document.createElement("small");
      total.textContent =
        `Total com frete: ${money(Number(item.price) + Number(item.shipping))}`;

      const shipping = document.createElement("small");
      shipping.textContent =
        `${item.shippingInfo}: ${money(item.shipping)}`;

      info.append(title, store, price);

      if (Number(item.oldPrice) > Number(item.price)) {
        const discount = document.createElement("span");
        discount.className = "offer-discount";

        const percent = Math.round(
          (1 - Number(item.price) / Number(item.oldPrice)) * 100
        );

        discount.textContent = `${percent}% de desconto`;
        info.append(discount);
      }

      info.append(total, shipping);

      if (item.link) {
        const link = document.createElement("a");
        link.href = item.link;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "Ver oferta na loja ↗";
        info.append(link);
      }

      const useButton = document.createElement("button");
      useButton.className = "btn primary";
      useButton.type = "button";
      useButton.textContent = "Comparar este preço";

      useButton.addEventListener("click", () => {
        $("compareProduct").value = item.name;
        $("compareStore").value = item.store;
        $("comparePrice").value = item.price;
        $("compareShipping").value = item.shipping;

        $("comparePanel").scrollIntoView({
          behavior: "smooth",
          block: "start"
        });

        $("compareProduct").focus();
      });

      const removeButton = document.createElement("button");
      removeButton.className = "btn secondary";
      removeButton.type = "button";
      removeButton.textContent = "Excluir oferta";

      removeButton.addEventListener("click", () => {
        const current = readOffers();
        current.splice(index, 1);
        saveOffers(current);
      });

      card.append(info, useButton, removeButton);
      root.append(card);
    });
  }

  $("offerForm").addEventListener("submit", event => {
    event.preventDefault();

    const name = $("offerName").value.trim();
    const store = $("offerStore").value;
    const image = $("offerImage").value.trim();
    const price = Number($("offerPrice").value);
    const oldPrice = Number($("offerOldPrice").value) || 0;
    const shipping = Number($("offerShipping").value);
    const shippingInfo = $("offerShippingInfo").value;
    const link = $("offerLink").value.trim();

    if (!name || !store || !Number.isFinite(price) || price <= 0) {
      alert("Confira o nome, a loja e o preço da oferta.");
      return;
    }

    if (!Number.isFinite(shipping) || shipping < 0) {
      alert("Informe um valor de frete válido.");
      return;
    }

    if (oldPrice > 0 && oldPrice <= price) {
      alert("O preço anterior deve ser maior que o preço atual para calcular desconto.");
      return;
    }

    const items = readOffers();

    items.push({
      name,
      store,
      image,
      price,
      oldPrice,
      shipping,
      shippingInfo,
      link,
      createdAt: new Date().toISOString()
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
```

const products = [
  { id: "schere", name: "Atelier-Schere", category: "Werkzeuge", price: 18.9, emoji: "✂️", background: "#e8d7c6", tag: "Bestseller" },
  { id: "garn", name: "Leinengarn — Salbei", category: "Garne", price: 6.5, emoji: "🧵", background: "#dce0cf", tag: "Natürlich" },
  { id: "stoff", name: "Stoffpaket — Blütenzeit", category: "Stoffe", price: 14.9, emoji: "🌷", background: "#efdcd5", tag: "Neu im Shop" },
  { id: "nadeln", name: "Nadelkissen — Wiese", category: "Werkzeuge", price: 12.0, emoji: "🌼", background: "#e9e3ca", tag: "" },
  { id: "garnset", name: "Garnliebe — 5er Set", category: "Garne", price: 16.5, emoji: "🪡", background: "#d9d4ca", tag: "Liebling" },
  { id: "maßband", name: "Maßband — Rosé", category: "Werkzeuge", price: 4.9, emoji: "〰️", background: "#ead6d0", tag: "" },
];

const money = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" });
const productGrid = document.querySelector("#product-grid");
const searchInput = document.querySelector("#product-search");
const emptyState = document.querySelector("#empty-state");
const cartDrawer = document.querySelector("#cart-drawer");
const cartBackdrop = document.querySelector("#cart-backdrop");
const cartItems = document.querySelector("#cart-items");
const checkoutButton = document.querySelector("#checkout-button");
const checkoutDialog = document.querySelector("#checkout-dialog");
let activeCategory = "Alle";
let cart = loadCart();
let toastTimer;

function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem("faden-form-cart") || "{}");
    return Object.fromEntries(
      Object.entries(saved).filter(([id, quantity]) =>
        products.some((product) => product.id === id) &&
        Number.isInteger(quantity) && quantity > 0 && quantity < 100
      )
    );
  } catch {
    return {};
  }
}

function saveCart() {
  localStorage.setItem("faden-form-cart", JSON.stringify(cart));
}

function renderProducts() {
  const search = searchInput.value.trim().toLocaleLowerCase("de");
  const filtered = products.filter((product) =>
    (activeCategory === "Alle" || product.category === activeCategory) &&
    `${product.name} ${product.category}`.toLocaleLowerCase("de").includes(search)
  );
  productGrid.innerHTML = filtered.map((product) => `
    <article class="product-card">
      <div class="product-visual" style="--product-bg: ${product.background}">
        ${product.tag ? `<span class="product-tag">${product.tag}</span>` : ""}
        <span class="product-art" aria-hidden="true">${product.emoji}</span>
        <button class="add-button" type="button" data-add="${product.id}" aria-label="${product.name} in den Warenkorb legen">+</button>
      </div>
      <div class="product-info">
        <div><h3>${product.name}</h3><p class="product-category">${product.category}</p></div>
        <span class="product-price">${money.format(product.price)}</span>
      </div>
    </article>
  `).join("");
  emptyState.hidden = filtered.length !== 0;
  productGrid.hidden = filtered.length === 0;
}

function renderCart() {
  const entries = Object.entries(cart);
  const count = entries.reduce((sum, [, quantity]) => sum + quantity, 0);
  const subtotal = entries.reduce((sum, [id, quantity]) =>
    sum + products.find((product) => product.id === id).price * quantity, 0
  );
  document.querySelector("#cart-count").textContent = count;
  document.querySelector("#cart-subtotal").textContent = money.format(subtotal);
  checkoutButton.disabled = count === 0;
  document.querySelector("#shipping-note").textContent = subtotal >= 60
    ? "Prima! Du hast den kostenlosen Versand erreicht."
    : `Noch ${money.format(60 - subtotal)} bis zum kostenlosen Versand.`;

  cartItems.innerHTML = entries.length ? entries.map(([id, quantity]) => {
    const product = products.find((item) => item.id === id);
    return `
      <article class="cart-item">
        <div class="cart-item-art" style="--product-bg: ${product.background}" aria-hidden="true">${product.emoji}</div>
        <div>
          <h3>${product.name}</h3><span class="cart-item-price">${money.format(product.price)} pro Stück</span>
          <div class="quantity-control" aria-label="Menge ${product.name}">
            <button type="button" data-quantity="${id}" data-change="-1" aria-label="Ein Stück ${product.name} entfernen">−</button>
            <span>${quantity}</span>
            <button type="button" data-quantity="${id}" data-change="1" aria-label="Ein Stück ${product.name} hinzufügen">+</button>
          </div>
        </div>
        <span class="cart-item-total">${money.format(product.price * quantity)}</span>
      </article>`;
  }).join("") : '<p class="cart-empty">Dein Körbchen wartet<br>auf kreative Ideen.</p>';
}

function setCartOpen(open) {
  cartDrawer.classList.toggle("is-open", open);
  cartBackdrop.hidden = !open;
  cartDrawer.setAttribute("aria-hidden", String(!open));
  document.body.classList.toggle("cart-open", open);
  if (open) document.querySelector("#close-cart").focus();
  else document.querySelector("#open-cart").focus();
}

function showToast(message) {
  const toast = document.querySelector("#toast");
  toast.textContent = message;
  toast.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 2200);
}

document.querySelectorAll(".filter-chip").forEach((button) => {
  button.addEventListener("click", () => {
    activeCategory = button.dataset.category;
    document.querySelector(".filter-chip.is-active")?.classList.remove("is-active");
    button.classList.add("is-active");
    renderProducts();
  });
});

searchInput.addEventListener("input", renderProducts);

productGrid.addEventListener("click", (event) => {
  const button = event.target.closest("[data-add]");
  if (!button) return;
  const id = button.dataset.add;
  cart[id] = Math.min((cart[id] || 0) + 1, 99);
  saveCart();
  renderCart();
  showToast(`${products.find((product) => product.id === id).name} liegt im Körbchen.`);
});

cartItems.addEventListener("click", (event) => {
  const button = event.target.closest("[data-quantity]");
  if (!button) return;
  const id = button.dataset.quantity;
  const quantity = cart[id] + Number(button.dataset.change);
  if (quantity <= 0) delete cart[id];
  else cart[id] = Math.min(quantity, 99);
  saveCart();
  renderCart();
});

document.querySelector("#open-cart").addEventListener("click", () => setCartOpen(true));
document.querySelector("#close-cart").addEventListener("click", () => setCartOpen(false));
cartBackdrop.addEventListener("click", () => setCartOpen(false));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && cartDrawer.classList.contains("is-open")) setCartOpen(false);
});

checkoutButton.addEventListener("click", () => {
  if (Object.keys(cart).length) checkoutDialog.showModal();
});
document.querySelector("#finish-checkout").addEventListener("click", () => checkoutDialog.close());

document.querySelector("#newsletter-form").addEventListener("submit", (event) => {
  event.preventDefault();
  document.querySelector("#newsletter-message").textContent = "Danke — du bist auf der Liste! (Demo)";
  event.currentTarget.reset();
});

renderProducts();
renderCart();

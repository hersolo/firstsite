// ---------- Catalog ----------
// Product photos are from Unsplash (free to use under the Unsplash License).
const img = (id, w = 800) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;

const PRODUCTS = [
  { id: 1,  title: "Heavyweight Tee",     color: "Optic White",  category: "tops",      price: 48,  tag: "New",        photo: "1521572163474-6864f9cf17ab" },
  { id: 2,  title: "Graphic Tee",         color: "Black",        category: "tops",      price: 52,                     photo: "1618354691373-d851c5c3a990" },
  { id: 3,  title: "Fleece Hoodie",       color: "Heather Grey", category: "tops",      price: 98,  tag: "Bestseller", photo: "1556821840-3a63f95609a7" },
  { id: 4,  title: "Loopback Crewneck",   color: "Ivory",        category: "tops",      price: 64,  was: 88,           photo: "1620799140408-edc6dcb6d633" },
  { id: 5,  title: "Leather Biker Jacket", color: "Black",       category: "outerwear", price: 420, tag: "Limited",    photo: "1551028719-00167b16eac5" },
  { id: 6,  title: "Satin Bomber",        color: "Terracotta",   category: "outerwear", price: 185, tag: "New",        photo: "1591047139829-d91aecb6caea" },
  { id: 7,  title: "Field Jacket",        color: "Olive",        category: "outerwear", price: 210,                    photo: "1548883354-94bcfe321cbb" },
  { id: 8,  title: "Belted Wool Coat",    color: "Camel",        category: "outerwear", price: 295, was: 360,          photo: "1539533018447-63fcce2678e3" },
  { id: 9,  title: "Slim Chino",          color: "Khaki",        category: "bottoms",   price: 89,                     photo: "1473966968600-fa801b869a1a" },
  { id: 10, title: "Straight Raw Denim",  color: "Indigo",       category: "bottoms",   price: 128, tag: "New",        photo: "1624378439575-d8705ad7ae80" },
  { id: 11, title: "Selvedge Jeans",      color: "Washed Blue",  category: "bottoms",   price: 145,                    photo: "1542272604-787c3835535d" },
  { id: 12, title: "Utility Jogger",      color: "Dusty Rose",   category: "bottoms",   price: 76,  was: 95,           photo: "1594633312681-425c7b97ccd1" },
];
const byId = new Map(PRODUCTS.map((p) => [p.id, p]));

const FREE_SHIPPING = 150;
const money = (n) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

// ---------- Product grid ----------
const grid = document.getElementById("product-grid");
const resultCount = document.getElementById("result-count");

grid.innerHTML = PRODUCTS.map((p) => {
  const tag = p.was
    ? `<span class="product-tag sale">Sale</span>`
    : p.tag ? `<span class="product-tag">${p.tag}</span>` : "";
  const price = p.was
    ? `<s>${money(p.was)}</s><span class="now-sale">${money(p.price)}</span>`
    : money(p.price);
  return `
  <article class="product-card" data-category="${p.category}">
    <div class="product-media">
      ${tag}
      <img src="${img(p.photo)}"
           srcset="${img(p.photo, 400)} 400w, ${img(p.photo, 800)} 800w"
           sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
           alt="${p.title} in ${p.color}" loading="lazy" />
      <button class="add-to-cart" data-id="${p.id}">Add to Cart</button>
    </div>
    <div class="product-info">
      <div>
        <h3 class="product-title">${p.title}</h3>
        <p class="product-color">${p.color}</p>
      </div>
      <p class="product-price">${price}</p>
    </div>
  </article>`;
}).join("");

// ---------- Filters ----------
const filterBtns = document.querySelectorAll(".filter-btn");

function applyFilter(filter) {
  let shown = 0;
  grid.querySelectorAll(".product-card").forEach((card) => {
    const match = filter === "all" || card.dataset.category === filter;
    card.hidden = !match;
    if (match) {
      shown++;
      // Restart the fade-in so filtered results animate in
      card.style.animation = "none";
      void card.offsetWidth;
      card.style.animation = "";
    }
  });
  filterBtns.forEach((b) => {
    const active = b.dataset.filter === filter;
    b.classList.toggle("is-active", active);
    b.setAttribute("aria-pressed", active);
  });
  resultCount.textContent = `${shown} product${shown === 1 ? "" : "s"}`;
}

filterBtns.forEach((btn) => btn.addEventListener("click", () => applyFilter(btn.dataset.filter)));
// Links like "Shop Outerwear" / "Collections" jump to the grid with a filter preset
document.querySelectorAll("[data-jump]").forEach((a) =>
  a.addEventListener("click", () => applyFilter(a.dataset.jump))
);
applyFilter("all");

// ---------- Cart state ----------
// Stored as [{ id, qty }] in localStorage so it survives a refresh.
const CART_KEY = "norde_cart_v2";
let cart = loadCart();

function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY)) || [];
    return saved.filter((l) => byId.has(l.id) && l.qty > 0);
  } catch {
    return [];
  }
}
const saveCart = () => localStorage.setItem(CART_KEY, JSON.stringify(cart));
const itemCount = () => cart.reduce((n, l) => n + l.qty, 0);
const subtotal = () => cart.reduce((s, l) => s + byId.get(l.id).price * l.qty, 0);

function addToCart(id) {
  const line = cart.find((l) => l.id === id);
  if (line) line.qty++;
  else cart.push({ id, qty: 1 });
  commit();
  bumpBadge();
}
function setQty(id, qty) {
  if (qty <= 0) cart = cart.filter((l) => l.id !== id);
  else cart.find((l) => l.id === id).qty = qty;
  commit();
}
function commit() {
  saveCart();
  renderCart();
}

// ---------- Cart rendering ----------
const cartBtn = document.getElementById("cart-btn");
const cartCountEl = document.getElementById("cart-count");
const drawer = document.getElementById("cart-drawer");
const backdrop = document.getElementById("drawer-backdrop");
const itemsEl = document.getElementById("cart-items");
const emptyEl = document.getElementById("cart-empty");
const footEl = document.getElementById("drawer-foot");
const shipEl = document.getElementById("ship-progress");
const shipMsg = document.getElementById("ship-msg");
const shipFill = document.getElementById("ship-fill");
const subtotalEl = document.getElementById("cart-subtotal");
const drawerCount = document.getElementById("drawer-count");

function renderCart() {
  const count = itemCount();
  const total = subtotal();

  cartCountEl.textContent = count;
  cartBtn.setAttribute("aria-label", `Open cart, ${count} item${count === 1 ? "" : "s"}`);
  drawerCount.textContent = count ? `(${count})` : "";

  const empty = cart.length === 0;
  emptyEl.hidden = !empty;
  footEl.hidden = empty;
  shipEl.hidden = empty;
  itemsEl.hidden = empty;

  itemsEl.innerHTML = cart.map(({ id, qty }) => {
    const p = byId.get(id);
    return `
    <li class="cart-item" data-id="${id}">
      <img src="${img(p.photo, 200)}" alt="${p.title}" />
      <div class="cart-item-info">
        <h3>${p.title}</h3>
        <p>${p.color} · ${money(p.price)}</p>
        <div class="qty">
          <button data-action="dec" aria-label="Decrease quantity of ${p.title}">−</button>
          <span aria-live="polite">${qty}</span>
          <button data-action="inc" aria-label="Increase quantity of ${p.title}">+</button>
        </div>
        <button class="remove-btn" data-action="remove">Remove</button>
      </div>
      <p class="cart-item-price">${money(p.price * qty)}</p>
    </li>`;
  }).join("");

  subtotalEl.textContent = money(total);

  const remaining = FREE_SHIPPING - total;
  shipMsg.innerHTML = remaining > 0
    ? `You're <strong>${money(remaining)}</strong> away from free shipping.`
    : `<strong>You've unlocked free shipping.</strong>`;
  shipFill.style.width = `${Math.min(100, (total / FREE_SHIPPING) * 100)}%`;
}

function bumpBadge() {
  cartCountEl.classList.remove("bump");
  void cartCountEl.offsetWidth;
  cartCountEl.classList.add("bump");
}

// Add to cart from the grid
grid.addEventListener("click", (e) => {
  const btn = e.target.closest(".add-to-cart");
  if (!btn) return;
  const id = Number(btn.dataset.id);
  addToCart(id);

  btn.textContent = "Added ✓";
  btn.classList.add("added");
  clearTimeout(btn._t);
  btn._t = setTimeout(() => {
    btn.textContent = "Add to Cart";
    btn.classList.remove("added");
  }, 1200);

  showToast(`${byId.get(id).title} added to cart`, "View cart", openDrawer);
});

// Quantity / remove inside the drawer
itemsEl.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;
  const id = Number(btn.closest(".cart-item").dataset.id);
  const line = cart.find((l) => l.id === id);
  if (btn.dataset.action === "inc") setQty(id, line.qty + 1);
  if (btn.dataset.action === "dec") setQty(id, line.qty - 1);
  if (btn.dataset.action === "remove") setQty(id, 0);

  // Keep keyboard focus inside the drawer after re-render
  const sameBtn = itemsEl.querySelector(`.cart-item[data-id="${id}"] [data-action="${btn.dataset.action}"]`);
  (sameBtn || document.getElementById("cart-close")).focus();
});

// ---------- Drawer open / close ----------
let lastFocus = null;

function openDrawer() {
  lastFocus = document.activeElement;
  backdrop.hidden = false;
  requestAnimationFrame(() => backdrop.classList.add("show"));
  drawer.classList.add("open");
  drawer.setAttribute("aria-hidden", "false");
  cartBtn.setAttribute("aria-expanded", "true");
  document.body.classList.add("no-scroll");
  setTimeout(() => document.getElementById("cart-close").focus(), 50);
}

function closeDrawer() {
  drawer.classList.remove("open");
  drawer.setAttribute("aria-hidden", "true");
  cartBtn.setAttribute("aria-expanded", "false");
  backdrop.classList.remove("show");
  document.body.classList.remove("no-scroll");
  setTimeout(() => { backdrop.hidden = true; }, 300);
  if (lastFocus) lastFocus.focus();
}

cartBtn.addEventListener("click", openDrawer);
document.getElementById("cart-close").addEventListener("click", closeDrawer);
backdrop.addEventListener("click", closeDrawer);
document.getElementById("cart-continue").addEventListener("click", () => {
  closeDrawer();
  document.getElementById("products").scrollIntoView();
});
document.getElementById("checkout-btn").addEventListener("click", () => {
  showToast("Checkout is coming soon");
});

document.addEventListener("keydown", (e) => {
  if (!drawer.classList.contains("open")) return;
  if (e.key === "Escape") closeDrawer();
  // Simple focus trap
  if (e.key === "Tab") {
    const focusables = [...drawer.querySelectorAll("button, a[href], input")].filter((el) => el.offsetParent !== null);
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});

renderCart();

// ---------- Toast ----------
const toast = document.getElementById("toast");
let toastTimer;
function showToast(msg, actionLabel, onAction) {
  toast.textContent = msg;
  if (actionLabel) {
    const a = document.createElement("button");
    a.textContent = actionLabel;
    a.className = "toast-action";
    a.addEventListener("click", () => { toast.classList.remove("show"); onAction(); });
    toast.append(" ", a);
  }
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}

// ---------- Mobile menu ----------
const menuToggle = document.getElementById("menu-toggle");
const navLinks = document.getElementById("nav-links");

function setMenu(open) {
  navLinks.classList.toggle("open", open);
  menuToggle.setAttribute("aria-expanded", open);
  menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
}
menuToggle.addEventListener("click", () => setMenu(!navLinks.classList.contains("open")));
navLinks.addEventListener("click", (e) => { if (e.target.tagName === "A") setMenu(false); });

// ---------- Navbar border on scroll ----------
const navbar = document.getElementById("navbar");
const onScroll = () => navbar.classList.toggle("scrolled", window.scrollY > 8);
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

// ---------- Newsletter ----------
const form = document.getElementById("newsletter-form");
const emailInput = document.getElementById("newsletter-email");
const formMsg = document.getElementById("form-msg");

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInput.value.trim());
  formMsg.className = "form-msg " + (valid ? "success" : "error");
  formMsg.textContent = valid ? "Thanks — you're on the list." : "Please enter a valid email address.";
  if (valid) form.reset();
});

// ---------- Footer year ----------
document.getElementById("year").textContent = new Date().getFullYear();


// ==========================================
// ZAPLET - COMPLETE FRONTEND JAVASCRIPT
// ==========================================

"use strict";

// ------------------------------------------
// GLOBAL STATE
// ------------------------------------------

let cart = [];
let catalogue = [];
let selectedCategory = "all";
let pendingRationPlans = [];
let pendingGymPlans = [];
let automaticGymPlan = null;
let toastTimer = null;

const API_BASE_URL = "";

const CATEGORY_EMOJIS = {
    fruits: "🍎",
    vegetables: "🥦",
    dairy: "🥛",
    snacks: "🍪",
    beverages: "🥤",
    grains: "🌾",
    bakery: "🍞",
    personal: "🧴",
    household: "🧹",
    pulses: "🫘",
    oils: "🫒",
    spices: "🌶️",
    default: "🛒"
};

// ------------------------------------------
// GENERAL HELPERS
// ------------------------------------------

function money(amount) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(Number(amount) || 0);
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function showToast(message) {
    let toast = document.getElementById("toast");

    if (!toast) {
        toast = document.createElement("div");
        toast.id = "toast";
        toast.className = "toast";
        document.body.appendChild(toast);
    }

    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 2800);
}

function createGuestSessionId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
        return window.crypto.randomUUID();
    }

    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, character => {
        const random = Math.random() * 16 | 0;
        const value = character === "x" ? random : (random & 0x3 | 0x8);
        return value.toString(16);
    });
}

function isValidUUID(value) {
    return typeof value === "string" &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function getGuestSessionId() {
    let sessionId = localStorage.getItem("zaplet_guest_session");

    if (!isValidUUID(sessionId)) {
        sessionId = createGuestSessionId();
        localStorage.setItem("zaplet_guest_session", sessionId);
    }

    return sessionId;
}

function getLoggedInUser() {
    try {
        const raw = localStorage.getItem("zaplet_logged_in_user");
        return raw ? JSON.parse(raw) : null;
    } catch (error) {
        console.error("User session error:", error);
        return null;
    }
}

function getCurrentUserId() {
    const user = getLoggedInUser();
    if (!user) return null;

    const id = Number(user.userId ?? user.id);
    return Number.isInteger(id) && id > 0 ? id : null;
}

function getSessionDetails() {
    return {
        sessionId: getGuestSessionId(),
        userId: getCurrentUserId()
    };
}

async function apiRequest(endpoint, options = {}) {
    const config = {
        method: options.method || "GET",
        headers: { ...(options.headers || {}) }
    };

    if (options.body !== undefined) {
        config.headers["Content-Type"] = "application/json";
        config.body = JSON.stringify(options.body);
    }

    let response;

    try {
        response = await fetch(`${API_BASE_URL}${endpoint}`, config);
    } catch (error) {
        console.error("Network error:", error);
        throw new Error("Cannot connect to the server. Please check that the backend is running.");
    }

    const responseText = await response.text();
    let data = null;

    if (responseText) {
        try {
            data = JSON.parse(responseText);
        } catch {
            data = responseText;
        }
    }

    if (!response.ok) {
        const message =
            (typeof data === "string" && data.trim()) ||
            data?.message ||
            data?.error ||
            `Request failed (${response.status}).`;
        throw new Error(message);
    }

    return data;
}

function getCategoryEmoji(category) {
    const value = String(category || "").toLowerCase();

    for (const [key, emoji] of Object.entries(CATEGORY_EMOJIS)) {
        if (key !== "default" && value.includes(key)) return emoji;
    }

    return CATEGORY_EMOJIS.default;
}

// ------------------------------------------
// PRODUCT HELPERS AND CATALOGUE
// ------------------------------------------

function getProductId(product) {
    return Number(product?.productId ?? product?.product_id ?? product?.id ?? 0);
}

function getProductName(product) {
    return product?.productName ?? product?.product_name ?? product?.name ?? "Unnamed Product";
}

function getProductPrice(product) {
    return Number(product?.price ?? product?.productPrice ?? product?.product_price ?? 0);
}

function getProductCategory(product) {
    return product?.categoryName ?? product?.category_name ?? product?.category ?? "Other";
}

// Preserve existing backend image paths and URLs.

function getProductImage(product) {
    const candidates = [
        product?.imageUrl,
        product?.image_url,
        product?.imagePath,
        product?.image_path,
        product?.productImage,
        product?.product_image,
        product?.image,
        product?.photoUrl,
        product?.photo_url,
        product?.photo
    ];

    const existingImage = candidates.find(value =>
        typeof value === "string" && value.trim() !== ""
    );

    // Use an image URL supplied by the API if available.
    if (existingImage) {
        const image = existingImage.trim();

        if (/^(https?:\/\/|\/)/i.test(image)) {
            return image;
        }
    }

    // Match product names with actual files in static/images.
    const name = String(
        product?.productName ??
        product?.product_name ??
        product?.name ??
        ""
    )
        .toLowerCase()
        .trim()
        .replace(/[_-]+/g, " ")
        .replace(/\s+/g, " ");

  
const imageMap = {
    "almonds": "almonds.jpg",
    "apple": "apple.jpg",
    "apples": "apples.jpg",
    "fresh apples": "apples.jpg",

    "atta": "atta.jpg",
    "wheat atta": "atta.jpg",

    "banana": "bananas.jpg",
    "bananas": "bananas.jpg",
    "fresh bananas": "bananas.jpg",

    "bread": "bread.jpg",
    "brown bread": "bread.jpg",

    "broccoli": "broccoli.jpg",
    "fresh broccoli": "broccoli.jpg",
    "fresh brocooli": "broccoli.jpg",

    "butter": "butter.jpg",
    "fresh butter": "butter.jpg",

    "bath soap": "soap.jpg",
    "soap": "soap.jpg",

    "chana dal": "chana-dal.jpg",
    "cheese": "cheese.jpg",
    "cheese slices": "cheese.jpg",

    "coconut water": "coconut-water.jpg",
    "coffee": "coffee.jpg",
    "instant coffee": "coffee.jpg",
    "instanat coffeee": "coffee.jpg",

    "coriander": "coriander.jpg",
    "coriander powder": "coriander.jpg",
    "cumin": "cumin.jpg",
    "cumin seeds": "cumin.jpg",

    "curd": "curd.jpg",
    "dates": "dates.jpg",

    "detergent": "detergent.jpg",
    "laundry detergent": "detergent.jpg",
    "laundary detergent": "detergent.jpg",

    "dishwash": "dishwash.jpg",
    "dishwash liquid": "dishwash.jpg",

    "floor cleaner": "floor-cleaner.jpg",
    "toilet cleaner": "toilet-cleaner.jpg",
    "toulet clesner": "toilet-cleaner.jpg",

    "garam masala": "garam-masala.jpg",
    "garbage bags": "garbage-bags.jpg",
    "green tea": "green-tea.jpg",
    "groundnut oil": "groundnut-oil.jpg",
    "handwash": "handwash.jpg",

    "kabuli chana": "kabuli-chana.jpg",
    "makhana": "makhana.jpg",
    "masoor dal": "masoor-dal.jpg",
    "milk": "milk.jpg",
    "fresh milk": "milk.jpg",
    "moong dal": "moong-dal.jpg",
    "mustard oil": "mustard-oil.jpg",

    "oats": "oats.jpg",
    "rolled oats": "oats.jpg",
    "orange juice": "orange-juice.jpg",

    "paneer": "panner.jpg",
    "panner": "panner.jpg",
    "peanut butter": "peanut-butter.jpg",
    "poha": "poha.jpg",

    "popcorn": "popcorn.jpg",
    "classic popcorn": "popcorn.jpg",

    "red chilli": "red-chilli.jpg",
    "red chilli powder": "red-chilli.jpg",
    "red chillli powder": "red-chilli.jpg",

    "rice": "rice.jpg",
    "basmati rice": "rice.jpg",
    "premium basati rice": "rice.jpg",

    "roasted channa": "roasted-channa.jpg",
    "shampoo": "shampoo.jpg",
    "sooji": "sooji.jpg",
    "sunflower oil": "sunflower-oil.jpg",

    "tomato": "tomatoes.jpg",
    "tomatoes": "tomatoes.jpg",
    "fresh tomatoes": "tomatoes.jpg",
    "fresh tomaties": "tomatoes.jpg",

    "toor dal": "toor-dal.jpg",
    "toothbrush": "toothbrush.jpg",
    "toothpaste": "toothpaste.jpg",

    "turmeric": "turmeric.jpg",
    "turmeric powder": "turmeric.jpg",
    "premium basmati rice": "rice.jpg",
"premium basati rice": "rice.jpg",
"roasted channa": "roasted-channa.jpg",
"roasted chana": "roasted-channa.jpg"
};


    const filename = imageMap[name];

    return filename ? `/images/${filename}` : "";
}

function findProductById(productId) {
    return catalogue.find(
        product => getProductId(product) === Number(productId)
    ) || null;
}

function renderProductCard(product) {
    const id = getProductId(product);
    const name = escapeHTML(getProductName(product));
    const category = escapeHTML(getProductCategory(product));
    const price = getProductPrice(product);
    const image = getProductImage(product);
    const emoji = getCategoryEmoji(getProductCategory(product));

    const imageMarkup = image
        ? `<img class="product-photo"
                 src="${escapeHTML(image)}"
                 alt="${name}"
                 loading="lazy"
                 data-product-fallback="${emoji}">`
        : `<span class="product-emoji">${emoji}</span>`;

    return `
        <article class="product-card">
            <div class="product-image">${imageMarkup}</div>
            <div class="product-info">
                <span class="product-category">${category}</span>
                <h3>${name}</h3>
                <div class="product-price">${money(price)}</div>
                <button type="button"
                    class="add-to-cart-btn"
                    data-product-id="${id}">
                    Add to Cart
                </button>
            </div>
        </article>
    `;
}

function attachProductImageFallbacks() {
    document.querySelectorAll(".product-photo").forEach(image => {
        if (image.dataset.fallbackAttached === "true") return;

        image.dataset.fallbackAttached = "true";

        image.addEventListener("error", () => {
            const fallback = document.createElement("span");
            fallback.className = "product-emoji";
            fallback.textContent =
                image.dataset.productFallback || "🛒";

            image.replaceWith(fallback);
        }, { once: true });
    });
}

const productGrid = document.getElementById("product-grid");
const productCount = document.getElementById("product-count");
const searchInput = document.getElementById("search-input");
const noProducts = document.getElementById("no-products");

function renderProducts(products = catalogue) {
    if (!productGrid) return;

    if (!Array.isArray(products) || products.length === 0) {
        productGrid.innerHTML = "";

        if (noProducts) noProducts.hidden = false;
        if (productCount) productCount.textContent = "0 products";

        return;
    }

    productGrid.innerHTML = products.map(renderProductCard).join("");

    attachProductImageFallbacks();

    if (noProducts) noProducts.hidden = true;

    if (productCount) {
        productCount.textContent = `${products.length} products`;
    }
}

function filterProducts() {
    const term = searchInput?.value.trim().toLowerCase() || "";

    const filtered = catalogue.filter(product => {
        const name = String(getProductName(product)).toLowerCase();
        const category = String(getProductCategory(product)).toLowerCase();

        const matchesSearch =
            name.includes(term) || category.includes(term);

        const matchesCategory =
            selectedCategory === "all" ||
            category === selectedCategory.toLowerCase() ||
            category.includes(selectedCategory.toLowerCase());

        return matchesSearch && matchesCategory;
    });

    renderProducts(filtered);
}

async function loadProducts() {
    if (productGrid) {
        productGrid.innerHTML =
            `<p class="loading-message">Loading products...</p>`;
    }

    try {
        const response = await apiRequest("/api/products");

        catalogue = Array.isArray(response) ? response : [];

        filterProducts();

        return catalogue;
    } catch (error) {
        console.error("Product loading error:", error);

        if (productGrid) {
            productGrid.innerHTML = `
                <p class="result-error">
                    Could not load products. Please try again.
                </p>
            `;
        }

        showToast(error.message || "Could not load products.");

        return [];
    }
}

// ------------------------------------------
// CART
// ------------------------------------------

function getCartItemProductId(item) {
    return Number(item?.productId ?? item?.product_id ?? item?.id ?? 0);
}

function getCartItemQuantity(item) {
    return Number(item?.quantity ?? item?.qty ?? 0);
}

function getCartItemPrice(item) {
    return Number(item?.price ?? item?.productPrice ?? item?.product_price ?? 0);
}

function getCartItemName(item) {
    return item?.productName ?? item?.product_name ?? item?.name ?? "Product";
}

function calculateCartTotal() {
    return cart.reduce((total, item) =>
        total + getCartItemPrice(item) * getCartItemQuantity(item), 0
    );
}

function updateCartCount() {
    const element = document.getElementById("cart-count");
    if (!element) return;

    const count = cart.reduce((total, item) => total + getCartItemQuantity(item), 0);
    element.textContent = String(count);
}

function renderCart() {
    const container = document.getElementById("cart-items");
    const totalElement = document.getElementById("cart-total");
    const panelTotal = document.getElementById("panel-total");

    if (!container) {
        updateCartCount();
        return;
    }

    if (!Array.isArray(cart) || cart.length === 0) {
        container.innerHTML = `
            <div class="empty-cart">
                <p>Your cart is empty.</p>
                <span>Add some products to get started!</span>
            </div>
        `;
    } else {
        container.innerHTML = cart.map(item => {
            const id = getCartItemProductId(item);
            const quantity = getCartItemQuantity(item);
            const price = getCartItemPrice(item);

            return `
                <div class="cart-item" data-product-id="${id}">
                    <div class="cart-item-info">
                        <h4>${escapeHTML(getCartItemName(item))}</h4>
                        <p>${money(price)} each</p>
                    </div>
                    <div class="cart-item-controls">
                        <button type="button" class="quantity-btn" data-action="decrease"
                            data-product-id="${id}" aria-label="Decrease quantity">−</button>
                        <span class="cart-item-quantity">${quantity}</span>
                        <button type="button" class="quantity-btn" data-action="increase"
                            data-product-id="${id}" aria-label="Increase quantity">+</button>
                        <strong>${money(price * quantity)}</strong>
                        <button type="button" class="remove-cart-item"
                            data-product-id="${id}" aria-label="Remove product">Remove</button>
                    </div>
                </div>
            `;
        }).join("");
    }

    const total = money(calculateCartTotal());
    if (totalElement) totalElement.textContent = total;
    if (panelTotal) panelTotal.textContent = total;
    updateCartCount();
}

async function loadCart() {
    try {
        const session = getSessionDetails();
        const params = new URLSearchParams({ sessionId: session.sessionId });
        if (session.userId) params.append("userId", session.userId);

        const response = await apiRequest(`/api/cart?${params.toString()}`);
        cart = Array.isArray(response) ? response : [];
        renderCart();
        return cart;
    } catch (error) {
        console.error("Load cart error:", error);
        showToast(error.message || "Could not load cart.");
        return [];
    }
}

async function addToCart(productId, quantity = 1, silent = false) {
    const id = Number(productId);
    const qty = Number(quantity);

    if (!Number.isInteger(id) || id <= 0 || !Number.isInteger(qty) || qty < 1) {
        if (!silent) showToast("Invalid product or quantity.");
        return false;
    }

    try {
        await apiRequest("/api/cart/items", {
            method: "POST",
            body: { ...getSessionDetails(), productId: id, quantity: qty }
        });

        await loadCart();
        if (!silent) showToast("Product added to cart!");
        return true;
    } catch (error) {
        console.error("Add to cart error:", error);
        if (!silent) showToast(error.message || "Could not add product.");
        return false;
    }
}

async function updateCartQuantity(productId, quantity) {
    const id = Number(productId);
    const qty = Number(quantity);

    if (!Number.isInteger(id) || id <= 0 || !Number.isInteger(qty) || qty < 1) {
        showToast("Invalid product or quantity.");
        return false;
    }

    try {
        await apiRequest(`/api/cart/items/${encodeURIComponent(id)}`, {
            method: "PUT",
            body: { ...getSessionDetails(), productId: id, quantity: qty }
        });
        await loadCart();
        return true;
    } catch (error) {
        console.error("Cart quantity update error:", error);
        showToast(error.message || "Could not update quantity.");
        return false;
    }
}

async function removeCartItem(productId) {
    const id = Number(productId);
    if (!Number.isInteger(id) || id <= 0) {
        showToast("Invalid product.");
        return false;
    }

    try {
        const session = getSessionDetails();
        const params = new URLSearchParams({ sessionId: session.sessionId });
        if (session.userId) params.append("userId", session.userId);

        await apiRequest(`/api/cart/items/${encodeURIComponent(id)}?${params.toString()}`, {
            method: "DELETE"
        });

        await loadCart();
        showToast("Product removed from cart.");
        return true;
    } catch (error) {
        console.error("Remove cart item error:", error);
        showToast(error.message || "Could not remove product.");
        return false;
    }
}

function openCart() {
    document.getElementById("cart-panel")?.classList.add("active");
    document.getElementById("cart-overlay")?.classList.add("active");
    loadCart();
}

function closeCart() {
    document.getElementById("cart-panel")?.classList.remove("active");
    document.getElementById("cart-overlay")?.classList.remove("active");
}

// ------------------------------------------
// SMART RATION AND GYM PLANNER HELPERS
// ------------------------------------------

function readPlannerItems(container) {
    if (!container) return [];

    const rows = container.querySelectorAll(
        ".dynamic-item-row, .planner-item, .dynamic-item, .item-row"
    );

    const requirements = [];

    rows.forEach(row => {
        const productInput = row.querySelector(
            ".planner-product, select, input[name='productName'], input.product-name"
        );
        const quantityInput = row.querySelector(
            ".planner-quantity, input[type='number'], input[name='quantity']"
        );

        if (!productInput || !quantityInput) return;

        const productName = String(productInput.value || "").trim();
        const quantity = Number(quantityInput.value);

        if (productName && Number.isFinite(quantity) && quantity > 0) {
            requirements.push({ productName, quantity, unit: "pack" });
        }
    });

    return requirements;
}

function getPlanItemCost(item) {
    if (item.totalCost != null && Number.isFinite(Number(item.totalCost))) {
        return Number(item.totalCost);
    }
    if (item.subtotal != null && Number.isFinite(Number(item.subtotal))) {
        return Number(item.subtotal);
    }

    const price = Number(item.pricePerPack ?? item.price ?? 0);
    const quantity = Number(item.packsSelected ?? item.quantity ?? 1);
    return price * quantity;
}

function getPackDescription(item) {
    const packQuantity = Number(item.packQuantity);
    const packUnit = item.packUnit || "";
    const packs = Number(item.packsSelected ?? item.quantity ?? 1);

    if (packQuantity > 0 && packUnit) {
        return `${packs} pack(s) (${packQuantity} ${escapeHTML(packUnit)} each, ${packQuantity * packs} ${escapeHTML(packUnit)} total)`;
    }
    return `${packs} pack(s)`;
}

function renderPlanItems(items) {
    return items.map(item => `
        <div class="result-line">
            <div>
                <strong>${escapeHTML(item.productName || item.name || "Product")}</strong>
                <small>${getPackDescription(item)}</small>
            </div>
            <strong>${money(getPlanItemCost(item))}</strong>
        </div>
    `).join("");
}

function renderMissingRequirements(items, heading = "Some items could not be selected:") {
    if (!Array.isArray(items) || items.length === 0) return "";

    return `
        <div class="result-warning">
            <strong>${escapeHTML(heading)}</strong>
            <ul>${items.map(item => `
                <li>${escapeHTML(typeof item === "string" ? item : item.productName || item.name || "Item")}</li>
            `).join("")}</ul>
        </div>
    `;
}

async function approvePlanItems(items, buttonId, buttonLabel, successMessage) {
    if (!Array.isArray(items) || items.length === 0) {
        showToast("There are no items to add.");
        return;
    }

    const button = document.getElementById(buttonId);
    if (button) {
        button.disabled = true;
        button.textContent = "Adding items...";
    }

    let successCount = 0;

    try {
        for (const item of items) {
            const productId = Number(item.productId ?? item.product_id ?? 0);
            const quantity = Number(item.packsSelected ?? item.quantity ?? 1);

            if (!Number.isInteger(productId) || productId <= 0 ||
                !Number.isInteger(quantity) || quantity <= 0) continue;

            if (await addToCart(productId, quantity, true)) successCount++;
        }

        showToast(successCount > 0
            ? successMessage.replace("{count}", String(successCount))
            : "No items could be added.");
    } finally {
        if (button) {
            button.disabled = false;
            button.textContent = buttonLabel;
        }
    }
}

// ------------------------------------------
// SMART RATION
// ------------------------------------------

const rationForm = document.getElementById("ration-form");
const rationBudgetInput = document.getElementById("ration-budget");
const rationItemList = document.getElementById("ration-item-list");
const rationResults = document.getElementById("ration-results");

function renderRationPlan(plan) {
    if (!rationResults) return;

    if (!plan || !Array.isArray(plan.items)) {
        rationResults.innerHTML = `<p class="result-error">The planner returned an invalid result.</p>`;
        rationResults.hidden = false;
        return;
    }

    pendingRationPlans = plan.items;
    const budget = Number(plan.budget) || 0;
    const total = Number(plan.totalCost) || 0;
    const remaining = Number(plan.remainingBudget ?? (budget - total));

    rationResults.innerHTML = `
        <div class="result-summary">
            <div class="summary-tile"><span>Budget</span><strong>${money(budget)}</strong></div>
            <div class="summary-tile"><span>Total cost</span><strong>${money(total)}</strong></div>
            <div class="summary-tile"><span>Remaining</span><strong>${money(remaining)}</strong></div>
        </div>
        <h3>Your SmartRation Plan</h3>
        <div class="result-list">${renderPlanItems(plan.items) || "<p>No items selected.</p>"}</div>
        ${renderMissingRequirements(plan.missingRequirements)}
        <div class="result-actions">
            <button type="button" id="approve-ration-button" class="smart-button"
                ${plan.items.length === 0 ? "disabled" : ""}>Add selected items to cart</button>
        </div>
    `;
    rationResults.hidden = false;

    document.getElementById("approve-ration-button")?.addEventListener("click", approveRationPlan);
}

async function generateRationPlan(event) {
    event?.preventDefault();

    const budget = Number(rationBudgetInput?.value);
    const requirements = readPlannerItems(rationItemList);

    if (!Number.isFinite(budget) || budget <= 0) {
        showToast("Please enter a valid budget.");
        return;
    }
    if (requirements.length === 0) {
        showToast("Please add at least one item.");
        return;
    }

    if (rationResults) {
        rationResults.hidden = false;
        rationResults.innerHTML = `<p class="loading-message">Preparing your SmartRation plan...</p>`;
    }

    try {
        const plan = await apiRequest("/api/smart-ration/generate", {
            method: "POST",
            body: { budget, requirements }
        });
        renderRationPlan(plan);
        showToast("SmartRation plan generated!");
    } catch (error) {
        console.error("SmartRation error:", error);
        if (rationResults) {
            rationResults.hidden = false;
            rationResults.innerHTML = `<p class="result-error">${escapeHTML(error.message || "Could not generate plan.")}</p>`;
        }
        showToast(error.message || "SmartRation failed.");
    }
}

function approveRationPlan() {
    return approvePlanItems(
        pendingRationPlans,
        "approve-ration-button",
        "Add selected items to cart",
        "{count} item(s) added to cart!"
    );
}

rationForm?.addEventListener("submit", generateRationPlan);

// ------------------------------------------
// MANUAL GYM MODE
// ------------------------------------------

const gymForm = document.getElementById("gym-form");
const gymBudgetInput = document.getElementById("gym-budget");
const gymGoalInput = document.getElementById("gym-goal");
const gymFoodPreferenceInput = document.getElementById("gym-food-preference");
const gymFocusInput = document.getElementById("gym-focus");
const gymItemList = document.getElementById("gym-item-list");
const gymResults = document.getElementById("gym-results");

function renderGymPlan(plan) {
    if (!gymResults) return;

    if (!plan || !Array.isArray(plan.items)) {
        gymResults.innerHTML = `<p class="result-error">Invalid Gym Mode plan received.</p>`;
        gymResults.hidden = false;
        return;
    }

    pendingGymPlans = plan.items;
    const budget = Number(plan.budget) || 0;
    const total = Number(plan.totalCost) || 0;
    const remaining = Number(plan.remainingBudget ?? (budget - total));

    gymResults.innerHTML = `
        <div class="result-summary">
            <div class="summary-tile"><span>Budget</span><strong>${money(budget)}</strong></div>
            <div class="summary-tile"><span>Total cost</span><strong>${money(total)}</strong></div>
            <div class="summary-tile"><span>Remaining</span><strong>${money(remaining)}</strong></div>
        </div>
        <h3>Your Manual Gym Mode Plan</h3>
        <div class="result-list">${renderPlanItems(plan.items) || "<p>No products selected.</p>"}</div>
        ${renderMissingRequirements(plan.missingRequirements, "Unavailable items:")}
        ${plan.message ? `<p class="result-message">${escapeHTML(plan.message)}</p>` : ""}
        <div class="result-actions">
            <button type="button" id="approve-gym-button" class="smart-button"
                ${plan.items.length === 0 ? "disabled" : ""}>Add selected items to cart</button>
        </div>
    `;
    gymResults.hidden = false;

    document.getElementById("approve-gym-button")?.addEventListener("click", approveGymPlan);
}

async function generateGymPlan(event) {
    event?.preventDefault();

    const budget = Number(gymBudgetInput?.value);
    const goal = gymGoalInput?.value || "";
    const foodPreference = gymFoodPreferenceInput?.value || "";
    const focus = gymFocusInput?.value || "";
    const requirements = readPlannerItems(gymItemList);

    if (!Number.isFinite(budget) || budget <= 0) {
        showToast("Please enter a valid Gym Mode budget.");
        return;
    }
    if (!goal || !foodPreference) {
        showToast("Please select your goal and food preference.");
        return;
    }
    if (requirements.length === 0) {
        showToast("Please add at least one grocery item.");
        return;
    }

    if (gymResults) {
        gymResults.hidden = false;
        gymResults.innerHTML = `<p class="loading-message">Preparing your Gym Mode plan...</p>`;
    }

    try {
        const plan = await apiRequest("/api/gym-mode/generate", {
            method: "POST",
            body: { budget, requirements, goal, foodPreference, focus }
        });
        renderGymPlan(plan);
        showToast("Gym Mode plan generated!");
    } catch (error) {
        console.error("Manual Gym Mode error:", error);
        if (gymResults) {
            gymResults.hidden = false;
            gymResults.innerHTML = `<p class="result-error">${escapeHTML(error.message || "Could not generate Gym Mode plan.")}</p>`;
        }
        showToast(error.message || "Gym Mode failed.");
    }
}

function approveGymPlan() {
    return approvePlanItems(
        pendingGymPlans,
        "approve-gym-button",
        "Add selected items to cart",
        "{count} Gym Mode item(s) added to cart!"
    );
}

gymForm?.addEventListener("submit", generateGymPlan);

// ------------------------------------------
// AUTOMATIC GYM MODE
// ------------------------------------------

const autoGymButton = document.getElementById("generate-auto-gym-button");
const autoGymResults = document.getElementById("gym-auto-results");

function getAutomaticItemQuantity(item) {
    const quantity = Number(item.packsSelected ?? item.quantity ?? 1);
    return Number.isInteger(quantity) && quantity > 0 ? quantity : 1;
}

function getAutomaticItemPrice(item) {
    const rawUnitPrice = item.pricePerPack ?? item.price;

    if (rawUnitPrice != null && Number.isFinite(Number(rawUnitPrice))) {
        return Number(rawUnitPrice);
    }

    const quantity = getAutomaticItemQuantity(item);
    const total = Number(item.totalCost ?? item.subtotal ?? 0);

    return quantity > 0 ? total / quantity : 0;
}

function renderAutomaticGymPlan(plan) {
    if (!autoGymResults) return;

    if (!plan || !Array.isArray(plan.items)) {
        autoGymResults.innerHTML = `<p class="result-error">Invalid automatic plan received.</p>`;
        autoGymResults.hidden = false;
        return;
    }

    automaticGymPlan = plan;

    const itemsHTML = plan.items.map((item, index) => {
        const name = escapeHTML(item.productName || item.name || "Product");
        const quantity = getAutomaticItemQuantity(item);
        const price = getAutomaticItemPrice(item);
        const packDescription = item.packQuantity && item.packUnit
            ? `${escapeHTML(item.packQuantity)} ${escapeHTML(item.packUnit)} per pack`
            : "Per pack";

        return `
            <div class="automatic-gym-item" data-auto-gym-index="${index}">
                <div class="automatic-gym-product">
                    <strong>${name}</strong>
                    <small>${packDescription}</small>
                    <small>${money(price)} per pack</small>
                </div>
                <div class="automatic-gym-quantity">
                    <label for="auto-gym-quantity-${index}">Quantity</label>
                    <input type="number" id="auto-gym-quantity-${index}"
                        class="auto-gym-quantity-input" min="1" max="99" step="1"
                        value="${quantity}">
                </div>
                <div class="automatic-gym-subtotal">
                    <strong id="auto-gym-subtotal-${index}">${money(price * quantity)}</strong>
                </div>
            </div>
        `;
    }).join("");

    autoGymResults.innerHTML = `
        <h3>Your Automatic Grocery Suggestions</h3>
        <p class="result-message">Review the suggested products and change quantities before adding anything to your cart.</p>
        <div class="automatic-gym-items">${itemsHTML || "<p>No suitable products were found.</p>"}</div>
        <div class="result-summary">
            <div class="summary-tile"><span>Budget</span><strong id="auto-gym-budget">${money(plan.budget)}</strong></div>
            <div class="summary-tile"><span>Total cost</span><strong id="auto-gym-total">${money(0)}</strong></div>
            <div class="summary-tile"><span>Remaining</span><strong id="auto-gym-remaining">${money(0)}</strong></div>
        </div>
        ${plan.preferenceNote ? `<div class="result-warning">${escapeHTML(plan.preferenceNote)}</div>` : ""}
        ${plan.message ? `<p class="result-message">${escapeHTML(plan.message)}</p>` : ""}
        <div id="auto-gym-budget-warning" class="result-warning" hidden>
            Your selected quantities exceed the budget. Reduce some quantities before adding products.
        </div>
        <div class="result-actions">
            <button type="button" id="approve-auto-gym-button" class="smart-button"
                ${plan.items.length === 0 ? "disabled" : ""}>Add approved suggestions to cart</button>
        </div>
    `;
    autoGymResults.hidden = false;

    autoGymResults.querySelectorAll(".auto-gym-quantity-input").forEach(input => {
        input.addEventListener("input", updateAutomaticGymTotals);
    });

    document.getElementById("approve-auto-gym-button")
        ?.addEventListener("click", approveAutomaticGymPlan);

    updateAutomaticGymTotals();
}

function updateAutomaticGymTotals() {
    if (!automaticGymPlan || !autoGymResults) return null;

    const budget = Number(automaticGymPlan.budget) || 0;
    let total = 0;
    let allQuantitiesValid = true;

    automaticGymPlan.items.forEach((item, index) => {
        const input = document.getElementById(`auto-gym-quantity-${index}`);

        if (!input) {
            allQuantitiesValid = false;
            return;
        }

        const quantity = Number(input.value);
        const valid = Number.isInteger(quantity) && quantity >= 1 && quantity <= 99;

        if (!valid) {
            allQuantitiesValid = false;
            input.setAttribute("aria-invalid", "true");
            return;
        }

        input.removeAttribute("aria-invalid");

        const subtotal = getAutomaticItemPrice(item) * quantity;
        total += subtotal;

        const subtotalElement = document.getElementById(`auto-gym-subtotal-${index}`);
        if (subtotalElement) subtotalElement.textContent = money(subtotal);
    });

    const remaining = budget - total;
    const totalElement = document.getElementById("auto-gym-total");
    const remainingElement = document.getElementById("auto-gym-remaining");
    const warning = document.getElementById("auto-gym-budget-warning");
    const approveButton = document.getElementById("approve-auto-gym-button");
    const overBudget = total > budget;

    if (totalElement) totalElement.textContent = money(total);
    if (remainingElement) remainingElement.textContent = money(remaining);
    if (warning) warning.hidden = !overBudget;

    if (approveButton) {
        approveButton.disabled =
            automaticGymPlan.items.length === 0 ||
            !allQuantitiesValid ||
            overBudget;
    }

    return { total, remaining, allQuantitiesValid, overBudget };
}

async function generateAutomaticGymPlan() {
    const budget = Number(gymBudgetInput?.value);
    const goal = gymGoalInput?.value || "";
    const foodPreference = gymFoodPreferenceInput?.value || "";
    const focus = gymFocusInput?.value || "";

    if (!Number.isFinite(budget) || budget <= 0) {
        showToast("Please enter a valid Gym Mode budget.");
        return;
    }

    if (!goal || !foodPreference) {
        showToast("Please select your goal and food preference.");
        return;
    }

    if (autoGymResults) {
        autoGymResults.hidden = false;
        autoGymResults.innerHTML = `<p class="loading-message">Finding grocery suggestions from the catalogue...</p>`;
    }

    if (autoGymButton) {
        autoGymButton.disabled = true;
        autoGymButton.textContent = "Generating suggestions...";
    }

    automaticGymPlan = null;

    try {
        const plan = await apiRequest("/api/gym-mode/generate-auto", {
            method: "POST",
            body: { budget, goal, foodPreference, focus }
        });

        if (!plan || !Array.isArray(plan.items)) {
            throw new Error("Invalid automatic Gym Mode response.");
        }

        renderAutomaticGymPlan(plan);
        showToast("Automatic grocery suggestions generated!");
    } catch (error) {
        console.error("Automatic Gym Mode error:", error);

        if (autoGymResults) {
            autoGymResults.hidden = false;
            autoGymResults.innerHTML = `<p class="result-error">${escapeHTML(error.message || "Could not generate automatic suggestions.")}</p>`;
        }

        showToast(error.message || "Automatic Gym Mode failed.");
    } finally {
        if (autoGymButton) {
            autoGymButton.disabled = false;
            autoGymButton.textContent = "✦ Generate automatic suggestions →";
        }
    }
}

async function approveAutomaticGymPlan() {
    if (!automaticGymPlan || !Array.isArray(automaticGymPlan.items) ||
        automaticGymPlan.items.length === 0) {
        showToast("There are no suggestions to add.");
        return;
    }

    const totals = updateAutomaticGymTotals();

    if (!totals || !totals.allQuantitiesValid || totals.overBudget) {
        showToast("Please check quantities and your budget.");
        return;
    }

    const button = document.getElementById("approve-auto-gym-button");

    if (button) {
        button.disabled = true;
        button.textContent = "Adding approved items...";
    }

    let successCount = 0;

    try {
        for (let index = 0; index < automaticGymPlan.items.length; index++) {
            const item = automaticGymPlan.items[index];
            const productId = Number(item.productId ?? item.product_id ?? 0);
            const quantity = Number(document.getElementById(`auto-gym-quantity-${index}`)?.value);

            if (!Number.isInteger(productId) || productId <= 0 ||
                !Number.isInteger(quantity) || quantity < 1 || quantity > 99) continue;

            if (await addToCart(productId, quantity, true)) successCount++;
        }

        showToast(successCount > 0
            ? `${successCount} automatic suggestion(s) added to cart!`
            : "No suggestions could be added.");
    } finally {
        if (button) button.textContent = "Add approved suggestions to cart";
        updateAutomaticGymTotals();
    }
}

autoGymButton?.addEventListener("click", generateAutomaticGymPlan);

// ------------------------------------------
// DYNAMIC PLANNER ROWS
// ------------------------------------------

document.addEventListener("click", event => {
    const addButton = event.target.closest(".add-row-button");

    if (addButton) {
        const listId = addButton.dataset.list;
        const list = listId ? document.getElementById(listId) : null;

        if (!list) return;

        const firstRow = list.querySelector(".dynamic-item-row");
        if (!firstRow) return;

        const newRow = firstRow.cloneNode(true);

        newRow.querySelectorAll("input").forEach(input => {
            if (input.type === "number") input.value = "1";
            else input.value = "";
        });

        newRow.querySelectorAll("select").forEach(select => {
            select.selectedIndex = 0;
        });

        list.appendChild(newRow);
        return;
    }

    const removeButton = event.target.closest(".remove-row-button");

    if (removeButton) {
        const row = removeButton.closest(".dynamic-item-row");
        const list = row?.parentElement;

        if (!row || !list) return;

        const rows = list.querySelectorAll(".dynamic-item-row");

        if (rows.length > 1) {
            row.remove();
        } else {
            row.querySelectorAll("input").forEach(input => {
                input.value = input.type === "number" ? "1" : "";
            });

            row.querySelectorAll("select").forEach(select => {
                select.selectedIndex = 0;
            });
        }
    }
});

// ------------------------------------------
// AUTHENTICATION
// ------------------------------------------

const loginForm = document.getElementById("login-form");
const signupForm = document.getElementById("signup-form");

function saveLoggedInUser(user) {
    if (!user) throw new Error("Invalid user information.");

    const userId = Number(user.userId ?? user.id);

    if (!Number.isInteger(userId) || userId <= 0) {
        throw new Error("The server response does not contain a valid user ID.");
    }

    const saved = { ...user, userId };

    localStorage.setItem("zaplet_logged_in_user", JSON.stringify(saved));
    updateAuthenticationUI();

    return saved;
}

function clearLoggedInUser() {
    localStorage.removeItem("zaplet_logged_in_user");
    updateAuthenticationUI();
}

function updateAuthenticationUI() {
    const user = getLoggedInUser();

    const guestElements = document.querySelectorAll(".auth-guest");
    const userElements = document.querySelectorAll(".auth-user");

    guestElements.forEach(element => { element.hidden = Boolean(user); });
    userElements.forEach(element => { element.hidden = !user; });

    const loginButton = document.getElementById("login-button");
    const signupButton = document.getElementById("signup-button");
    const logoutButton = document.getElementById("logout-button");
    const userName = document.getElementById("user-name");

    if (loginButton) loginButton.hidden = Boolean(user);
    if (signupButton) signupButton.hidden = Boolean(user);
    if (logoutButton) logoutButton.hidden = !user;

    if (userName) {
        userName.textContent = user
            ? `Welcome, ${user.name || user.username || "User"}`
            : "";
    }

    const sidebarName = document.querySelector(
        ".sidebar-bottom .user-name, .sidebar-bottom .username"
    );

    if (sidebarName) {
        sidebarName.textContent = user?.name || user?.username || "Guest User";
    }
}

function openAuthModal(tab = "login") {
    const overlay = document.getElementById("auth-overlay");
    if (!overlay) return;

    overlay.classList.add("show");
    overlay.classList.add("active");

    switchAuthTab(tab);
}

function closeAuthModal() {
    const overlay = document.getElementById("auth-overlay");
    overlay?.classList.remove("show", "active");
}

function switchAuthTab(tab) {
    const loginTab = document.getElementById("login-tab");
    const signupTab = document.getElementById("signup-tab");
    const loginPanel = document.getElementById("login-form");
    const signupPanel = document.getElementById("signup-form");
    const title = document.getElementById("auth-title");
    const subtitle = document.getElementById("auth-subtitle");
    const message = document.getElementById("auth-message");

    const isLogin = tab !== "signup";

    loginTab?.classList.toggle("active", isLogin);
    signupTab?.classList.toggle("active", !isLogin);

    if (loginPanel) loginPanel.hidden = !isLogin;
    if (signupPanel) signupPanel.hidden = isLogin;

    if (title) {
        title.textContent = isLogin ? "Welcome Back" : "Create Account";
    }

    if (subtitle) {
        subtitle.textContent = isLogin
            ? "Login to continue to ZAPLET"
            : "Sign up to get started with ZAPLET";
    }

    if (message) message.textContent = "";
}

function getFormValue(form, id, name) {
    const element = form?.querySelector(`#${id}`) ||
        form?.querySelector(`[name="${name}"]`);

    return element?.value?.trim?.() ?? element?.value ?? "";
}

async function signup(event) {
    event?.preventDefault();

    if (!signupForm) return;

    const name = getFormValue(signupForm, "signup-name", "name");
    const email = getFormValue(signupForm, "signup-email", "email");
    const password = getFormValue(signupForm, "signup-password", "password");

    if (!name || !email || !password) {
        showToast("Please complete all required fields.");
        return;
    }

    try {
        const response = await apiRequest("/api/auth/signup", {
            method: "POST",
            body: { name, email, password }
        });

        if (response?.userId || response?.id) {
            saveLoggedInUser(response);
            closeAuthModal();
        } else {
            switchAuthTab("login");

            const loginEmail = document.getElementById("login-email");
            if (loginEmail) loginEmail.value = email;
        }

        signupForm.reset();
        showToast(response?.message || "Account created successfully!");
    } catch (error) {
        console.error("Signup error:", error);

        const message = document.getElementById("auth-message");
        if (message) message.textContent = error.message || "Signup failed.";

        showToast(error.message || "Signup failed.");
    }
}

async function login(event) {
    event?.preventDefault();

    if (!loginForm) return;

    const email = getFormValue(loginForm, "login-email", "email");
    const password = getFormValue(loginForm, "login-password", "password");

    if (!email || !password) {
        showToast("Please enter your email and password.");
        return;
    }

    try {
        const response = await apiRequest("/api/auth/login", {
            method: "POST",
            body: { email, password }
        });

        saveLoggedInUser(response);

        loginForm.reset();
        closeAuthModal();

        showToast("Login successful!");

        await loadCart();
        await loadOrders();
    } catch (error) {
        console.error("Login error:", error);

        const message = document.getElementById("auth-message");
        if (message) message.textContent = error.message || "Login failed.";

        showToast(error.message || "Login failed.");
    }
}

async function logout() {
    try {
        await apiRequest("/api/auth/logout", {
            method: "POST",
            body: getSessionDetails()
        });
    } catch (error) {
        console.error("Logout request error:", error);
    }

    clearLoggedInUser();
    await loadCart();

    showToast("You have been logged out.");
}

loginForm?.addEventListener("submit", login);
signupForm?.addEventListener("submit", signup);

document.getElementById("login-tab")?.addEventListener(
    "click",
    () => switchAuthTab("login")
);

document.getElementById("signup-tab")?.addEventListener(
    "click",
    () => switchAuthTab("signup")
);

document.getElementById("auth-close")?.addEventListener(
    "click",
    closeAuthModal
);

document.getElementById("profile-button")?.addEventListener(
    "click",
    () => {
        openAuthModal("login");
    }
);
document.getElementById("signup-button")?.addEventListener(
    "click",
    () => openAuthModal("signup")
);

document.getElementById("logout-button")?.addEventListener(
    "click",
    logout
);

document.getElementById("auth-overlay")?.addEventListener("click", event => {
    if (event.target.id === "auth-overlay") closeAuthModal();
});

// ------------------------------------------
// CHECKOUT AND ORDERS
// ------------------------------------------

let ordersContainer = document.getElementById("orders-container");

function ensureOrdersContainer() {
    if (ordersContainer && document.body.contains(ordersContainer)) {
        return ordersContainer;
    }

    const ordersSection = document.getElementById("orders");
    if (!ordersSection) return null;

    ordersContainer = document.createElement("div");
    ordersContainer.id = "orders-container";

    const placeholder = ordersSection.querySelector(".orders-placeholder");

    if (placeholder) placeholder.replaceWith(ordersContainer);
    else ordersSection.appendChild(ordersContainer);

    return ordersContainer;
}

function ensureCheckoutModal() {
    let modal = document.getElementById("zaplet-checkout-modal");
    if (modal) return modal;

    modal = document.createElement("div");
    modal.id = "zaplet-checkout-modal";
    modal.className = "checkout-modal-overlay";

    modal.innerHTML = `
        <div class="checkout-modal" role="dialog" aria-modal="true"
            aria-labelledby="zaplet-checkout-title">

            <button type="button" class="checkout-modal-close"
                aria-label="Close checkout">×</button>

            <h2 id="zaplet-checkout-title">Confirm your order</h2>

            <p>Please review your cart total before placing the order.</p>

            <div class="checkout-total-row">
                <span>Order total</span>
                <strong id="zaplet-checkout-total">${money(0)}</strong>
            </div>

            <div class="result-actions">
                <button type="button" id="zaplet-place-order-button"
                    class="smart-button">Place Order</button>
            </div>
        </div>
    `;

    document.body.appendChild(modal);

    modal.addEventListener("click", event => {
        if (
            event.target === modal ||
            event.target.closest(".checkout-modal-close")
        ) {
            closeCheckout();
        }
    });

    modal.querySelector("#zaplet-place-order-button")
        .addEventListener("click", placeOrder);

    return modal;
}

function openCheckout() {
    if (!cart.length) {
        showToast("Your cart is empty.");
        return;
    }

    const modal = ensureCheckoutModal();
    const total = document.getElementById("zaplet-checkout-total");

    if (total) total.textContent = money(calculateCartTotal());

    modal.classList.add("active");
    modal.setAttribute("aria-hidden", "false");
}

function closeCheckout() {
    const modal = document.getElementById("zaplet-checkout-modal");

    modal?.classList.remove("active");
    modal?.setAttribute("aria-hidden", "true");
}

async function placeOrder() {
    if (!cart.length) {
        showToast("Your cart is empty.");
        return;
    }

    const button = document.getElementById("zaplet-place-order-button");

    if (button) {
        button.disabled = true;
        button.textContent = "Placing order...";
    }

    try {
        // OrderController expects only sessionId and userId here.
        const response = await apiRequest("/api/orders/checkout", {
            method: "POST",
            body: getSessionDetails()
        });

        closeCheckout();

        await loadCart();

        showToast(response?.message || "Order placed successfully!");

        await loadOrders();
    } catch (error) {
        console.error("Place order error:", error);
        showToast(error.message || "Could not place your order.");
    } finally {
        if (button) {
            button.disabled = false;
            button.textContent = "Place Order";
        }
    }
}

async function loadOrders() {
    const container = ensureOrdersContainer();
    if (!container) return [];

    container.innerHTML = `<p class="loading-message">Loading your orders...</p>`;

    try {
        const session = getSessionDetails();
        const params = new URLSearchParams({
            sessionId: session.sessionId
        });

        if (session.userId) params.append("userId", session.userId);

        const response = await apiRequest(
            `/api/orders/history?${params.toString()}`
        );

        const orders = Array.isArray(response) ? response : [];

        renderOrders(orders);

        return orders;
    } catch (error) {
        console.error("Load orders error:", error);

        container.innerHTML = `
            <p class="result-error">
                ${escapeHTML(error.message || "Could not load orders.")}
            </p>
        `;

        return [];
    }
}

function renderOrders(orders) {
    const container = ensureOrdersContainer();
    if (!container) return;

    if (!Array.isArray(orders) || orders.length === 0) {
        container.innerHTML = `
            <div class="empty-orders">
                <h3>No orders yet</h3>
                <p>Your placed orders will appear here.</p>
            </div>
            <div id="order-details" class="order-details-list" hidden></div>
        `;

        return;
    }

    container.innerHTML = orders.map(order => {
        const id = Number(
            order.orderId ?? order.order_id ?? order.id ?? 0
        );

        const total = Number(
            order.totalAmount ??
            order.total_amount ??
            order.total ??
            0
        );

        const status = escapeHTML(order.status || "Placed");

        const date = escapeHTML(
            order.orderDate ??
            order.order_date ??
            order.createdAt ??
            "Date unavailable"
        );

        return `
            <article class="order-card">
                <div class="order-card-header">
                    <strong>Order #${id}</strong>
                    <span class="order-status">${status}</span>
                </div>

                <p>Date: ${date}</p>

                <p>Total: <strong>${money(total)}</strong></p>

                <button type="button" class="view-order-button"
                    data-order-id="${id}">
                    View Details
                </button>
            </article>
        `;
    }).join("") + `
        <div id="order-details" class="order-details-list" hidden></div>
    `;
}

async function viewOrderDetails(orderId) {
    const id = Number(orderId);

    if (!Number.isInteger(id) || id <= 0) {
        showToast("Invalid order ID.");
        return;
    }

    const container = ensureOrdersContainer();
    if (!container) return;

    let details = document.getElementById("order-details");

    if (!details) {
        details = document.createElement("div");
        details.id = "order-details";
        details.className = "order-details-list";
        container.appendChild(details);
    }

    details.hidden = false;
    details.innerHTML = `<p class="loading-message">Loading order details...</p>`;

    try {
        const session = getSessionDetails();

        const params = new URLSearchParams({
            sessionId: session.sessionId
        });

        if (session.userId) params.append("userId", session.userId);

        const items = await apiRequest(
            `/api/orders/${encodeURIComponent(id)}/items?${params.toString()}`
        );

        if (!Array.isArray(items) || items.length === 0) {
            details.innerHTML = `
                <h3>Order #${id} Details</h3>
                <p>No items found for this order.</p>
            `;

            return;
        }

        details.innerHTML = `
            <h3>Order #${id} Details</h3>

            ${items.map(item => {
                const name = escapeHTML(
                    item.productName ?? item.product_name ?? "Product"
                );

                const quantity = Number(item.quantity ?? 0);
                const price = Number(item.price ?? 0);
                const subtotal = Number(
                    item.subtotal ?? quantity * price
                );

                return `
                    <div class="result-line">
                        <div>
                            <strong>${name}</strong>
                            <small>
                                Quantity: ${quantity} · ${money(price)} each
                            </small>
                        </div>
                        <strong>${money(subtotal)}</strong>
                    </div>
                `;
            }).join("")}
        `;
    } catch (error) {
        console.error("Order details error:", error);

        details.innerHTML = `
            <p class="result-error">
                ${escapeHTML(error.message || "Could not load order details.")}
            </p>
        `;
    }
}

// ------------------------------------------
// NAVIGATION
// ------------------------------------------

function showPage(pageName) {
    const target = document.getElementById(pageName) ||
        document.getElementById(`${pageName}-page`);

    // This frontend uses anchored sections, not hidden page containers.
    if (target) {
        target.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }

    document.querySelectorAll(".nav-link, [data-page]").forEach(link => {
        const hrefName = link.dataset.page ||
            link.getAttribute("href")?.replace(/^#/, "");

        link.classList.toggle("active", hrefName === pageName);
    });

    if (pageName === "orders" || pageName === "order-history") {
        loadOrders();
    }

    if (
        (pageName === "products" || pageName === "shop") &&
        catalogue.length === 0
    ) {
        loadProducts();
    }

    document.getElementById("mobile-menu")?.classList.remove("active");
}

document.addEventListener("click", event => {
    const link = event.target.closest(".nav-link, [data-page]");

    if (link) {
        const href = link.getAttribute("href") || "";
        const pageName = link.dataset.page || href.replace(/^#/, "");

        if (
            pageName &&
            (href.startsWith("#") || link.hasAttribute("data-page"))
        ) {
            event.preventDefault();
            showPage(pageName);
        }
    }

    const categoryButton = event.target.closest(
        ".category-card[data-category], [data-category]"
    );

    if (categoryButton) {
        selectedCategory = categoryButton.dataset.category || "all";

        document.querySelectorAll("[data-category]").forEach(button => {
            button.classList.toggle("active", button === categoryButton);
        });

        filterProducts();
    }

    const addButton = event.target.closest(".add-to-cart-btn");

    if (addButton) {
        const productId = Number(addButton.dataset.productId);

        if (productId > 0) addToCart(productId, 1);
    }

    const quantityButton = event.target.closest(".quantity-btn");

    if (quantityButton) {
        const productId = Number(quantityButton.dataset.productId);
        const action = quantityButton.dataset.action;

        const item = cart.find(
            entry => getCartItemProductId(entry) === productId
        );

        if (!item) return;

        const current = getCartItemQuantity(item);

        if (action === "increase") {
            updateCartQuantity(productId, current + 1);
        }

        if (action === "decrease") {
            if (current > 1) {
                updateCartQuantity(productId, current - 1);
            } else {
                removeCartItem(productId);
            }
        }
    }

    const removeButton = event.target.closest(".remove-cart-item");

    if (removeButton) {
        removeCartItem(Number(removeButton.dataset.productId));
    }

    const detailsButton = event.target.closest(".view-order-button");

    if (detailsButton) {
        viewOrderDetails(Number(detailsButton.dataset.orderId));
    }

    const closeButton = event.target.closest("[data-close-modal]");

    if (closeButton) {
        document.getElementById(closeButton.dataset.closeModal)
            ?.classList.remove("active", "show");
    }
});

if (searchInput) {
    searchInput.addEventListener("input", filterProducts);
}

document.getElementById("cart-button")?.addEventListener("click", openCart);
document.getElementById("close-cart")?.addEventListener("click", closeCart);
document.getElementById("cart-overlay")?.addEventListener("click", closeCart);

const menuToggle = document.getElementById("menu-toggle");
const mobileMenu = document.getElementById("mobile-menu");

if (menuToggle && mobileMenu) {
    menuToggle.addEventListener("click", () => {
        mobileMenu.classList.toggle("active");
    });
}

const checkoutButton = document.getElementById("checkout-button");

console.log("Checkout button found:", !!checkoutButton);

checkoutButton?.addEventListener("click", () => {
    console.log("Proceed to Checkout clicked!");
    console.log("Cart items:", cart.length);

    openCheckout();

    console.log(
        "Checkout modal:",
        document.getElementById("zaplet-checkout-modal")
    );
});

document.getElementById("orders-button")?.addEventListener(
    "click",
    loadOrders
);

// ------------------------------------------
// INITIALIZATION
// ------------------------------------------

async function initializeZaplet() {
    console.log("ZAPLET is starting...");

    updateAuthenticationUI();

    await Promise.allSettled([
        loadProducts(),
        loadCart()
    ]);

    renderCart();

    console.log("ZAPLET is ready.");
}

if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        initializeZaplet,
        { once: true }
    );
} else {
    initializeZaplet();
}

// ------------------------------------------
// GLOBAL API FOR INLINE HTML HANDLERS
// ------------------------------------------

window.openCart = openCart;
window.closeCart = closeCart;
window.checkout = openCheckout;

window.ZAPLET = {
    showPage,
    loadProducts,
    filterProducts,
    loadCart,
    addToCart,
    updateCartQuantity,
    removeCartItem,
    openCart,
    closeCart,
    generateRationPlan,
    approveRationPlan,
    generateGymPlan,
    approveGymPlan,
    generateAutomaticGymPlan,
    approveAutomaticGymPlan,
    signup,
    login,
    logout,
    openCheckout,
    closeCheckout,
    placeOrder,
    loadOrders,
    viewOrderDetails
};
updateAuthenticationUI();

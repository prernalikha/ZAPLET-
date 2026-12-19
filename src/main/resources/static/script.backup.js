
// =============================================
// ZAPLET - PART 1 OF 8
// CORE SETUP + API + PRODUCT CATALOGUE
// =============================================

"use strict";

// ---------- GLOBAL VARIABLES ----------

let cart = [];
let catalogue = [];
let selectedCategory = "all";
let pendingPlans = {
    ration: null,
    gym: null
};

let toastTimer = null;

const API_BASE_URL = "";


// ---------- CATEGORY DATA ----------

const CATEGORY_EMOJIS = {
    Vegetables: "🥦",
    Fruits: "🍎",
    Dairy: "🥛",
    Bakery: "🍞",
    Snacks: "🍿",
    Grains: "🌾",
    Pulses: "🫘",
    Oils: "🫒",
    Spices: "🌶️",
    Beverages: "🧃",
    "Personal Care": "🧴",
    "Household Essentials": "🧹"
};


// ---------- PRODUCT EMOJI DATA ----------

const PRODUCT_IMAGES = {
    apple: "🍎",
    banana: "🍌",
    mango: "🥭",
    orange: "🍊",
    milk: "🥛",
    curd: "🥣",
    yogurt: "🥣",
    cheese: "🧀",
    bread: "🍞",
    rice: "🍚",
    wheat: "🌾",
    dal: "🫘",
    lentil: "🫘",
    tomato: "🍅",
    potato: "🥔",
    onion: "🧅",
    carrot: "🥕",
    broccoli: "🥦",
    spinach: "🥬",
    oil: "🫒",
    juice: "🧃",
    biscuit: "🍪",
    chips: "🍟",
    soap: "🧼",
    cleaner: "🧴"
};


// ---------- DOM ELEMENTS ----------

const productGrid = document.getElementById("product-grid");
const productCount = document.getElementById("product-count");
const searchInput = document.getElementById("search-input");
const noProducts = document.getElementById("no-products");


// ---------- BASIC HELPERS ----------

function money(value) {
    const number = Number(value);

    return Number.isFinite(number)
        ? number.toFixed(2)
        : "0.00";
}


function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];
    });
}


function showToast(message) {
    const toast = document.getElementById("toast");

    if (!toast) {
        console.log(message);
        return;
    }

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 2800);
}


// ---------- SESSION MANAGEMENT ----------

function getGuestSessionId() {
    let sessionId = localStorage.getItem(
        "zaplet_guest_session"
    );

    if (!sessionId) {
        sessionId = window.crypto?.randomUUID
            ? window.crypto.randomUUID()
            : "guest-" + Date.now() + "-" +
              Math.random().toString(36).slice(2);

        localStorage.setItem(
            "zaplet_guest_session",
            sessionId
        );
    }

    return sessionId;
}


function getLoggedInUser() {
    try {
        return JSON.parse(
            localStorage.getItem("zaplet_logged_in_user")
        );
    } catch {
        return null;
    }
}


function getCurrentUserId() {
    const user = getLoggedInUser();

    return user?.userId ??
           user?.id ??
           user?._id ??
           null;
}


function getSessionDetails() {
    const userId = getCurrentUserId();

    if (userId !== null) {
        return { userId };
    }

    return {
        sessionId: getGuestSessionId()
    };
}


// ---------- API REQUEST HELPER ----------

async function apiRequest(endpoint, options = {}) {

    const config = {
        method: options.method || "GET",

        headers: {
            "Content-Type": "application/json",
            ...(options.headers || {})
        },

        credentials: "include"
    };

    if (options.body !== undefined) {
        config.body = JSON.stringify(options.body);
    }

    let response;

    try {
        response = await fetch(
            `${API_BASE_URL}${endpoint}`,
            config
        );
    } catch (error) {
        throw new Error(
            "Cannot connect to server. Check your backend and API URL."
        );
    }

    let data = {};

    try {
        data = await response.json();
    } catch {
        data = {};
    }

    if (!response.ok) {
        throw new Error(
            data?.message ||
            data?.error ||
            `Server error: ${response.status}`
        );
    }

    return data;
}


// ---------- PRODUCT DATA HELPERS ----------

function getProductId(product) {
    return product?.productId ??
           product?.id ??
           product?.productID ??
           product?._id;
}


function getProductName(product) {
    return product?.productName ||
           product?.name ||
           "Unnamed Product";
}


function getProductPrice(product) {
    return Number(
        product?.price ??
        product?.sellingPrice ??
        0
    );
}


function getProductCategory(product) {
    return String(
        product?.categoryName ||
        product?.category ||
        ""
    );
}


function getProductEmoji(product) {
    const name = getProductName(product).toLowerCase();

    for (const keyword in PRODUCT_IMAGES) {
        if (name.includes(keyword)) {
            return PRODUCT_IMAGES[keyword];
        }
    }

    return CATEGORY_EMOJIS[getProductCategory(product)] || "🛒";
}


function findProductById(productId) {
    return catalogue.find(product =>
        String(getProductId(product)) === String(productId)
    );
}


// ---------- RENDER PRODUCT COUNT ----------

function updateProductCount(count) {
    if (!productCount) return;

    productCount.textContent =
        `${count} product${count === 1 ? "" : "s"} found`;
}


// ---------- RENDER PRODUCTS ----------

function renderProductCards(products) {
    if (!productGrid) return;

    if (!products.length) {
        productGrid.innerHTML = "";

        if (noProducts) {
            noProducts.hidden = false;
        }

        return;
    }

    if (noProducts) {
        noProducts.hidden = true;
    }

    productGrid.innerHTML = products.map(product => {

        const id = getProductId(product);
        const name = getProductName(product);
        const price = getProductPrice(product);
        const category = getProductCategory(product);
        const emoji = getProductEmoji(product);

        return `
            <article class="product-card">

                <div class="product-image">
                    <span>${emoji}</span>
                </div>

                <div class="product-info">

                    <small class="product-category">
                        ${escapeHTML(category)}
                    </small>

                    <h3>${escapeHTML(name)}</h3>

                    <p class="product-description">
                        ${escapeHTML(product.description || "")}
                    </p>

                    <div class="product-bottom">

                        <div class="product-price">
                            ₹${money(price)}

                            <small>
                                / ${escapeHTML(product.unit || "unit")}
                            </small>
                        </div>

                        <button
                            type="button"
                            class="add-to-cart-button"
                            data-product-id="${escapeHTML(id)}">
                            + Add
                        </button>

                    </div>

                </div>

            </article>
        `;

    }).join("");
}


// ---------- SEARCH + CATEGORY FILTER ----------

function filterProducts() {

    const searchTerm = searchInput
        ? searchInput.value.trim().toLowerCase()
        : "";

    const filteredProducts = catalogue.filter(product => {

        const name = getProductName(product).toLowerCase();

        const category = getProductCategory(product)
            .toLowerCase();

        const description = String(
            product.description || ""
        ).toLowerCase();

        const matchesSearch =
            name.includes(searchTerm) ||
            category.includes(searchTerm) ||
            description.includes(searchTerm);

        const matchesCategory =
            selectedCategory === "all" ||
            category === selectedCategory.toLowerCase();

        return matchesSearch && matchesCategory;
    });

    renderProductCards(filteredProducts);
    updateProductCount(filteredProducts.length);
}


// ---------- LOAD PRODUCTS ----------

async function loadProducts() {

    if (!productGrid) return;

    productGrid.innerHTML = `
        <p>Loading ZAPLET products...</p>
    `;

    try {

        const response = await apiRequest("/api/products");

        const products = Array.isArray(response)
            ? response
            : Array.isArray(response?.products)
                ? response.products
                : Array.isArray(response?.data)
                    ? response.data
                    : [];

        catalogue = products;

        filterProducts();

        console.log(
            "Products loaded:",
            catalogue.length
        );

    } catch (error) {

        console.error("Product loading error:", error);

        productGrid.innerHTML = `
            <p class="error-message">
                Unable to load products. Please check the backend.
            </p>
        `;

        updateProductCount(0);
    }
}


// ---------- CATEGORY BUTTON EVENTS ----------

function setupCategoryButtons() {

    document.querySelectorAll(".category-card")
        .forEach(button => {

            button.addEventListener("click", () => {

                selectedCategory =
                    button.dataset.category || "all";

                document.querySelectorAll(".category-card")
                    .forEach(card => {
                        card.classList.remove("selected");
                    });

                button.classList.add("selected");

                filterProducts();
            });

        });
}


// ---------- SEARCH EVENT ----------

function setupSearch() {

    if (!searchInput) return;

    searchInput.addEventListener(
        "input",
        filterProducts
    );
}


// ---------- PART 1 INITIALIZATION ----------

setupCategoryButtons();
setupSearch();

console.log("ZAPLET PART 1 ready.");

// =============================================
// ZAPLET - PART 2 OF 8
// COMPLETE SHOPPING CART
// =============================================


// ---------- CART DOM ELEMENTS ----------

const cartItemsContainer = document.getElementById("cart-items");
const cartCountElement = document.getElementById("cart-count");
const cartTotalElement = document.getElementById("cart-total");
const panelTotalElement = document.getElementById("panel-total");

const cartPanel = document.getElementById("cart-panel");
const cartOverlay = document.getElementById("cart-overlay");


// ---------- CART STORAGE ----------

function saveCartLocally() {
    try {
        localStorage.setItem(
            "zaplet_guest_cart",
            JSON.stringify(cart)
        );
    } catch (error) {
        console.error("Cart storage error:", error);
    }
}


function restoreGuestCart() {
    try {
        const saved = localStorage.getItem("zaplet_guest_cart");

        if (!saved) return false;

        const savedCart = JSON.parse(saved);

        if (!Array.isArray(savedCart)) return false;

        cart = savedCart;
        return true;

    } catch (error) {
        console.error("Cart restore error:", error);
        return false;
    }
}


// ---------- CART TOTAL ----------

function calculateCartTotal() {
    return cart.reduce((total, item) => {
        return total +
            Number(item.price || 0) *
            Number(item.quantity || 0);
    }, 0);
}


function calculateCartCount() {
    return cart.reduce((total, item) => {
        return total + Number(item.quantity || 0);
    }, 0);
}


// ---------- UPDATE CART SUMMARY ----------

function updateCartSummary() {

    const total = calculateCartTotal();
    const count = calculateCartCount();

    if (cartCountElement) {
        cartCountElement.textContent = count;
    }

    if (cartTotalElement) {
        cartTotalElement.textContent = money(total);
    }

    if (panelTotalElement) {
        panelTotalElement.textContent = money(total);
    }

    saveCartLocally();
}


// ---------- RENDER CART ----------

function renderCart() {

    if (!cartItemsContainer) {
        updateCartSummary();
        return;
    }

    if (!cart.length) {

        cartItemsContainer.innerHTML = `
            <div class="empty-cart">
                <span>🛒</span>
                <h3>Your cart is empty!</h3>
                <p>Add some fresh products to get started.</p>
            </div>
        `;

        updateCartSummary();
        return;
    }

    cartItemsContainer.innerHTML = cart.map(item => {

        const product = findProductById(item.productId);

        const emoji = product
            ? getProductEmoji(product)
            : "🛒";

        return `
            <div class="cart-item"
                 data-product-id="${escapeHTML(item.productId)}">

                <div class="cart-item-image">
                    ${emoji}
                </div>

                <div class="cart-item-details">

                    <h4>${escapeHTML(item.productName)}</h4>

                    <p>₹${money(item.price)} each</p>

                    <div class="cart-quantity">

                        <button
                            type="button"
                            class="cart-quantity-button"
                            data-action="decrease"
                            data-product-id="${escapeHTML(item.productId)}">
                            −
                        </button>

                        <span>${Number(item.quantity)}</span>

                        <button
                            type="button"
                            class="cart-quantity-button"
                            data-action="increase"
                            data-product-id="${escapeHTML(item.productId)}">
                            +
                        </button>

                    </div>

                </div>

                <div class="cart-item-right">

                    <strong>
                        ₹${money(item.price * item.quantity)}
                    </strong>

                    <button
                        type="button"
                        class="remove-cart-item"
                        data-action="remove"
                        data-product-id="${escapeHTML(item.productId)}">
                        Remove
                    </button>

                </div>

            </div>
        `;

    }).join("");

    updateCartSummary();
}


// ---------- ADD TO CART ----------

async function addToCart(productId, quantity = 1) {

    const product = findProductById(productId);

    if (!product) {
        showToast("Product not found!");
        return;
    }

    const safeQuantity = Number(quantity);

    if (!Number.isInteger(safeQuantity) || safeQuantity < 1) {
        showToast("Invalid product quantity.");
        return;
    }

    const existingItem = cart.find(item =>
        String(item.productId) === String(productId)
    );

    if (existingItem) {
        existingItem.quantity += safeQuantity;
    } else {
        cart.push({
            productId: getProductId(product),
            productName: getProductName(product),
            price: getProductPrice(product),
            quantity: safeQuantity
        });
    }

    renderCart();

    showToast(`${getProductName(product)} added to cart!`);
}


// ---------- UPDATE QUANTITY ----------

function updateCartQuantity(productId, change) {

    const item = cart.find(item =>
        String(item.productId) === String(productId)
    );

    if (!item) return;

    item.quantity += Number(change);

    if (item.quantity <= 0) {
        cart = cart.filter(cartItem =>
            String(cartItem.productId) !== String(productId)
        );
    }

    renderCart();
}


// ---------- REMOVE CART ITEM ----------

function removeCartItem(productId) {

    cart = cart.filter(item =>
        String(item.productId) !== String(productId)
    );

    renderCart();

    showToast("Product removed from cart.");
}


// ---------- CART CLICK EVENTS ----------

if (cartItemsContainer) {

    cartItemsContainer.addEventListener("click", event => {

        const button = event.target.closest("[data-action]");

        if (!button) return;

        const productId = button.dataset.productId;
        const action = button.dataset.action;

        if (action === "increase") {
            updateCartQuantity(productId, 1);
        }

        if (action === "decrease") {
            updateCartQuantity(productId, -1);
        }

        if (action === "remove") {
            removeCartItem(productId);
        }
    });
}


// ---------- PRODUCT ADD BUTTON EVENT ----------

if (productGrid) {

    productGrid.addEventListener("click", event => {

        const button = event.target.closest(
            ".add-to-cart-button"
        );

        if (!button) return;

        addToCart(button.dataset.productId);
    });
}


// ---------- OPEN CART ----------

function openCart() {

    if (cartPanel) {
        cartPanel.classList.add("active");
    }

    if (cartOverlay) {
        cartOverlay.classList.add("active");
    }

    renderCart();
}


// ---------- CLOSE CART ----------

function closeCart() {

    if (cartPanel) {
        cartPanel.classList.remove("active");
    }

    if (cartOverlay) {
        cartOverlay.classList.remove("active");
    }
}


// ---------- LOAD CART FROM BACKEND ----------

async function loadCart() {

    try {

        const query = new URLSearchParams(
            getSessionDetails()
        );

        const response = await apiRequest(
            `/api/cart?${query.toString()}`
        );

        const items = Array.isArray(response)
            ? response
            : response?.items || response?.cartItems || [];

        cart = items.map(item => {

            const productId =
                item.productId ??
                item.id ??
                item.product?._id;

            const product = findProductById(productId);

            return {
                productId,

                productName:
                    item.productName ||
                    item.name ||
                    product?.productName ||
                    product?.name ||
                    "Product",

                price: Number(
                    item.price ??
                    item.unitPrice ??
                    product?.price ??
                    0
                ),

                quantity: Number(item.quantity || 1)
            };

        });

        renderCart();

    } catch (error) {

        console.warn(
            "Backend cart unavailable:",
            error.message
        );

        // Guest cart remains available locally.
        if (!restoreGuestCart()) {
            cart = [];
        }

        renderCart();
    }
}


// ---------- PART 2 INITIALIZATION ----------

renderCart();

console.log("ZAPLET PART 2 ready.");

// =============================================
// ZAPLET - PART 3 OF 8
// SMARTRATION AI PLANNER
// =============================================


// ---------- DOM ELEMENTS ----------

const rationForm = document.getElementById("ration-form");
const rationBudget = document.getElementById("ration-budget");
const rationItemList = document.getElementById("ration-item-list");
const rationResults = document.getElementById("ration-results");


// ---------- READ PLANNER ITEMS ----------

function readPlannerItems(container) {

    if (!container) return [];

    const rows = container.querySelectorAll(
        ".dynamic-item-row"
    );

    const items = [];

    rows.forEach(row => {

        const productInput =
            row.querySelector(".planner-product");

        const quantityInput =
            row.querySelector(".planner-quantity");

        const productName = productInput?.value.trim();
        const quantity = Number(quantityInput?.value);

        if (productName && quantity > 0) {
            items.push({
                productName,
                quantity,
                unit: "pack"
            });
        }

    });

    return items;
}


// ---------- ADD DYNAMIC PLANNER ROW ----------

function addPlannerRow(containerId) {

    const container = document.getElementById(containerId);

    if (!container) return;

    const row = document.createElement("div");

    row.className = "dynamic-item-row";

    row.innerHTML = `
        <input
            class="planner-product"
            type="text"
            placeholder="Enter product name"
            required
        >

        <input
            class="planner-quantity"
            type="number"
            min="1"
            step="1"
            placeholder="Qty"
            required
        >

        <button
            type="button"
            class="remove-row-button"
            aria-label="Remove item">
            ×
        </button>
    `;

    container.appendChild(row);

    updateRemoveButtons(container);

    row.querySelector(".planner-product")?.focus();
}


// ---------- UPDATE REMOVE BUTTONS ----------

function updateRemoveButtons(container) {

    if (!container) return;

    const rows = container.querySelectorAll(
        ".dynamic-item-row"
    );

    rows.forEach(row => {

        const button = row.querySelector(
            ".remove-row-button"
        );

        if (button) {
            button.disabled = rows.length <= 1;
        }

    });
}


// ---------- ADD ROW BUTTON EVENTS ----------

document.querySelectorAll(".add-row-button")
    .forEach(button => {

        button.addEventListener("click", () => {

            const containerId = button.dataset.list;

            addPlannerRow(containerId);
        });

    });


// ---------- REMOVE ROW EVENT ----------

document.addEventListener("click", event => {

    const button = event.target.closest(
        ".remove-row-button"
    );

    if (!button) return;

    const row = button.closest(".dynamic-item-row");
    const container = row?.parentElement;

    if (!row || !container) return;

    const rows = container.querySelectorAll(
        ".dynamic-item-row"
    );

    if (rows.length <= 1) {
        showToast("At least one item is required.");
        return;
    }

    row.remove();

    updateRemoveButtons(container);
});


// ---------- PLAN ITEM COST ----------

function getPlanItemCost(item) {

    if (item.totalCost !== undefined) {
        return Number(item.totalCost);
    }

    if (item.subtotal !== undefined) {
        return Number(item.subtotal);
    }

    return Number(item.pricePerPack || 0) *
        Number(
            item.packsSelected ??
            item.quantity ??
            1
        );
}


// ---------- RENDER RATION PLAN ----------

function renderRationPlan(plan) {

    if (!rationResults) return;

    const items = Array.isArray(plan.items)
        ? plan.items
        : [];

    const budget = Number(
        plan.budget ?? rationBudget?.value ?? 0
    );

    const total = Number(
        plan.totalCost ??
        items.reduce(
            (sum, item) => sum + getPlanItemCost(item),
            0
        )
    );

    const remaining = Number(
        plan.remainingBudget ?? budget - total
    );

    const itemHTML = items.length
        ? items.map(item => {

            const name =
                item.productName ||
                item.name ||
                "Product";

            const quantity =
                item.packsSelected ??
                item.requiredQuantity ??
                item.quantity ??
                1;

            const unit =
                item.packUnit ||
                item.requiredUnit ||
                "pack";

            return `
                <div class="plan-item">

                    <div>
                        <strong>${escapeHTML(name)}</strong>

                        <small>
                            Quantity: ${escapeHTML(quantity)}
                            ${escapeHTML(unit)}
                        </small>
                    </div>

                    <strong>
                        ₹${money(getPlanItemCost(item))}
                    </strong>

                </div>
            `;

        }).join("")
        : "<p>No matching products found.</p>";

    const missing = Array.isArray(plan.missingRequirements)
        ? plan.missingRequirements
        : [];

    const missingHTML = missing.length
        ? `
            <div class="plan-warning">

                <strong>Items needing attention:</strong>

                <ul>
                    ${missing.map(item => `
                        <li>
                            ${escapeHTML(
                                typeof item === "string"
                                    ? item
                                    : item.productName || item.name || "Item"
                            )}
                        </li>
                    `).join("")}
                </ul>

            </div>
        `
        : "";

    rationResults.innerHTML = `
        <div class="plan-result-card">

            <div class="plan-result-heading">
                <span class="eyebrow">SMART RATION PLAN</span>
                <h3>Your grocery breakdown 🧺</h3>
            </div>

            <div class="plan-summary">

                <div>
                    <small>Your budget</small>
                    <strong>₹${money(budget)}</strong>
                </div>

                <div>
                    <small>Estimated total</small>
                    <strong>₹${money(total)}</strong>
                </div>

                <div>
                    <small>Remaining</small>
                    <strong>₹${money(remaining)}</strong>
                </div>

            </div>

            <h4>Selected products</h4>

            <div class="plan-items">
                ${itemHTML}
            </div>

            ${missingHTML}

            <div class="plan-actions">

                <button
                    type="button"
                    class="outline-button"
                    id="edit-ration-plan">
                    ← Edit My List
                </button>

                <button
                    type="button"
                    class="smart-button"
                    id="approve-ration-plan"
                    ${items.length ? "" : "disabled"}>
                    Add selected items to cart →
                </button>

            </div>

        </div>
    `;

    rationResults.hidden = false;

    pendingPlans.ration = {
        ...plan,
        items
    };

    document.getElementById("edit-ration-plan")
        ?.addEventListener("click", () => {

            rationResults.hidden = true;

            rationForm?.scrollIntoView({
                behavior: "smooth",
                block: "center"
            });
        });

    document.getElementById("approve-ration-plan")
        ?.addEventListener("click", approveRationPlan);
}


// ---------- GENERATE RATION PLAN ----------

async function generateRationPlan(event) {

    event.preventDefault();

    const budget = Number(rationBudget?.value);

    const requirements = readPlannerItems(
        rationItemList
    );

    if (!Number.isFinite(budget) || budget <= 0) {
        showToast("Please enter a valid budget.");
        return;
    }

    if (!requirements.length) {
        showToast("Please add at least one grocery item.");
        return;
    }

    const submitButton = rationForm.querySelector(
        'button[type="submit"]'
    );

    const originalText = submitButton?.textContent;

    if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = "Building your plan...";
    }

    try {

        const plan = await apiRequest(
            "/api/smart-ration/generate",
            {
                method: "POST",
                body: {
                    budget,
                    requirements
                }
            }
        );

        renderRationPlan(plan?.plan || plan);

        rationResults?.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });

        showToast("Your SmartRation plan is ready!");

    } catch (error) {

        console.error("SmartRation error:", error);

        showToast(
            error.message || "Could not generate your plan."
        );

    } finally {

        if (submitButton) {
            submitButton.disabled = false;

            submitButton.textContent =
                originalText || "Build my budget plan →";
        }
    }
}


// ---------- APPROVE RATION PLAN ----------

async function approveRationPlan() {

    const plan = pendingPlans.ration;

    if (!plan || !Array.isArray(plan.items)) {
        showToast("Please generate your plan first.");
        return;
    }

    const items = plan.items.filter(item =>
        item.productId !== undefined &&
        item.productId !== null
    );

    if (!items.length) {
        showToast("Product IDs are missing from this plan.");
        return;
    }

    const button = document.getElementById(
        "approve-ration-plan"
    );

    if (button) {
        button.disabled = true;
        button.textContent = "Adding items...";
    }

    try {

        for (const item of items) {

            const quantity = Number(
                item.packsSelected ??
                item.quantity ??
                item.requiredQuantity ??
                1
            );

            if (quantity > 0) {
                await addToCart(item.productId, quantity);
            }
        }

        showToast("Ration items added to cart!");

        openCart();

    } catch (error) {

        console.error("Ration cart error:", error);

        showToast("Some items could not be added.");

    } finally {

        if (button) {
            button.disabled = false;
            button.textContent = "Add selected items to cart →";
        }
    }
}


// ---------- FORM EVENT ----------

if (rationForm) {
    rationForm.addEventListener(
        "submit",
        generateRationPlan
    );
}


// ---------- PART 3 INITIALIZATION ----------

updateRemoveButtons(rationItemList);

console.log("ZAPLET PART 3 ready.");

// =============================================
// ZAPLET - PART 4 OF 8
// GYM MODE PLANNER
// =============================================


// ---------- DOM ELEMENTS ----------

const gymForm = document.getElementById("gym-form");
const gymBudget = document.getElementById("gym-budget");
const gymGoal = document.getElementById("gym-goal");
const gymFoodPreference = document.getElementById("gym-food-preference");
const gymFocus = document.getElementById("gym-focus");

const gymItemList = document.getElementById("gym-item-list");
const gymResults = document.getElementById("gym-results");


// ---------- RENDER GYM PLAN ----------

function renderGymPlan(plan) {

    if (!gymResults) return;

    const items = Array.isArray(plan.items)
        ? plan.items
        : [];

    const budget = Number(
        plan.budget ?? gymBudget?.value ?? 0
    );

    const total = Number(
        plan.totalCost ??
        items.reduce(
            (sum, item) => sum + getPlanItemCost(item),
            0
        )
    );

    const remaining = Number(
        plan.remainingBudget ?? budget - total
    );

    const itemHTML = items.length
        ? items.map(item => {

            const name =
                item.productName ||
                item.name ||
                "Product";

            const quantity =
                item.packsSelected ??
                item.requiredQuantity ??
                item.quantity ??
                1;

            const unit =
                item.packUnit ||
                item.requiredUnit ||
                "pack";

            return `
                <div class="plan-item">

                    <div>
                        <strong>${escapeHTML(name)}</strong>

                        <small>
                            Quantity: ${escapeHTML(quantity)}
                            ${escapeHTML(unit)}
                        </small>
                    </div>

                    <strong>
                        ₹${money(getPlanItemCost(item))}
                    </strong>

                </div>
            `;

        }).join("")
        : "<p>No matching products found.</p>";

    const missing = Array.isArray(plan.missingRequirements)
        ? plan.missingRequirements
        : [];

    const missingHTML = missing.length
        ? `
            <div class="plan-warning">
                <strong>Items needing attention:</strong>

                <ul>
                    ${missing.map(item => `
                        <li>
                            ${escapeHTML(
                                typeof item === "string"
                                    ? item
                                    : item.productName || item.name || "Item"
                            )}
                        </li>
                    `).join("")}
                </ul>
            </div>
        `
        : "";

    gymResults.innerHTML = `
        <div class="plan-result-card gym-result-card">

            <div class="plan-result-heading">
                <span class="eyebrow">YOUR GYM MODE PLAN</span>
                <h3>Your grocery breakdown 💪</h3>
            </div>

            <div class="gym-plan-preferences">

                <div>
                    <small>General goal</small>
                    <strong>${escapeHTML(gymGoal?.value || "")}</strong>
                </div>

                <div>
                    <small>Food preference</small>
                    <strong>${escapeHTML(gymFoodPreference?.value || "")}</strong>
                </div>

                <div>
                    <small>Nutrition focus</small>
                    <strong>${escapeHTML(gymFocus?.value || "")}</strong>
                </div>

            </div>

            <div class="plan-summary">

                <div>
                    <small>Your budget</small>
                    <strong>₹${money(budget)}</strong>
                </div>

                <div>
                    <small>Estimated total</small>
                    <strong>₹${money(total)}</strong>
                </div>

                <div>
                    <small>Remaining</small>
                    <strong>₹${money(remaining)}</strong>
                </div>

            </div>

            <h4>Selected grocery products</h4>

            <div class="plan-items">
                ${itemHTML}
            </div>

            ${missingHTML}

            <div class="plan-actions">

                <button
                    type="button"
                    class="outline-button"
                    id="edit-gym-plan">
                    ← Edit My List
                </button>

                <button
                    type="button"
                    class="smart-button"
                    id="approve-gym-plan"
                    ${items.length ? "" : "disabled"}>
                    Add selected items to cart →
                </button>

            </div>

            <p class="info-note">
                This is a general grocery planning tool,
                not a medical or personalised nutrition prescription.
            </p>

        </div>
    `;

    gymResults.hidden = false;

    pendingPlans.gym = {
        ...plan,
        items
    };

    document.getElementById("edit-gym-plan")
        ?.addEventListener("click", () => {

            gymResults.hidden = true;

            gymForm?.scrollIntoView({
                behavior: "smooth",
                block: "center"
            });
        });

    document.getElementById("approve-gym-plan")
        ?.addEventListener("click", approveGymPlan);
}


// ---------- GENERATE GYM PLAN ----------

async function generateGymPlan(event) {

    event.preventDefault();

    const budget = Number(gymBudget?.value);

    const requirements = readPlannerItems(
        gymItemList
    );

    const goal = gymGoal?.value || "";
    const foodPreference = gymFoodPreference?.value || "";
    const focus = gymFocus?.value || "";

    if (!Number.isFinite(budget) || budget <= 0) {
        showToast("Please enter a valid budget.");
        return;
    }

    if (!goal || !foodPreference) {
        showToast("Please select your preferences.");
        return;
    }

    if (!requirements.length) {
        showToast("Please add at least one grocery item.");
        return;
    }

    const submitButton = gymForm.querySelector(
        'button[type="submit"]'
    );

    const originalText = submitButton?.textContent;

    if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = "Building your plan...";
    }

    try {

        const plan = await apiRequest(
            "/api/gym-mode/generate",
            {
                method: "POST",
                body: {
                    budget,
                    requirements,
                    goal,
                    foodPreference,
                    focus
                }
            }
        );

        renderGymPlan(plan?.plan || plan);

        gymResults?.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });

        showToast("Your Gym Mode plan is ready!");

    } catch (error) {

        console.error("Gym Mode error:", error);

        showToast(
            error.message || "Could not generate Gym Mode plan."
        );

    } finally {

        if (submitButton) {
            submitButton.disabled = false;

            submitButton.textContent =
                originalText || "Build my fitness grocery plan →";
        }
    }
}


// ---------- APPROVE GYM PLAN ----------

async function approveGymPlan() {

    const plan = pendingPlans.gym;

    if (!plan || !Array.isArray(plan.items)) {
        showToast("Please generate your Gym Mode plan first.");
        return;
    }

    const items = plan.items.filter(item =>
        item.productId !== undefined &&
        item.productId !== null
    );

    if (!items.length) {
        showToast("Product IDs are missing from this plan.");
        return;
    }

    const button = document.getElementById(
        "approve-gym-plan"
    );

    if (button) {
        button.disabled = true;
        button.textContent = "Adding items...";
    }

    try {

        for (const item of items) {

            const quantity = Number(
                item.packsSelected ??
                item.quantity ??
                item.requiredQuantity ??
                1
            );

            if (quantity > 0) {
                await addToCart(item.productId, quantity);
            }
        }

        showToast("Gym Mode items added to cart!");

        openCart();

    } catch (error) {

        console.error("Gym cart error:", error);

        showToast("Some products could not be added.");

    } finally {

        if (button) {
            button.disabled = false;
            button.textContent = "Add selected items to cart →";
        }
    }
}


// ---------- FORM EVENT ----------

if (gymForm) {
    gymForm.addEventListener(
        "submit",
        generateGymPlan
    );
}


// ---------- INITIALIZATION ----------

updateRemoveButtons(gymItemList);

console.log("ZAPLET PART 4 ready.");

// =============================================
// ZAPLET - PART 5 OF 8
// AUTHENTICATION SYSTEM
// =============================================


// ---------- DOM ELEMENTS ----------

const authOverlay = document.getElementById("auth-overlay");
const authClose = document.getElementById("auth-close");

const loginTab = document.getElementById("login-tab");
const signupTab = document.getElementById("signup-tab");

const authTitle = document.getElementById("auth-title");
const authSubtitle = document.getElementById("auth-subtitle");
const authMessage = document.getElementById("auth-message");

const loginForm = document.getElementById("login-form");
const signupForm = document.getElementById("signup-form");


// ---------- OPEN AUTH ----------

function openAuth(mode = "login") {

    if (!authOverlay) return;

    authOverlay.classList.add("active");

    switchAuthTab(mode);
}


// ---------- CLOSE AUTH ----------

function closeAuth() {

    authOverlay?.classList.remove("active");

    if (authMessage) {
        authMessage.textContent = "";
        authMessage.className = "auth-message";
    }
}


// ---------- SWITCH AUTH TAB ----------

function switchAuthTab(mode) {

    const isLogin = mode === "login";

    loginTab?.classList.toggle("active", isLogin);
    signupTab?.classList.toggle("active", !isLogin);

    if (loginForm) loginForm.hidden = !isLogin;
    if (signupForm) signupForm.hidden = isLogin;

    if (authTitle) {
        authTitle.textContent = isLogin
            ? "Welcome Back!"
            : "Create Your Account";
    }

    if (authSubtitle) {
        authSubtitle.textContent = isLogin
            ? "Login to continue shopping."
            : "Join ZAPLET for easy grocery shopping.";
    }

    if (authMessage) {
        authMessage.textContent = "";
        authMessage.className = "auth-message";
    }
}


// ---------- AUTH MESSAGE ----------

function showAuthMessage(message, type = "error") {

    if (!authMessage) return;

    authMessage.textContent = message;
    authMessage.className = `auth-message ${type}`;
}


// ---------- NORMALIZE USER RESPONSE ----------

function normalizeUserResponse(response) {

    const user =
        response?.user ||
        response?.data?.user ||
        response?.data ||
        response;

    if (!user || typeof user !== "object") {
        throw new Error("Invalid response from server.");
    }

    const userId =
        user.userId ??
        user.id ??
        user._id;

    if (userId === undefined || userId === null) {
        throw new Error(
            "Server response does not contain a user ID."
        );
    }

    return {
        ...user,
        userId
    };
}


// ---------- SAVE USER SESSION ----------

function saveUserSession(user) {

    if (!user) return;

    // Never store passwords in browser storage.
    const safeUser = { ...user };

    delete safeUser.password;

    localStorage.setItem(
        "zaplet_logged_in_user",
        JSON.stringify(safeUser)
    );

    updateUserInterface(safeUser);
}


// ---------- UPDATE USER INTERFACE ----------

function updateUserInterface(user = getLoggedInUser()) {

    const profileButton = document.querySelector(
        ".profile-button"
    );

    const sidebarUser = document.querySelector(
        ".sidebar-bottom strong"
    );

    const sidebarSubtitle = document.querySelector(
        ".sidebar-bottom small"
    );

    const avatar = document.querySelector(
        ".sidebar-bottom .avatar"
    );

    if (!user) {

        if (profileButton) profileButton.textContent = "G";
        if (sidebarUser) sidebarUser.textContent = "Guest User";

        if (sidebarSubtitle) {
            sidebarSubtitle.textContent = "Welcome to Zaplet";
        }

        if (avatar) avatar.textContent = "G";

        return;
    }

    const name =
        user.name ||
        user.fullName ||
        "ZAPLET User";

    const initial = name.charAt(0).toUpperCase();

    if (profileButton) profileButton.textContent = initial;
    if (sidebarUser) sidebarUser.textContent = name;
    if (sidebarSubtitle) {
        sidebarSubtitle.textContent = "Welcome back!";
    }
    if (avatar) avatar.textContent = initial;
}


// ---------- LOGIN ----------

async function handleLogin(event) {

    event.preventDefault();

    const email = document.getElementById(
        "login-email"
    )?.value.trim();

    const password = document.getElementById(
        "login-password"
    )?.value;

    if (!email || !password) {
        showAuthMessage(
            "Please enter your email and password."
        );
        return;
    }

    const submitButton = loginForm?.querySelector(
        'button[type="submit"]'
    );

    const originalText = submitButton?.textContent;

    if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = "Logging in...";
    }

    try {

        const response = await apiRequest(
            "/api/users/login",
            {
                method: "POST",
                body: {
                    email,
                    password
                }
            }
        );

        const user = normalizeUserResponse(response);

        saveUserSession(user);

        showToast("Login successful! Welcome to ZAPLET.");

        closeAuth();

        loginForm?.reset();

        await loadCart();

    } catch (error) {

        console.error("Login error:", error);

        showAuthMessage(
            error.message || "Login failed. Please try again."
        );

    } finally {

        if (submitButton) {
            submitButton.disabled = false;
            submitButton.textContent =
                originalText || "Login →";
        }
    }
}


// ---------- SIGNUP ----------

async function handleSignup(event) {

    event.preventDefault();

    const name = document.getElementById(
        "signup-name"
    )?.value.trim();

    const email = document.getElementById(
        "signup-email"
    )?.value.trim();

    const password = document.getElementById(
        "signup-password"
    )?.value;

    if (!name || !email || !password) {
        showAuthMessage("Please complete all fields.");
        return;
    }

    if (password.length < 8) {
        showAuthMessage(
            "Password must contain at least 8 characters."
        );
        return;
    }

    const submitButton = signupForm?.querySelector(
        'button[type="submit"]'
    );

    const originalText = submitButton?.textContent;

    if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = "Creating account...";
    }

    try {

        const response = await apiRequest(
            "/api/users/signup",
            {
                method: "POST",
                body: {
                    name,
                    email,
                    password
                }
            }
        );

        const userData =
            response?.user ||
            response?.data?.user ||
            response?.data ||
            response;

        const userId =
            userData?.userId ??
            userData?.id ??
            userData?._id;

        if (userId !== undefined && userId !== null) {

            const user = normalizeUserResponse(response);

            saveUserSession(user);

            closeAuth();

            showToast("Your ZAPLET account is ready!");

            signupForm?.reset();

            await loadCart();

        } else {

            showAuthMessage(
                "Account created! Please login to continue.",
                "success"
            );

            signupForm?.reset();

            switchAuthTab("login");
        }

    } catch (error) {

        console.error("Signup error:", error);

        showAuthMessage(
            error.message || "Signup failed. Please try again."
        );

    } finally {

        if (submitButton) {
            submitButton.disabled = false;
            submitButton.textContent =
                originalText || "Create Account →";
        }
    }
}


// ---------- LOGOUT ----------

function logoutUser() {

    localStorage.removeItem(
        "zaplet_logged_in_user"
    );

    cart = [];

    renderCart();

    updateUserInterface(null);

    closeAuth();
    closeCart();

    showToast("You have logged out.");
}


// ---------- AUTH EVENTS ----------

authClose?.addEventListener("click", closeAuth);

loginTab?.addEventListener("click", () => {
    switchAuthTab("login");
});

signupTab?.addEventListener("click", () => {
    switchAuthTab("signup");
});

loginForm?.addEventListener("submit", handleLogin);

signupForm?.addEventListener("submit", handleSignup);


// ---------- CLOSE ON BACKGROUND CLICK ----------

authOverlay?.addEventListener("click", event => {

    if (event.target === authOverlay) {
        closeAuth();
    }
});


// ---------- PROFILE BUTTON ----------

const profileButton = document.querySelector(
    ".profile-button"
);

profileButton?.addEventListener("click", () => {

    const user = getLoggedInUser();

    if (user) {

        const shouldLogout = confirm(
            "Do you want to log out of ZAPLET?"
        );

        if (shouldLogout) {
            logoutUser();
        }

    } else {

        openAuth("login");
    }
});


// ---------- INITIALIZE USER UI ----------

updateUserInterface();

console.log("ZAPLET PART 5 ready.");

// =============================================
// ZAPLET - PART 6 OF 8
// CHECKOUT + ORDER HISTORY
// =============================================


// ---------- CHECKOUT ----------

async function checkout() {

    if (!cart.length) {
        showToast("Your cart is empty!");
        return;
    }

    const checkoutButton = document.querySelector(
        ".checkout-button"
    );

    const originalText = checkoutButton?.textContent;

    if (checkoutButton) {
        checkoutButton.disabled = true;
        checkoutButton.textContent = "Processing order...";
    }

    try {

        const orderPayload = {
            ...getSessionDetails(),

            items: cart.map(item => ({
                productId: item.productId,
                quantity: item.quantity
            }))
        };

        const response = await apiRequest(
            "/api/orders/checkout",
            {
                method: "POST",
                body: orderPayload
            }
        );

        const order = response?.order || response?.data || response;

        // Clear cart only after successful server response.
        cart = [];

        renderCart();

        closeCart();

        const orderId =
            order?.orderId ??
            order?.id ??
            order?._id;

        showToast(
            orderId
                ? `Order placed! ID: ${orderId}`
                : "Order placed successfully!"
        );

        await loadOrders();

        document.getElementById("orders")
            ?.scrollIntoView({
                behavior: "smooth"
            });

    } catch (error) {

        console.error("Checkout error:", error);

        showToast(
            error.message || "Checkout failed. Please try again."
        );

    } finally {

        if (checkoutButton) {
            checkoutButton.disabled = false;

            checkoutButton.textContent =
                originalText || "Proceed to Checkout →";
        }
    }
}


// ---------- FORMAT ORDER STATUS ----------

function formatOrderStatus(status) {

    const normalized = String(
        status || "Pending"
    ).toLowerCase();

    const statuses = {
        pending: "Pending",
        confirmed: "Confirmed",
        processing: "Processing",
        shipped: "Shipped",
        out_for_delivery: "Out for delivery",
        delivered: "Delivered",
        cancelled: "Cancelled"
    };

    return statuses[normalized] || String(status || "Pending");
}


// ---------- LOAD ORDER HISTORY ----------

async function loadOrders() {

    const ordersSection = document.getElementById("orders");

    if (!ordersSection) return;

    let historyContainer = document.getElementById(
        "order-history"
    );

    if (!historyContainer) {

        historyContainer = document.createElement("div");

        historyContainer.id = "order-history";
        historyContainer.className = "order-history";

        ordersSection.appendChild(historyContainer);
    }

    historyContainer.innerHTML = `
        <p>Loading your orders...</p>
    `;

    try {

        const query = new URLSearchParams(
            getSessionDetails()
        );

        const response = await apiRequest(
            `/api/orders?${query.toString()}`
        );

        const orders = Array.isArray(response)
            ? response
            : response?.orders ||
              response?.data?.orders ||
              response?.data ||
              [];

        if (!Array.isArray(orders) || !orders.length) {

            historyContainer.innerHTML = `
                <div class="orders-placeholder">
                    <span>📦</span>

                    <div>
                        <strong>No orders yet</strong>
                        <p>Your placed orders will appear here.</p>
                    </div>
                </div>
            `;

            return;
        }

        historyContainer.innerHTML = `
            <div class="order-history-heading">
                <h3>Recent orders</h3>
            </div>

            <div class="order-list">

                ${orders.map(order => {

                    const orderId =
                        order.orderId ??
                        order.id ??
                        order._id ??
                        "";

                    const status = formatOrderStatus(
                        order.status
                    );

                    const total = Number(
                        order.totalAmount ??
                        order.total ??
                        order.totalCost ??
                        0
                    );

                    const date = order.createdAt
                        ? new Date(order.createdAt).toLocaleDateString()
                        : "Date unavailable";

                    return `
                        <article class="order-card">

                            <div class="order-card-top">

                                <div>
                                    <small>ORDER ID</small>

                                    <strong>
                                        ${escapeHTML(orderId)}
                                    </strong>
                                </div>

                                <span class="order-status">
                                    ${escapeHTML(status)}
                                </span>

                            </div>

                            <div class="order-card-bottom">

                                <span>
                                    ${escapeHTML(date)}
                                </span>

                                <strong>
                                    ₹${money(total)}
                                </strong>

                                <button
                                    type="button"
                                    class="outline-button view-order-button"
                                    data-order-id="${escapeHTML(orderId)}">
                                    View details
                                </button>

                            </div>

                        </article>
                    `;

                }).join("")}

            </div>
        `;

    } catch (error) {

        console.error("Order loading error:", error);

        historyContainer.innerHTML = `
            <p class="error-message">
                Unable to load order history.
                Please try again later.
            </p>
        `;
    }
}


// ---------- VIEW ORDER DETAILS ----------

async function viewOrderDetails(orderId) {

    if (!orderId) return;

    try {

        const query = new URLSearchParams(
            getSessionDetails()
        );

        const response = await apiRequest(
            `/api/orders/${encodeURIComponent(orderId)}?${query.toString()}`
        );

        const order = response?.order || response?.data || response;

        const items = Array.isArray(order.items)
            ? order.items
            : [];

        const itemDetails = items.length
            ? items.map(item => {

                const name =
                    item.productName ||
                    item.name ||
                    "Product";

                const quantity = Number(item.quantity || 1);

                return `• ${name} × ${quantity}`;

            }).join("\n")
            : "No item details available.";

        const details = [
            `Order ID: ${order.orderId ?? order.id ?? orderId}`,
            `Status: ${formatOrderStatus(order.status)}`,
            `Total: ₹${money(order.totalAmount ?? order.total ?? 0)}`,
            "",
            "Items:",
            itemDetails
        ].join("\n");

        alert(details);

    } catch (error) {

        console.error("Order details error:", error);

        showToast("Unable to fetch order details.");
    }
}


// ---------- ORDER BUTTON EVENT ----------

document.addEventListener("click", event => {

    const button = event.target.closest(
        ".view-order-button"
    );

    if (!button) return;

    viewOrderDetails(button.dataset.orderId);
});


console.log("ZAPLET PART 6 ready.");

// =============================================
// ZAPLET - PART 7 OF 8
// NAVIGATION + GLOBAL FUNCTIONS
// =============================================


// ---------- NAVIGATE TO SECTION ----------

function navigateToSection(sectionId) {

    const section = document.getElementById(sectionId);

    if (!section) {
        showToast("Section not found.");
        return;
    }

    section.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}


// ---------- NAVIGATION LINKS ----------

document.addEventListener("click", event => {

    const link = event.target.closest(
        "[data-section], .nav-link"
    );

    if (!link) return;

    const sectionId =
        link.dataset.section ||
        link.getAttribute("href")?.replace("#", "");

    if (!sectionId) return;

    const target = document.getElementById(sectionId);

    if (!target) return;

    event.preventDefault();

    navigateToSection(sectionId);
});


// ---------- GLOBAL ERROR HANDLING ----------

window.addEventListener("unhandledrejection", event => {

    console.error(
        "ZAPLET unexpected error:",
        event.reason
    );
});


// ---------- GLOBAL APP OBJECT ----------

window.ZAPLET = {

    version: "2.0.0",

    getCart() {
        return [...cart];
    },

    getProducts() {
        return [...catalogue];
    },

    getCurrentUser() {
        return getLoggedInUser();
    },

    refreshProducts() {
        return loadProducts();
    },

    refreshCart() {
        return loadCart();
    },

    refreshOrders() {
        return loadOrders();
    },

    openCart() {
        openCart();
    },

    closeCart() {
        closeCart();
    },

    openLogin() {
        openAuth("login");
    },

    openSignup() {
        openAuth("signup");
    },

    logout() {
        logoutUser();
    },

    navigate(sectionId) {
        navigateToSection(sectionId);
    }

};


console.log("ZAPLET PART 7 ready.");

// =============================================
// ZAPLET - PART 8 OF 8
// FINAL INITIALIZATION + STARTUP
// =============================================


// ---------- HTML COMPATIBILITY CHECK ----------

function checkZapletElements() {

    const requiredElements = [
        "product-grid",
        "search-input",
        "product-count",
        "ration-form",
        "gym-form",
        "cart-overlay",
        "cart-panel",
        "cart-items",
        "cart-count",
        "orders",
        "auth-overlay",
        "login-form",
        "signup-form"
    ];

    const missingElements = requiredElements.filter(
        id => !document.getElementById(id)
    );

    if (missingElements.length) {

        console.warn(
            "ZAPLET missing HTML elements:",
            missingElements
        );

        return false;
    }

    console.log("ZAPLET HTML compatibility check passed.");

    return true;
}


// ---------- SAFE PRICE FORMATTER ----------

function formatPrice(value) {

    const number = Number(value);

    if (!Number.isFinite(number)) {
        return "₹0.00";
    }

    return `₹${number.toFixed(2)}`;
}


// ---------- INITIALIZE APPLICATION ----------

async function initializeZaplet() {

    console.log("Starting ZAPLET...");

    checkZapletElements();

    // Restore saved user information.
    updateUserInterface();

    // Show initial cart state.
    updateCartSummary();

    // Load products first so cart product names can be resolved.
    await loadProducts();

    // Load cart after products.
    await loadCart();

    // Load order history.
    await loadOrders();

    console.log("ZAPLET application initialized.");

    console.log("Products:", catalogue.length);
    console.log("Cart items:", calculateCartCount());
    console.log("Logged in:", Boolean(getLoggedInUser()));
}


// ---------- START APPLICATION ONCE ----------

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        initializeZaplet,
        { once: true }
    );

} else {

    initializeZaplet();
}


// ---------- FINAL CONSOLE MESSAGE ----------

console.log(`
=====================================
          ZAPLET v2.0
=====================================
Core system       : Ready
Product catalogue : Connected
Shopping cart     : Ready
SmartRation AI    : Ready
Gym Mode          : Ready
Authentication    : Ready
Checkout          : Ready
Order history     : Ready
=====================================
`);

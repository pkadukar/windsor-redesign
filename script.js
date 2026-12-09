// ============================================
// 1. PRODUCT CATALOG
// ============================================

const products = [
    {
        id: 1,
        name: "Charmed Floral Beaded Bodycon Mini Dress",
        price: 12.97,
        originalPrice: 64.90,
        color: "Ivory",
        image: "images/dress1.png",
        sizes: ["XXS", "XS", "S", "M", "L"],
        availableSizes: ["L"],
        floral: true,
        description:
            "A romantic floral mini dress featuring delicate beading, a sweetheart neckline, and a fitted silhouette."
    },
    {
        id: 2,
        name: "Petaled Lace-Up Floral Sequin Mini Dress",
        price: 9.97,
        originalPrice: 64.90,
        color: "Pink",
        image: "images/dress2.png",
        sizes: ["XS", "S", "M", "L"],
        availableSizes: ["XS", "S", "M", "L"],
        floral: true,
        description:
            "A floral sequin mini dress with a strapless neckline, lace-up back, and ruffled hem."
    },
    {
        id: 3,
        name: "Floral Flirt Sequin Mesh Halter Mini Dress",
        price: 9.97,
        originalPrice: 52.90,
        color: "White Print",
        image: "images/dress3.png",
        sizes: ["XS", "S", "M", "L"],
        availableSizes: ["XS", "S", "M"],
        floral: true,
        description:
            "A floral mesh mini dress featuring sequin detailing and a flattering halter neckline."
    },
    {
        id: 4,
        name: "Glow Hour Rhinestone Bodycon Mini Dress",
        price: 12.97,
        originalPrice: 52.90,
        color: "Pink",
        image: "images/dress4.png",
        sizes: ["XS", "S", "M", "L"],
        availableSizes: ["XS", "S", "M", "L"],
        floral: false,
        description:
            "A fitted rhinestone mini dress with a ruched silhouette and shimmering details."
    }
];


// ============================================
// 2. APPLICATION STATE
// ============================================

let currentScreen = "S1";
let selectedProduct = null;
let selectedSize = null;
let cart = null;
let editingCart = false;
let completedOrder = null;

const preferences = {
    size: "",
    style: "",
    budget: null
};

let checkoutData = {
    fullName: "",
    email: "",
    address: "",
    city: "",
    state: "",
    zip: "",
    payment: "Demo card"
};

const app = document.getElementById("app");

const shippingCost = 5.95;
const taxRate = 0.08;


// ============================================
// 3. HELPER FUNCTIONS
// ============================================

function money(amount) {
    return `$${amount.toFixed(2)}`;
}

function escapeHTML(value) {
    const element = document.createElement("div");
    element.textContent = String(value ?? "");
    return element.innerHTML
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function calculateTotal() {
    if (!cart) {
        return {
            subtotal: 0,
            savings: 0,
            shipping: 0,
            tax: 0,
            total: 0
        };
    }

    const subtotal = cart.product.price;
    const savings = cart.product.originalPrice - subtotal;
    const tax = Math.round(subtotal * taxRate * 100) / 100;

    return {
        subtotal,
        savings,
        shipping: shippingCost,
        tax,
        total: subtotal + shippingCost + tax
    };
}

// Milestone 2: each shopping screen has its own browser history entry.
// Keep shared shopping data in memory; save only the screen and product context.
let historySession = `${Date.now()}-${Math.random()}`;

function navigationState() {
    return {
        windsor: true,
        session: historySession,
        screen: currentScreen,
        productId: selectedProduct ? selectedProduct.id : null,
        size: selectedSize,
        editingCart
    };
}

function navigate(screen, replace = false) {
    const previousScreen = currentScreen;
    currentScreen = screen;
    render();

    // Repeated navigation to the same screen should not add extra Back steps.
    const method = replace || previousScreen === currentScreen
        ? "replaceState"
        : "pushState";
    history[method](navigationState(), "");
    window.scrollTo(0, 0);
}

window.addEventListener("popstate", event => {
    const route = event.state;
    const validScreens = ["S1", "S2", "S3", "S4", "S5", "S6", "S7", "S8"];

    // A reset or confirmed order invalidates navigation from an earlier session.
    // Never restore a cleared bag or reopen a completed order for submission.
    if (!route || !route.windsor || route.session !== historySession ||
        !validScreens.includes(route.screen)) {
        selectedProduct = null;
        selectedSize = null;
        editingCart = false;
        navigate(completedOrder && !cart ? "S8" : "S1", true);
        return;
    }

    selectedProduct = products.find(product => product.id === route.productId) || null;
    selectedSize = route.size || null;
    editingCart = Boolean(route.editingCart && cart);
    currentScreen = route.screen;

    if (["S2", "S3"].includes(currentScreen) && !selectedProduct) {
        currentScreen = "S1";
    }
    if (["S6", "S7"].includes(currentScreen) && !cart && completedOrder) {
        currentScreen = "S8";
    }

    // Restore the existing screen without pushing another history entry.
    // Preferences, shopping bag and delivery data retain their latest values.
    render();
    if (currentScreen !== route.screen) {
        history.replaceState(navigationState(), "");
    }
    window.scrollTo(0, 0);
});

function updateBagCount() {
    document.getElementById("bag-count").textContent =
        cart ? "1" : "0";
}


// ============================================
// 4. SHOPPING PROGRESS
// ============================================

function renderProgress() {
    const steps = [
        { label: "Browse", states: ["S1", "S2", "S3", "S4"] },
        { label: "Shopping Bag", states: ["S5"] },
        { label: "Checkout", states: ["S6"] },
        { label: "Review", states: ["S7"] },
        { label: "Confirmation", states: ["S8"] }
    ];

    const activeIndex = steps.findIndex(
        step => step.states.includes(currentScreen)
    );

    document.getElementById("progress-bar").innerHTML =
        steps.map((step, index) => `
            <div class="progress-step
                ${index === activeIndex ? "active" : ""}
                ${index < activeIndex ? "completed" : ""}"
                ${index === activeIndex
                    ? 'aria-current="step"' : ''}>

                ${index < activeIndex ? "✓" : index + 1}.
                ${step.label}

            </div>
        `).join("");
}


// ============================================
// 5. PRODUCT CARD
// ============================================

function productCard(product, alternative = false) {

    const preferredSize = preferences.size;

    const available =
        product.availableSizes.includes(preferredSize);

    return `
        <article class="product-card">

            <img
                src="${product.image}"
                alt="${product.name}"
            >

            <div class="product-card-content">

                <h3>${product.name}</h3>

                <p>
                    <span class="price">
                        ${money(product.price)}
                    </span>

                    <span class="original-price">
                        ${money(product.originalPrice)}
                    </span>
                </p>

                <p class="muted">
                    Color: ${product.color}
                </p>

                <p class="availability
                    ${!preferredSize || available ? "" : "unavailable"}">
                    
                    ${!preferredSize
                        ? `Available sizes: ${product.availableSizes.join(", ")}`
                        : available
                            ? `✓ ${preferredSize} available`
                            : `${preferredSize} sold out`}
                </p>
                
                ${alternative ? `
                    <p class="muted">
                        Final sale — restrictions apply
                    </p>
                ` : ""}
                <button
                    class="primary-button full-width"
                    onclick="${alternative
                        ? `selectAlternative(${product.id})`
                        : `openProduct(${product.id})`}">
                    ${alternative ? "Select This Dress" : "View Dress"}

                </button>

            </div>

        </article>
    `;
}


// ============================================
// 6. S1 — PRODUCT BROWSING
// ============================================


function renderBrowsing() {

    const filteredProducts = products.filter(product => {

        const tax =
            Math.round(product.price * taxRate * 100) / 100;

        const estimatedTotal =
            product.price + shippingCost + tax;

        const matchesStyle =
            preferences.style !== "Floral mini dress" ||
            product.floral;

        const matchesBudget =
            preferences.budget === null ||
            estimatedTotal <= preferences.budget;

        return matchesStyle && matchesBudget;
    });

    return `
        <h1>Find Your Perfect Mini Dress</h1>

        <p class="muted">
            Explore floral styles and occasion-ready dresses.
        </p>

        <form class="preferences-form"
              onsubmit="applyPreferences(event)">

            <h3>Shopping Preferences</h3>

            <p>
                Tell us what you're looking for.
            </p>

            <div class="preferences-grid">

                <div class="form-group">

                    <label for="preferred-size">
                        Preferred Size
                    </label>

                    <select id="preferred-size" required>

                        <option value="">Select size</option>

                        ${["XXS", "XS", "S", "M", "L"]
            .map(size => `
                                <option value="${size}"
                                    ${preferences.size === size
                    ? "selected" : ""}>
                                    ${size}
                                </option>
                            `).join("")}

                    </select>

                </div>

                <div class="form-group">

                    <label for="preferred-style">
                        Dress Style
                    </label>

                    <select id="preferred-style" required>

                        <option value="">Select style</option>

                        ${["Floral mini dress", "All mini dresses"]
            .map(style => `
                                <option value="${style}"
                                    ${preferences.style === style
                    ? "selected" : ""}>
                                    ${style}
                                </option>
                            `).join("")}

                    </select>

                </div>

                <div class="form-group">

                    <label for="preferred-budget">
                        Total Budget ($)
                    </label>

                    <input
                        type="number"
                        id="preferred-budget"
                        min="1"
                        step="0.01"
                        placeholder="Enter budget"
                        value="${preferences.budget ?? ""}"
                        required
                    >

                </div>

            </div>

            <div class="preference-actions">

                <button
                    type="submit"
                    class="primary-button">

                    Apply Preferences

                </button>

                <button
                    type="button"
                    class="secondary-button"
                    onclick="clearPreferences()">

                    Clear Preferences

                </button>

            </div>

        </form>

        ${preferences.size ? `

            <div class="preference-bar">

                <strong>✓ Preferences applied:</strong>

                <span>Size ${preferences.size}</span>

                <span>• ${preferences.style}</span>

                <span>${preferences.budget !== null
                    ? `• ${money(preferences.budget)} total budget`
                    : "• No budget specified"}</span>

            </div>

        ` : ""}

        <p class="muted">
            Showing ${filteredProducts.length} dresses
        </p>

        ${filteredProducts.length ? `

            <div class="product-grid">

                ${filteredProducts.map(product =>
                        productCard(product)).join("")}

            </div>

        ` : `

            <div class="recovery-box">

                <h3>No matching dresses found.</h3>

                <p>
                    Try adjusting your style or budget preferences.
                </p>

                <button class="secondary-button"
                    onclick="clearPreferences()">

                    View All Dresses

                </button>

            </div>

        `}
    `;
}


function applyPreferences(event) {

    event.preventDefault();

    preferences.size =
        document.getElementById("preferred-size").value;

    preferences.style =
        document.getElementById("preferred-style").value;

    preferences.budget =
        Number(document.getElementById("preferred-budget").value);

    render();
}


function clearPreferences() {

    preferences.size = "";
    preferences.style = "";
    preferences.budget = null;

    render();
}


function openProduct(id) {
    selectedProduct = products.find(
        product => product.id === id
    );

    selectedSize = null;
    navigate("S2");
}


// ============================================
// 7. S2 AND S3 — PRODUCT DETAILS
// ============================================

function renderFinalSale() {
    return `
        <div class="final-sale">

            <strong>ⓘ Final-sale item</strong>

            Return and exchange restrictions apply.

            <details>
                <summary>View final-sale policy</summary>

                <p>
                    For this simulated shopping experience,
                    final-sale items cannot be returned or
                    exchanged. Review your size and product
                    selection carefully before confirming.
                </p>

                <small>
                    Prototype policy for demonstration only.
                </small>
            </details>

        </div>
    `;
}

function renderProductDetails() {

    const product = selectedProduct;

    if (!product) {
        return renderBrowsing();
    }

    const unavailable =
        selectedSize &&
        !product.availableSizes.includes(selectedSize);

    return `
        <button class="back-button"
            onclick="navigate('S1')">
            ← Back to dresses
        </button>

        <div class="product-detail">

            <img
                class="product-detail-image"
                src="${product.image}"
                alt="${product.name}"
            >

            <div class="product-info">

                <h1>${product.name}</h1>

                <p>
                    <span class="price">
                        ${money(product.price)}
                    </span>

                    <span class="original-price">
                        ${money(product.originalPrice)}
                    </span>
                </p>

                <p>${product.description}</p>

                <p>
                    <strong>Color:</strong>
                    ${product.color}
                </p>

                <p>
                    <strong>
                        Size: ${selectedSize || "Select your size"}
                    </strong>
                </p>

                <div class="size-options">

                    ${product.sizes.map(size => {

                        const available =
                            product.availableSizes.includes(size);

                        return `
                            <button
                                class="size-button
                                    ${selectedSize === size
                                        ? "selected" : ""}
                                    ${available
                                        ? "" : "sold-out"}"

                                aria-pressed="${selectedSize === size}"

                                onclick="chooseSize('${size}')">

                                ${size}

                                <span class="size-status">
                                    ${available
                                        ? "Available"
                                        : "Sold out"}
                                </span>

                            </button>
                        `;

                    }).join("")}

                </div>

                ${unavailable ? `

                    <div class="recovery-box">

                        <h3>
                            Size ${selectedSize} is currently
                            sold out.
                        </h3>

                        <p>
                            You can still find similar floral
                            dresses within your budget.
                        </p>

                        <button
                            class="primary-button full-width"
                            onclick="findAlternatives()">

                            Find Similar Dresses in
                            ${selectedSize}

                        </button>

                        <p class="muted">
                            Your style, preferred size,
                            and budget will be preserved.
                        </p>

                    </div>

                ` : ""}

                ${renderFinalSale()}

                <button
                    class="primary-button full-width"
                    onclick="addToBag()"

                    ${!selectedSize || unavailable
                        ? "disabled" : ""}>

                    ${unavailable
                        ? "SOLD OUT"
                        : editingCart
                            ? "UPDATE SHOPPING BAG"
                            : "ADD TO BAG"}

                </button>

                ${editingCart ? `
                    <button class="back-button"
                        onclick="cancelEdit()">
                        Cancel changes
                    </button>
                ` : ""}

            </div>

        </div>
    `;
}

function chooseSize(size) {

    selectedSize = size;

    // S2 and S3 are conditions of the same product page, not separate
    // pages: Back should return to browsing rather than undo a size click.
    currentScreen = selectedProduct.availableSizes.includes(size) ? "S2" : "S3";
    render();
    history.replaceState(navigationState(), "");
}


// ============================================
// 8. S4 — ALTERNATIVE SELECTION
// ============================================

function findAlternatives() {

    if (selectedSize) {
        preferences.size = selectedSize;
    }

    if (!preferences.style) {
        preferences.style = selectedProduct.floral
            ? "Floral mini dress"
            : "All mini dresses";
    }

    navigate("S4");
}

function renderAlternatives() {

    const alternatives = products.filter(product => {

        const tax =
            Math.round(product.price * taxRate * 100) / 100;

        const estimatedTotal =
            product.price + shippingCost + tax;

        return (
            (preferences.style !== "Floral mini dress" ||
                product.floral) &&

            product.availableSizes.includes(preferences.size) &&

            (preferences.budget === null ||
                estimatedTotal <= preferences.budget)
        );
    });

    return `
        <button class="back-button"
            onclick="${editingCart
                ? "cancelEdit()"
                : "navigate('S1')"}">
            ← ${editingCart
                ? "Cancel changes"
                : "Back to dresses"}
        </button>

        <h1>Similar Dresses for You</h1>

        <p>
            Explore dresses available in your preferred size and matching your shopping preferences.
        </p>

        <div class="preference-bar">

            <strong>✓ Your preferences are preserved</strong>

            <span>Size ${preferences.size}</span>
            <span>• ${preferences.style}</span>
            <span>
                ${preferences.budget !== null
                    ? `• ${money(preferences.budget)} total budget`
                    : "• No budget specified"}
            </span>

        </div>

        ${alternatives.length ? `

            <div class="product-grid">

                ${alternatives.map(product =>
                    productCard(product, true)).join("")}

            </div>

        ` : `

            <div class="recovery-box">

                <h3>No matching dresses available.</h3>

                <p>
                    Try another product or size from the
                    dress collection.
                </p>

                <button class="secondary-button"
                    onclick="navigate('S1')">
                    Browse All Dresses
                </button>

            </div>

        `}
    `;
}

function selectAlternative(id) {

    selectedProduct = products.find(
        product => product.id === id
    );

    selectedSize = preferences.size;

    navigate("S2");
}


// ============================================
// 9. SHOPPING BAG FUNCTIONS
// ============================================

function addToBag() {

    if (!selectedProduct || !selectedSize) {
        return;
    }

    if (!selectedProduct.availableSizes.includes(selectedSize)) {
        return;
    }

    cart = {
        product: selectedProduct,
        size: selectedSize,
        quantity: 1
    };

    editingCart = false;

    updateBagCount();
    navigate("S5");
}

function changeDress() {
    editingCart = true;
    navigate("S4");
}

function cancelEdit() {
    editingCart = false;
    navigate("S5");
}

function removeItem() {
    cart = null;
    editingCart = false;
    updateBagCount();
    navigate("S5");
}


// ============================================
// 10. REUSABLE PRICE SUMMARY
// ============================================

function renderPriceSummary(final = false) {

    const totals = calculateTotal();

    return `
        <aside class="order-summary">

            <h2>Order Summary</h2>

            <div class="price-row">
                <strong>Item subtotal</strong>
                <strong>${money(totals.subtotal)}</strong>
            </div>

            <div class="price-row muted">

                <span>Original price</span>

                <span style="text-decoration: line-through">
                    ${money(cart.product.originalPrice)}
                </span>

            </div>

            <div class="price-row savings">
                <span>You saved</span>
                <span>${money(totals.savings)}</span>
            </div>

            ${final ? `

                <div class="price-row">
                    <span>Shipping</span>
                    <span>${money(totals.shipping)}</span>
                </div>

                <div class="price-row">
                    <span>Simulated tax</span>
                    <span>${money(totals.tax)}</span>
                </div>

            ` : `

                <div class="price-row">
                    <span>Shipping & taxes</span>
                    <span class="muted">
                        Calculated at checkout
                    </span>
                </div>

            `}

            <div class="total-row">

                <span>
                    ${final ? "Order Total" : "Estimated Total"}
                </span>

                <span>
                    ${money(final
                        ? totals.total
                        : totals.subtotal)}
                </span>

            </div>

            ${final ? `

                <p class="availability">
                    ${preferences.budget === null
                        ? "No shopping budget specified"
                        : totals.total <= preferences.budget
                            ? `✓ Within your ${money(preferences.budget)} budget`
                            : "Exceeds your shopping budget"}
                </p>

            ` : `

                <p class="muted">
                    Before shipping and taxes
                </p>

            `}

            ${currentScreen === "S5" ? `

                <button class="primary-button full-width"
                    onclick="navigate('S6')">

                    CONTINUE TO CHECKOUT

                </button>

            ` : ""}

        </aside>
    `;
}


// ============================================
// 11. S5 — SHOPPING BAG
// ============================================

function renderBag() {

    if (!cart) {
        return `
            <h1>Your Shopping Bag</h1>

            <p>Your shopping bag is currently empty.</p>

            <button class="primary-button"
                onclick="navigate('S1')">
                Continue Shopping
            </button>
        `;
    }

    return `
        <h1>Your Shopping Bag (1 Item)</h1>

        <div class="shopping-layout">

            <section>

                <div class="bag-item">

                    <img
                        src="${cart.product.image}"
                        alt="${cart.product.name}"
                    >

                    <div class="bag-item-info">

                        <h2>${cart.product.name}</h2>

                        <p>Color: ${cart.product.color}</p>

                        <p>
                            <strong>Selected size:</strong>
                            ${cart.size}
                        </p>

                        <p>Quantity: 1</p>

                        <p class="price">
                            ${money(cart.product.price)}
                        </p>

                        ${renderFinalSale()}

                        <button
                            class="edit-button"
                            onclick="changeDress()">
                            Change Selected Dress
                        </button>

                        &nbsp; | &nbsp;

                        <button
                            class="edit-button"
                            onclick="removeItem()">
                            Remove
                        </button>

                    </div>

                </div>

                <button class="secondary-button"
                    onclick="navigate('S1')">

                    Continue Shopping

                </button>

            </section>

            ${renderPriceSummary(false)}

        </div>
    `;
}


// ============================================
// 12. S6 — SIMULATED CHECKOUT
// ============================================

function renderCheckout() {

    return `
        <button class="back-button"
            onclick="navigate('S5')">
            ← Back to shopping bag
        </button>

        <h1>Checkout</h1>

        <div class="simulation-notice">

            This is an educational simulation.
            Please use fictional customer information.
            No real payment information is required.

        </div>

        <div class="shopping-layout">

            <form
                id="checkout-form"
                class="checkout-form"
                onsubmit="saveCheckout(event)">

                <h2>Delivery Information</h2>

                <button
                    type="button"
                    class="secondary-button"
                    onclick="fillDemoDetails()">

                    Use Demo Information

                </button>

                <br><br>

                ${checkoutField("Full Name", "fullName")}

                ${checkoutField("Email Address", "email", "email")}

                ${checkoutField("Street Address", "address")}

                <div class="form-row">

                    ${checkoutField("City", "city")}

                    ${checkoutField("State", "state")}

                </div>

                ${checkoutField("ZIP Code", "zip")}

                <h2>Payment Method</h2>

                <div class="simulation-notice">

                    Demo card ending in 4242<br>
                    No payment will be processed.

                </div>

                <button
                    type="submit"
                    class="primary-button full-width">

                    CONTINUE TO ORDER REVIEW

                </button>

            </form>

            ${renderPriceSummary(true)}

        </div>
    `;
}

function checkoutField(label, name, type = "text") {

    return `
        <div class="form-group">

            <label for="${name}">
                ${label}
            </label>

            <input
                type="${type}"
                id="${name}"
                name="${name}"
                value="${escapeHTML(checkoutData[name])}"
                oninput="checkoutData['${name}'] = this.value"
                required
            >

        </div>
    `;
}

function fillDemoDetails() {

    checkoutData = {
        fullName: "Alex Taylor",
        email: "alex@example.com",
        address: "123 Demo Street",
        city: "Tempe",
        state: "AZ",
        zip: "85281",
        payment: "Demo card"
    };

    render();
}

function saveCheckout(event) {

    event.preventDefault();

    const formData = new FormData(event.target);

    checkoutData = {
        ...checkoutData,
        ...Object.fromEntries(formData.entries())
    };

    navigate("S7");
}


// ============================================
// 13. S7 — ORDER REVIEW
// ============================================

function renderOrderReview() {

    return `
        <h1>Review Your Order</h1>

        <p class="muted">
            Verify your selections and delivery details
            before confirming your simulated purchase.
        </p>

        <div class="shopping-layout">

            <section>

                <div class="review-section">

                    <div class="review-heading">

                        <h2>Selected Product</h2>

                        <button
                            class="edit-button"
                            onclick="navigate('S5')">

                            Edit Bag

                        </button>

                    </div>

                    <div class="bag-item">

                        <img
                            src="${cart.product.image}"
                            alt="${cart.product.name}"
                        >

                        <div>

                            <h3>${cart.product.name}</h3>

                            <p>Size: ${cart.size}</p>

                            <p>
                                Color: ${cart.product.color}
                            </p>

                            <p>Quantity: 1</p>

                            <strong>
                                ${money(cart.product.price)}
                            </strong>

                        </div>

                    </div>

                    ${renderFinalSale()}

                </div>

                <div class="review-section">

                    <div class="review-heading">

                        <h2>Delivery Information</h2>

                        <button
                            class="edit-button"
                            onclick="navigate('S6')">

                            Edit Details

                        </button>

                    </div>

                    <p>${escapeHTML(checkoutData.fullName)}</p>

                    <p>${escapeHTML(checkoutData.email)}</p>

                    <p>${escapeHTML(checkoutData.address)}</p>

                    <p>
                        ${escapeHTML(checkoutData.city)},
                        ${escapeHTML(checkoutData.state)}
                        ${escapeHTML(checkoutData.zip)}
                    </p>

                </div>

                <div class="review-section">

                    <h2>Payment Method</h2>

                    <p>Demo card ending in 4242</p>

                    <p class="muted">
                        No real payment will be processed.
                    </p>

                </div>

            </section>

            <section>

                ${renderPriceSummary(true)}

                <br>

                <button
                    class="primary-button full-width"
                    onclick="placeOrder()">

                    PLACE SIMULATED ORDER

                </button>

            </section>

        </div>
    `;
}


// ============================================
// 14. S8 — ORDER CONFIRMATION
// ============================================

function placeOrder() {

    if (!cart || currentScreen !== "S7") {
        return;
    }

    completedOrder = {
        orderNumber: "WDS-DEMO-1001",
        product: cart.product,
        size: cart.size,
        total: calculateTotal().total,
        customer: { ...checkoutData }
    };

    cart = null;
    editingCart = false;
    historySession = `${Date.now()}-${Math.random()}`;

    updateBagCount();
    navigate("S8");
}

function renderConfirmation() {

    return `
        <div class="confirmation">

            <div class="confirmation-icon">
                ✓
            </div>

            <h1>Order Confirmed!</h1>

            <p>
                Thank you,
                ${escapeHTML(completedOrder.customer.fullName)}.
                Your simulated order was successfully placed.
            </p>

            <p>
                <strong>Order number:</strong>
                ${completedOrder.orderNumber}
            </p>

            <div class="review-section">

                <h3>${completedOrder.product.name}</h3>

                <p>Size: ${completedOrder.size}</p>

                <p>
                    Color: ${completedOrder.product.color}
                </p>

                <p>
                    <strong>Total:</strong>
                    ${money(completedOrder.total)}
                </p>

            </div>

            <div class="simulation-notice">

                Simulation complete.
                No payment was processed and no products
                will be shipped.

            </div>

            <button
                class="primary-button"
                onclick="resetPrototype()">

                Start New Shopping Session

            </button>

        </div>
    `;
}


// ============================================
// 15. RESET PROTOTYPE
// ============================================

function resetPrototype() {

    // Invalidate older history entries so Back cannot restore a previous session.
    historySession = `${Date.now()}-${Math.random()}`;
    currentScreen = "S1";
    selectedProduct = null;
    selectedSize = null;
    cart = null;
    editingCart = false;
    completedOrder = null;

    preferences.size = "";
    preferences.style = "";
    preferences.budget = null;

    checkoutData = {
        fullName: "",
        email: "",
        address: "",
        city: "",
        state: "",
        zip: "",
        payment: "Demo card"
    };

    updateBagCount();

    navigate("S1", true);
}


// ============================================
// 16. MAIN RENDER FUNCTION
// ============================================

function render() {

    if (["S6", "S7"].includes(currentScreen) && !cart) {
        currentScreen = "S5";
    }

    if (currentScreen === "S8" && !completedOrder) {
        currentScreen = "S1";
    }

    renderProgress();
    updateBagCount();

    switch (currentScreen) {

        case "S1":
            app.innerHTML = renderBrowsing();
            break;

        case "S2":
        case "S3":
            app.innerHTML = renderProductDetails();
            break;

        case "S4":
            app.innerHTML = renderAlternatives();
            break;

        case "S5":
            app.innerHTML = renderBag();
            break;

        case "S6":
            app.innerHTML = renderCheckout();
            break;

        case "S7":
            app.innerHTML = renderOrderReview();
            break;

        case "S8":
            app.innerHTML = renderConfirmation();
            break;

        default:
            app.innerHTML = renderBrowsing();
    }
}


// ============================================
// 17. NAVIGATION EVENT LISTENERS
// ============================================

document.getElementById("home-link")
    .addEventListener("click", event => {
        event.preventDefault();
        editingCart = false;
        navigate("S1");
    });

document.getElementById("browse-button")
    .addEventListener("click", () => {
        editingCart = false;
        navigate("S1");
    });

document.getElementById("bag-button")
    .addEventListener("click", () => {
        editingCart = false;
        navigate("S5");
    });

document.getElementById("reset-button")
    .addEventListener("click", resetPrototype);


// ============================================
// 18. START APPLICATION
// ============================================

render();
history.replaceState(navigationState(), "");

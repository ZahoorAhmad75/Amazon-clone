/* =====================================================================
   Amazon Clone - all the JavaScript logic
   ---------------------------------------------------------------------
   What this file does (in order):
     1.  Small helper functions
     2.  Toast message (small message at the bottom of the screen)
     3.  Opening / closing pop-ups, side menu and cart drawer
     4.  "Deliver to" location picker
     5.  Sign in / sign out + account dropdown
     6.  Search and category filter
     7.  Cart (add, change quantity, remove, clear)
     8.  Other buttons (top panel, footer, Back to Top, Returns)
   Note: this is a front-end demo. There is no server, so sign in and
   cart only live in the browser (localStorage).
   ===================================================================== */


/* ---------- 1. Helper functions ---------- */

// Shortcuts for finding elements: $("#id") finds one, $$(".class") finds all
const $  = (selector, parent = document) => parent.querySelector(selector);
const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];

// Save a value in the browser so it is still there after a page refresh.
// try/catch is used because some browsers block storage; the site still works then.
function save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* ignore */ }
}

// Read a saved value. If nothing is saved (or storage is blocked) return the fallback.
function load(key, fallback) {
    try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
        return fallback;
    }
}


/* ---------- 2. Toast message ---------- */

const toastBox = $("#toast");
let toastTimer = null;   // remembers the running timer so messages don't overlap

// Show a short message for 2.2 seconds
function showToast(message) {
    toastBox.textContent = message;
    toastBox.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastBox.classList.remove("show"), 2200);
}


/* ---------- 3. Pop-ups, side menu and cart drawer ---------- */

const overlay = $("#overlay");   // the dark background behind pop-ups

// Open one pop-up (modal or drawer) by its id. Only one is open at a time.
function openPopup(id) {
    closeAllPopups();
    $("#" + id).classList.add("show");
    overlay.classList.add("show");
}

// Close everything that is open
function closeAllPopups() {
    $$(".modal.show, .drawer.show").forEach(el => el.classList.remove("show"));
    overlay.classList.remove("show");
}

// Clicking the dark background, or any button marked data-close, closes the pop-up
overlay.addEventListener("click", closeAllPopups);
$$("[data-close]").forEach(btn => btn.addEventListener("click", closeAllPopups));

// Pressing the Escape key closes the pop-up too
document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeAllPopups();
});

// Lets keyboard users press Enter or Space on elements that act like buttons
function makeClickable(element, handler) {
    element.addEventListener("click", handler);
    element.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            handler(event);
        }
    });
}


/* ---------- 4. "Deliver to" location picker ---------- */

const addressText   = $(".address-sec");
const countrySelect = $("#country-select");

// Restore the last chosen country (default is Pakistan)
const savedCountry = load("country", "Pakistan");
addressText.textContent = savedCountry;
countrySelect.value = savedCountry;

// Click "Deliver to" -> open the location pop-up
makeClickable($("#nav-address"), () => {
    countrySelect.value = addressText.textContent.trim();
    openPopup("location-modal");
});

// "Done" button -> show the chosen country in the header and remember it
$("#location-done").addEventListener("click", () => {
    addressText.textContent = countrySelect.value;
    save("country", countrySelect.value);
    closeAllPopups();
    showToast("Delivery location set to " + countrySelect.value);
});


/* ---------- 5. Sign in / sign out + account dropdown ---------- */

const helloText    = $("#hello-text");
const sideHello    = $("#side-hello");
const accountMenu  = $("#nav-signin");
const accountBtn   = $("#account-main-btn");
let   user         = load("user", null);   // null = nobody is signed in

// Update every place that shows the user's name or the Sign in / Sign out label
function renderUser() {
    if (user) {
        helloText.textContent = "Hello, " + user.name;
        sideHello.textContent = "Hello, " + user.name;
        accountBtn.textContent = "Sign out";
    } else {
        helloText.textContent = "Hello, sign in";
        sideHello.textContent = "Hello, sign in";
        accountBtn.textContent = "Sign in";
    }
}
renderUser();

// On touch screens there is no hover, so tapping the box opens/closes the dropdown
accountMenu.addEventListener("click", (event) => {
    if (!event.target.closest(".account-menu")) {
        accountMenu.classList.toggle("open");
    }
});

// Tapping anywhere else closes the dropdown
document.addEventListener("click", (event) => {
    if (!event.target.closest("#nav-signin")) accountMenu.classList.remove("open");
});

// Big yellow button inside the dropdown: Sign in (if signed out) or Sign out
accountBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    accountMenu.classList.remove("open");
    if (user) {
        user = null;
        save("user", null);
        renderUser();
        showToast("You have been signed out");
    } else {
        $("#signin-error").textContent = "";
        openPopup("signin-modal");
    }
});

// Items in the dropdown list (Your Account, Your Orders, ...)
$$(".account-menu li").forEach(item => {
    item.addEventListener("click", (event) => {
        event.stopPropagation();
        showToast(item.dataset.toast + " is not available in this demo");
    });
});

// Sign in form: check the email and password, then "sign in"
$("#signin-submit").addEventListener("click", () => {
    const email    = $("#email-input").value.trim();
    const password = $("#password-input").value;
    const emailOk  = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);   // simple email pattern

    if (!emailOk) {
        $("#signin-error").textContent = "Please enter a valid email address.";
        return;
    }
    if (password.length < 6) {
        $("#signin-error").textContent = "Password must be at least 6 characters.";
        return;
    }

    // The name shown in the header is the part of the email before "@"
    user = { name: email.split("@")[0], email: email };
    save("user", user);
    renderUser();
    $("#email-input").value = "";
    $("#password-input").value = "";
    closeAllPopups();
    showToast("Welcome, " + user.name + "!");
});

// Pressing Enter inside the sign in form submits it
$("#signin-modal").addEventListener("keydown", (event) => {
    if (event.key === "Enter") $("#signin-submit").click();
});

// "Returns & Orders" button
makeClickable($("#nav-return"), () => {
    if (user) {
        showToast("You have no orders yet");
    } else {
        $("#signin-error").textContent = "";
        openPopup("signin-modal");
        showToast("Please sign in to see your orders");
    }
});


/* ---------- 6. Search and category filter ---------- */

const searchInput  = $("#search-input");
const searchSelect = $(".search-select");
const searchStatus = $("#search-status");
const allBoxes     = $$(".box");            // the 8 product boxes

// Show only the boxes that match the typed text AND the chosen category.
// When "scroll" is true the page jumps down to the results.
function applyFilter(scroll = false) {
    const text     = searchInput.value.trim().toLowerCase();
    const category = searchSelect.value;     // "all" or a category key like "pets"
    let visible    = 0;

    allBoxes.forEach(box => {
        const title     = $("h2", box).textContent.toLowerCase();
        const textMatch = text === "" || title.includes(text) || box.dataset.cat.includes(text);
        const catMatch  = category === "all" || box.dataset.cat === category;
        const show      = textMatch && catMatch;
        box.style.display = show ? "" : "none";
        if (show) visible++;
    });

    // Message above the boxes: "3 results ..." or "No results ..."
    const filtering = text !== "" || category !== "all";
    if (filtering) {
        const label = text !== "" ? ' for "' + searchInput.value.trim() + '"' : "";
        searchStatus.hidden = false;
        searchStatus.innerHTML = (visible === 0 ? "No results found" : visible + " result" + (visible > 1 ? "s" : "")) +
            label + ' <button id="show-all-btn">Show all</button>';
        $("#show-all-btn").addEventListener("click", clearFilter);
    } else {
        searchStatus.hidden = true;
    }

    if (scroll) $(".shop-section").scrollIntoView({ behavior: "smooth", block: "start" });
}

// Reset search text and category, show every box again
function clearFilter() {
    searchInput.value = "";
    searchSelect.value = "all";
    applyFilter();
}

// Search icon click, Enter key in the box, or changing the category all run the filter
makeClickable($("#search-btn"), () => applyFilter(true));
searchInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") applyFilter(true);
});
searchSelect.addEventListener("change", () => applyFilter(true));

// Side menu ("All" button): open it, and clicking a category filters the products
makeClickable($("#menu-btn"), () => openPopup("side-menu"));
$$("#side-menu .cat-list li").forEach(item => {
    item.addEventListener("click", () => {
        searchInput.value = "";
        searchSelect.value = item.dataset.cat;
        closeAllPopups();
        applyFilter(true);
    });
});

// "See more" under a product box shows only that category
$$(".see-more").forEach(link => {
    link.addEventListener("click", () => {
        searchInput.value = "";
        searchSelect.value = link.closest(".box").dataset.cat;
        applyFilter(true);
    });
});

// "Shop deals in Electronics" shows the Electronics category
makeClickable($("#deals-link"), () => {
    searchInput.value = "";
    searchSelect.value = "electronics";
    applyFilter(true);
});


/* ---------- 7. Cart ---------- */

// The cart is an object: { "Product name": quantity }
let cart = load("cart", {});

const cartCount = $("#cart-count");
const cartList  = $("#cart-list");

// Redraw the cart badge in the header and the list inside the cart drawer
function renderCart() {
    const names = Object.keys(cart);
    const total = names.reduce((sum, name) => sum + cart[name], 0);
    cartCount.textContent = total;

    if (names.length === 0) {
        cartList.innerHTML = '<li class="cart-empty">Your cart is empty.</li>';
    } else {
        cartList.innerHTML = names.map(name =>
            '<li class="cart-item" data-name="' + name + '">' +
                '<span>' + name + '</span>' +
                '<span class="qty"><button data-action="minus" aria-label="Less">-</button>' +
                '<span>' + cart[name] + '</span>' +
                '<button data-action="plus" aria-label="More">+</button></span>' +
                '<button class="remove" data-action="remove">Remove</button>' +
            '</li>'
        ).join("");
    }
    save("cart", cart);
}
renderCart();

// "Add to Cart" button inside each product box
$$(".add-cart-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        const name = $("h2", btn.closest(".box")).textContent;
        cart[name] = (cart[name] || 0) + 1;
        renderCart();
        showToast(name + " added to cart");
    });
});

// One listener handles all the +, -, Remove buttons inside the cart list
cartList.addEventListener("click", (event) => {
    const action = event.target.dataset.action;
    if (!action) return;
    const name = event.target.closest(".cart-item").dataset.name;

    if (action === "plus")   cart[name]++;
    if (action === "minus")  cart[name]--;
    if (action === "remove" || cart[name] <= 0) delete cart[name];
    renderCart();
});

// Header "Cart" button opens the drawer
makeClickable($("#nav-cart"), () => openPopup("cart-panel"));

$("#clear-cart-btn").addEventListener("click", () => {
    cart = {};
    renderCart();
    showToast("Cart cleared");
});

$("#checkout-btn").addEventListener("click", () => {
    if (Object.keys(cart).length === 0) {
        showToast("Your cart is empty");
    } else {
        showToast("Checkout is not available in this demo");
    }
});


/* ---------- 8. Other buttons ---------- */

// Top blue panel (Today's Deals, Customer Service, ...) - pages do not exist in this demo
$$(".panel-ops p").forEach(item => {
    item.addEventListener("click", () => showToast(item.textContent + " page is not available in this demo"));
});

// Footer links
$$(".foot-panel2 a, .pages a").forEach(link => {
    link.addEventListener("click", () => showToast(link.textContent + " page is not available in this demo"));
});

// "Back to Top" bar in the footer scrolls smoothly to the top
makeClickable($("#back-to-top"), () => window.scrollTo({ top: 0, behavior: "smooth" }));

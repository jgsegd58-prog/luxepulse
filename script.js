"use strict";

const WHATSAPP_NUMBER = "916359442679";
const UPI_ID = "6359442679@paytm";
const MERCHANT_NAME = "ShopLuxepulse";
const ADMIN_PIN = "1234";

const RAW_RAZORPAY_KEY_ID = "Rzp_live_U9TD4SegKwxCcY";
const RAZORPAY_KEY_ID = RAW_RAZORPAY_KEY_ID.trim().replace(/^Rzp_live_/i, "rzp_live_");

const SUPABASE_URL = "https://ripucedednrgglbrozcx.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_IuOptncQzA6UzGE0MO-rQg_MBq2RLaE";

const COUPONS = {
  LUXE10: { type: "percent", value: 10, label: "10% OFF" },
  FIRST100: { type: "flat", value: 100, label: "₹100 OFF" }
};

const supabaseClient =
  window.supabase &&
  SUPABASE_URL.startsWith("http") &&
  !SUPABASE_ANON_KEY.includes("PASTE_YOUR")
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null;

const FALLBACK_PRODUCTS = [
  {id:1,name:"Classic Luxury Watch",category:"Watches",price:2499,compare_price:3499,image:"w1.jpg"},
  {id:2,name:"Premium Chronograph Watch",category:"Watches",price:3299,compare_price:4499,image:"w2.jpg"},
  {id:3,name:"Minimal Steel Watch",category:"Watches",price:1999,compare_price:2799,image:"w3.jpg"},
  {id:4,name:"Elegant Gold Watch",category:"Watches",price:2799,compare_price:3899,image:"w4.jpg"},
  {id:5,name:"Sport Edition Watch",category:"Watches",price:2299,compare_price:3199,image:"w5.jpg"},
  {id:6,name:"Everyday Classic Watch",category:"Watches",price:1899,compare_price:2599,image:"w6.jpg"},
  {id:7,name:"Premium Dial Watch",category:"Watches",price:3599,compare_price:4899,image:"w7.jpg"},
  {id:8,name:"Elegant Fashion Dress",category:"Dresses",price:1499,compare_price:2199,image:"d1.jpg"},
  {id:9,name:"Modern Casual Dress",category:"Dresses",price:1299,compare_price:1899,image:"d2.jpg"},
  {id:10,name:"Premium Party Dress",category:"Dresses",price:2199,compare_price:3199,image:"d3.jpg"},
  {id:11,name:"Classic Everyday Dress",category:"Dresses",price:1199,compare_price:1699,image:"d4.jpg"},
  {id:12,name:"Stylish Summer Dress",category:"Dresses",price:1399,compare_price:1999,image:"d5.jpg"},
  {id:13,name:"Designer Look Dress",category:"Dresses",price:1899,compare_price:2699,image:"d6.jpg"},
  {id:14,name:"Urban Street Sneakers",category:"Shoes",price:1999,compare_price:2899,image:"j1.jpg"},
  {id:15,name:"Classic Everyday Shoes",category:"Shoes",price:1599,compare_price:2299,image:"j2.jpg"},
  {id:16,name:"Premium Casual Sneakers",category:"Shoes",price:2499,compare_price:3499,image:"j3.jpg"},
  {id:17,name:"Sport Style Shoes",category:"Shoes",price:1799,compare_price:2499,image:"j4.jpg"},
  {id:18,name:"Modern Fashion Shoes",category:"Shoes",price:2299,compare_price:3199,image:"j5.jpg"},
  {id:19,name:"Premium Everyday Bag",category:"Bags",price:1699,compare_price:2399,image:"b1.jpg"},
  {id:20,name:"Elegant Handbag",category:"Bags",price:2199,compare_price:3099,image:"b2.jpg"},
  {id:21,name:"Classic Shoulder Bag",category:"Bags",price:1499,compare_price:2199,image:"b3.jpg"},
  {id:22,name:"Modern Travel Bag",category:"Bags",price:1899,compare_price:2699,image:"b4.jpg"},
  {id:23,name:"Stylish Mini Bag",category:"Bags",price:1299,compare_price:1899,image:"b5.jpg"},
  {id:24,name:"Premium Fashion Bag",category:"Bags",price:2399,compare_price:3399,image:"b6.jpg"},
  {id:25,name:"Classic Everyday Cap",category:"Caps",price:499,compare_price:799,image:"c1.jpg"},
  {id:26,name:"Urban Street Cap",category:"Caps",price:599,compare_price:899,image:"c2.jpg"},
  {id:27,name:"Premium Logo Cap",category:"Caps",price:699,compare_price:999,image:"c3.jpg"},
  {id:28,name:"Sport Edition Cap",category:"Caps",price:549,compare_price:849,image:"c4.jpg"},
  {id:29,name:"Minimal Style Cap",category:"Caps",price:449,compare_price:699,image:"c5.jpg"},
  {id:30,name:"Fashion Baseball Cap",category:"Caps",price:649,compare_price:949,image:"c6.jpg"}
];

let products = [...FALLBACK_PRODUCTS];
let isAdminUnlocked = false;
let editingProductId = null;

function readStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch (error) {
    console.warn("Storage read error:", key, error);
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.warn("Storage write error:", key, error);
    showToast("Storage unavailable. Please check browser settings.");
    return false;
  }
}

let cart = readStorage("lp_cart", []);
let wishlist = readStorage("lp_wishlist", []);
let orderRequests = readStorage("lp_order_requests", []);
let recentlyViewed = readStorage("lp_recently_viewed", []);
let appliedCouponCode = readStorage("lp_coupon", "");
let userProfile = readStorage("lp_user_profile", null);
let pendingOtpEmail = "";
let pendingCheckoutAfterGate = false;

if (!Array.isArray(cart)) cart = [];
if (!Array.isArray(wishlist)) wishlist = [];
if (!Array.isArray(orderRequests)) orderRequests = [];
if (!Array.isArray(recentlyViewed)) recentlyViewed = [];

let currentCategory = "All";
let currentSearch = "";
let activeProduct = null;
let detailCategoryItems = [];
let detailIndex = 0;
let isDetailZoomed = false;
let touchStartX = 0;
let toastTimeout;

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[char]);
}

function money(amount) {
  return "₹" + Number(amount || 0).toLocaleString("en-IN");
}

function getComparePrice(product) {
  const rawCompare = Number(product.compare_price ?? product.comparePrice ?? 0);
  if (rawCompare > Number(product.price || 0)) return rawCompare;
  return Math.round(Number(product.price || 0) * 1.35);
}

function getProduct(id) {
  return products.find(product => Number(product.id) === Number(id));
}

function showToast(message) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = String(message || "").slice(0, 180);
  toast.classList.remove("hidden");
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.add("hidden"), 3000);
}

function copyTextSafe(text) {
  if (!text) return;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).catch(() => {});
  }
}

function isWebViewOrPreview() {
  const ua = navigator.userAgent || "";
  return /\bwv\b|Android.*Version\/[\d.]+.*Chrome\/[\d.]+ Mobile/i.test(ua) &&
    !/Version\/[\d.]+.*Chrome\/[\d.]+ Mobile Safari/i.test(ua);
}

function clearFieldError(el) { if (el) el.classList.remove("field-error"); }
function clearAllCheckoutErrors() {
  ["customerName", "customerPhone", "customerAddress"].forEach(id => document.getElementById(id)?.classList.remove("field-error"));
}
function saveCart() { writeStorage("lp_cart", cart); updateCounts(); }
function saveWishlist() { writeStorage("lp_wishlist", wishlist); updateCounts(); }

/* --- Theme (Dark / Light) & Splash Screen --- */
function applyTheme(theme) {
  const mode = theme === "light" ? "light" : "dark";
  document.documentElement.dataset.theme = mode;
  document.body?.classList.toggle("light-theme", mode === "light");
  try { localStorage.setItem("lp_theme", mode); } catch (_) {}
  const btn = document.getElementById("themeToggleBtn");
  if (btn) btn.textContent = mode === "dark" ? "☀️ Light" : "🌙 Dark";
}

function toggleTheme() {
  const current = document.documentElement.dataset.theme || "dark";
  applyTheme(current === "dark" ? "light" : "dark");
}

function dismissSplashScreen() {
  const splash = document.getElementById("splashScreen");
  if (!splash || splash.dataset.dismissed === "1") return;
  splash.dataset.dismissed = "1";
  splash.classList.add("splash-hide");
  setTimeout(() => splash.classList.add("hidden"), 450);
}

function initSplashScreen() {
  const splash = document.getElementById("splashScreen");
  if (!splash) return;
  splash.addEventListener("click", dismissSplashScreen);
  setTimeout(dismissSplashScreen, 1800);
}

function getInitials(nameOrEmail) {
  const clean = String(nameOrEmail || "U").trim();
  return (clean[0] || "U").toUpperCase();
}
function isUserAuthenticated() { return Boolean(userProfile && userProfile.email && userProfile.verified === true); }
function isProfileComplete() {
  if (!isUserAuthenticated()) return false;
  const addr = userProfile.addressBook || {};
  const name = (addr.name || userProfile.name || "").trim();
  const phone = (addr.phone || "").trim();
  const address = (addr.address || "").trim();
  return name.length >= 2 && /^[6-9]\d{9}$/.test(phone) && address.length >= 8;
}

async function syncProfileToSupabase(profileObj) {
  if (!supabaseClient || !profileObj?.email) return;
  try {
    const addr = profileObj.addressBook || {};
    const safeAvatar = typeof profileObj.photo === "string" && profileObj.photo.startsWith("http") ? profileObj.photo : "";
    const payload = {
      email: profileObj.email,
      name: addr.name || profileObj.name || "",
      phone: addr.phone || "",
      address: addr.address || "",
      avatar_url: safeAvatar,
      updated_at: new Date().toISOString()
    };
    await supabaseClient.from("profiles").upsert(payload, { onConflict: "email" });
  } catch (err) {
    console.warn("Profile cloud sync skipped:", err);
  }
}

async function loadProfileFromSupabase(email, userId = "") {
  if (!supabaseClient || !email) return null;
  try {
    const { data } = await supabaseClient.from("profiles").select("*").eq("email", email).maybeSingle();
    if (!data) return null;
    return {
      id: data.id || userId || "", email, verified: true,
      name: data.name || email.split("@")[0], photo: data.avatar_url || "",
      addressBook: { name: data.name || email.split("@")[0], phone: data.phone || "", address: data.address || "" }
    };
  } catch (_) { return null; }
}

function renderProfileHeader() {
  const avatarEl = document.getElementById("headerAvatar");
  const labelEl = document.getElementById("headerProfileLabel");
  if (!avatarEl || !labelEl) return;
  if (isUserAuthenticated()) {
    const shortName = (userProfile.name || userProfile.email.split("@")[0]).split(" ")[0];
    labelEl.textContent = shortName.slice(0, 12);
    avatarEl.innerHTML = userProfile.photo ? `<img src="${escapeHTML(userProfile.photo)}" alt="Profile">` : "";
    if (!userProfile.photo) avatarEl.textContent = getInitials(userProfile.name || userProfile.email);
  } else {
    avatarEl.textContent = "👤";
    labelEl.textContent = "Login / OTP";
  }
}

function syncProfileModalView() {
  const authView = document.getElementById("authView");
  const accountView = document.getElementById("accountView");
  if (!authView || !accountView) return;
  const loggedIn = isUserAuthenticated();
  authView.classList.toggle("hidden", loggedIn);
  accountView.classList.toggle("hidden", !loggedIn);
  if (!loggedIn) return;

  const name = userProfile.name || userProfile.email.split("@")[0];
  document.getElementById("profileDisplayName").textContent = name;
  document.getElementById("profileDisplayEmail").textContent = userProfile.email;

  const imgEl = document.getElementById("profilePhotoImg");
  const fallbackEl = document.getElementById("profilePhotoFallback");
  if (userProfile.photo) {
    imgEl.src = userProfile.photo; imgEl.classList.remove("hidden"); fallbackEl.classList.add("hidden");
  } else {
    imgEl.classList.add("hidden"); fallbackEl.textContent = getInitials(name); fallbackEl.classList.remove("hidden");
  }

  document.getElementById("profileOrderBadge").textContent = `(${orderRequests.length})`;
  document.getElementById("profileWishBadge").textContent = `(${wishlist.length})`;

  const addr = userProfile.addressBook || {};
  document.getElementById("savedAddrName").value = addr.name || name;
  document.getElementById("savedAddrPhone").value = addr.phone || "";
  document.getElementById("savedAddrText").value = addr.address || "";
}

function openProfileModal(forceAddressOpen = false) {
  syncProfileModalView();
  const addrBox = document.getElementById("profileAddressBox");
  const ordersBox = document.getElementById("profileOrdersBox");
  if (addrBox && ordersBox) {
    ordersBox.classList.add("hidden");
    addrBox.classList.toggle("hidden", !(forceAddressOpen && isUserAuthenticated()));
  }
  openModal("profileModal");
}

function enforceAuthAndProfileGate(forCheckout = false) {
  if (!isUserAuthenticated()) {
    pendingCheckoutAfterGate = forCheckout; openProfileModal(false);
    showToast("Please verify your Gmail via OTP first"); return false;
  }
  if (!isProfileComplete()) {
    pendingCheckoutAfterGate = forCheckout; openProfileModal(true);
    showToast("Complete Name, 10-digit Mobile & Address in Profile"); return false;
  }
  return true;
}

async function activateVerifiedSession(email, customName = "", userId = "") {
  const cloudProf = await loadProfileFromSupabase(email, userId);
  const existing = userProfile && userProfile.email === email ? userProfile : {};
  const derivedName = (customName || "").trim() || cloudProf?.name || existing.name || email.split("@")[0].replace(/[._-]+/g, " ");

  userProfile = {
    id: cloudProf?.id || userId || existing.id || "", email, verified: true, name: derivedName,
    photo: cloudProf?.photo || existing.photo || "",
    addressBook: {
      name: cloudProf?.addressBook?.name || existing.addressBook?.name || derivedName,
      phone: cloudProf?.addressBook?.phone || existing.addressBook?.phone || "",
      address: cloudProf?.addressBook?.address || existing.addressBook?.address || ""
    }
  };

  writeStorage("lp_user_profile", userProfile);
  await syncProfileToSupabase(userProfile);
  renderProfileHeader(); syncProfileModalView(); prefillCheckoutFromProfile();

  if (!isProfileComplete()) {
    openProfileModal(true); showToast("Gmail verified! Fill your profile & address to continue");
  } else {
    closeModal("profileModal");
    if (pendingCheckoutAfterGate) { pendingCheckoutAfterGate = false; proceedToCheckoutModal(); }
  }
}

async function handleEmailLogin(event) {
  event.preventDefault();
  const emailInput = (document.getElementById("authEmailInput")?.value || "").trim().toLowerCase();
  if (!emailInput || !emailInput.includes("@")) return showToast("Please enter a valid Gmail address");
  if (!supabaseClient) return showToast("Supabase connection missing. Check URL & Key.");
  const btn = document.getElementById("emailLoginBtn");
  if (btn) btn.disabled = true;

  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/send-gmail-otp`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`
      },
      body: JSON.stringify({ email: emailInput })
    });
    const data = await res.json().catch(() => ({}));

    if (!res.ok || !data?.ok) {
      showToast(`OTP Error (${res.status}): ${data?.error || "Could not send email"}`);
    } else {
      pendingOtpEmail = emailInput;
      const targetEl = document.getElementById("otpTargetEmail");
      if (targetEl) targetEl.textContent = emailInput;
      document.getElementById("otpVerifyBox")?.classList.remove("hidden");
      showToast("6-digit OTP sent to " + emailInput + ". Check Gmail!");
    }
  } catch (err) {
    console.error("Send OTP error:", err);
    showToast("OTP Error: Failed to reach Edge Function");
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function verifyEmailOtp() {
  const token = (document.getElementById("otpCodeInput")?.value || "").trim();
  const emailToVerify = pendingOtpEmail || (document.getElementById("authEmailInput")?.value || "").trim().toLowerCase();
  if (!emailToVerify) return showToast("Enter your Gmail address first");
  if (!/^\d{6}$/.test(token)) return showToast("Enter the 6-digit OTP code");
  if (!supabaseClient) return showToast("Supabase client unavailable");

  const btn = document.getElementById("verifyOtpBtn");
  if (btn) btn.disabled = true;
  const { data: isValid, error } = await supabaseClient.rpc("verify_email_otp_code", { target_email: emailToVerify, input_code: token });
  if (btn) btn.disabled = false;
  if (error || !isValid) return showToast("Invalid or expired 6-digit OTP");

  const nameInput = (document.getElementById("authNameInput")?.value || "").trim();
  document.getElementById("otpVerifyBox")?.classList.add("hidden");
  const otpInput = document.getElementById("otpCodeInput");
  if (otpInput) otpInput.value = "";
  showToast("6-digit OTP verified!");
  await activateVerifiedSession(emailToVerify, nameInput, "");
}

function handleProfilePhotoChange(event) {
  const file = event.target?.files?.[0];
  if (!file || !isUserAuthenticated()) return;
  const reader = new FileReader();
  reader.onload = async () => {
    userProfile.photo = String(reader.result || "");
    writeStorage("lp_user_profile", userProfile);
    await syncProfileToSupabase(userProfile);
    renderProfileHeader(); syncProfileModalView(); showToast("Profile photo updated");
  };
  reader.readAsDataURL(file);
}

function editProfileName() {
  if (!isUserAuthenticated()) return;
  const nextName = prompt("Enter your display name:", userProfile.name || "");
  if (nextName === null) return;
  const trimmed = nextName.trim();
  if (!trimmed) return;
  userProfile.name = trimmed;
  if (userProfile.addressBook) userProfile.addressBook.name = trimmed;
  writeStorage("lp_user_profile", userProfile);
  syncProfileToSupabase(userProfile);
  renderProfileHeader(); syncProfileModalView(); prefillCheckoutFromProfile(); showToast("Name updated");
}

function openProfileSubSection(section) {
  if (!isUserAuthenticated()) return openProfileModal(false);
  const addrBox = document.getElementById("profileAddressBox");
  const ordersBox = document.getElementById("profileOrdersBox");
  if (!addrBox || !ordersBox) return;
  if (section === "address") { addrBox.classList.toggle("hidden"); ordersBox.classList.add("hidden"); }
  else if (section === "orders") { ordersBox.classList.toggle("hidden"); addrBox.classList.add("hidden"); renderProfileOrders(); }
}

async function saveProfileAddress() {
  if (!isUserAuthenticated()) return openProfileModal(false);
  const name = (document.getElementById("savedAddrName")?.value || "").trim();
  const phone = (document.getElementById("savedAddrPhone")?.value || "").trim();
  const address = (document.getElementById("savedAddrText")?.value || "").trim();

  if (name.length < 2) return showToast("Enter your full name");
  if (!/^[6-9]\d{9}$/.test(phone)) return showToast("Enter a valid 10-digit mobile number");
  if (address.length < 8) return showToast("Enter complete delivery address");

  userProfile.name = name;
  userProfile.addressBook = { name, phone, address };
  writeStorage("lp_user_profile", userProfile);
  await syncProfileToSupabase(userProfile);
  renderProfileHeader(); syncProfileModalView(); prefillCheckoutFromProfile(); showToast("Profile & address saved!");

  if (pendingCheckoutAfterGate) { pendingCheckoutAfterGate = false; closeModal("profileModal"); proceedToCheckoutModal(); }
}

function getOrderStageIndex(status = "") {
  const s = String(status).toLowerCase();
  if (s.includes("deliver")) return 2;
  if (s.includes("pack") || s.includes("dispatch") || s.includes("paid")) return 1;
  return 0;
}

function renderProfileOrders() {
  const listEl = document.getElementById("profileOrdersList");
  if (!listEl) return;
  listEl.innerHTML = orderRequests.length
    ? orderRequests.map(order => {
        const stage = getOrderStageIndex(order.status);
        const steps = ["Placed", "Packed", "Delivered"];
        const timeline = steps.map((label, idx) =>
          `<span class="order-step ${idx <= stage ? "active" : ""}">${label}</span>`
        ).join("");
        return `
          <div class="order-card-item">
            <div class="order-card-top">
              <strong>${escapeHTML(order.reference)}</strong> · ${money(order.total)}
              <button type="button" class="mini-copy-btn" onclick="copyOrderRef('${escapeHTML(order.reference)}')">Copy Ref</button>
            </div>
            <div class="muted">${escapeHTML(order.status || "Order request")}</div>
            <div class="order-timeline">${timeline}</div>
            ${order.paymentId ? `<div class="muted">Pay ID: ${escapeHTML(order.paymentId)}</div>` : ""}
          </div>`;
      }).join("")
    : `<p class="muted small">No orders placed yet.</p>`;
}

function copyOrderRef(ref) {
  copyTextSafe(ref);
  showToast(`Copied ${ref}`);
}

function prefillCheckoutFromProfile() {
  if (!isUserAuthenticated()) return;
  const addr = userProfile?.addressBook;
  if (!addr) return;
  const nameEl = document.getElementById("customerName");
  const phoneEl = document.getElementById("customerPhone");
  const addrEl = document.getElementById("customerAddress");
  if (nameEl && addr.name) nameEl.value = addr.name;
  if (phoneEl && addr.phone) phoneEl.value = addr.phone;
  if (addrEl && addr.address) addrEl.value = addr.address;
}

async function logoutUser() {
  if (supabaseClient?.auth) { try { await supabaseClient.auth.signOut(); } catch (_) {} }
  userProfile = null; pendingOtpEmail = ""; pendingCheckoutAfterGate = false; isAdminUnlocked = false;
  try { localStorage.removeItem("lp_user_profile"); } catch (_) {}
  renderProfileHeader(); syncProfileModalView(); showToast("Logged out");
}

function jumpToCatalog() { document.getElementById("shop")?.scrollIntoView({ behavior: "smooth", block: "start" }); showToast("Browsing curated catalog"); }
function instantBuyFeatured() { const f = products[0]; if (!f) return jumpToCatalog(); addToCart(f.id, "Standard"); openCheckout(); }
function openDirectSupport() {
  const msg = encodeURIComponent("Hello ShopLuxepulse, I need help with products / orders / support.");
  window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${msg}`, "_blank", "noopener,noreferrer");
}

async function loadProductsFromCloud() {
  if (!supabaseClient) { renderProducts(); renderRecentlyViewed(); renderCart(); renderWishlist(); return; }
  const { data, error } = await supabaseClient.from("products").select("*").order("id", { ascending: false });
  if (error) {
    console.error("Supabase load error:", error);
    showToast("DB Error: " + (error.message || error.code || "Unknown"));
    renderProducts(); renderRecentlyViewed(); return;
  }
  products = Array.isArray(data) && data.length > 0 ? data : [...FALLBACK_PRODUCTS];
  renderProducts(); renderRecentlyViewed(); renderCart(); renderWishlist();
  if (isAdminUnlocked) { renderAdminProducts(); renderAdminOrders(); }
  openProductFromUrlIfPresent();
}

function getVisibleProducts() {
  return products.filter(product => {
    const categoryMatch = currentCategory === "All" || product.category === currentCategory;
    const searchText = (product.name + " " + product.category).toLowerCase();
    return categoryMatch && searchText.includes(currentSearch);
  });
}

function buyNowDirect(id) { const p = getProduct(id); if (!p) return; addToCart(p.id, "Standard"); openCheckout(); }

function renderProducts(targetId = "productGrid", list = getVisibleProducts()) {
  const grid = document.getElementById(targetId);
  if (!grid) return;
  const empty = document.getElementById("emptyMessage");
  if (targetId === "productGrid" && empty) empty.classList.toggle("hidden", list.length > 0);

  grid.innerHTML = list.map(product => {
    const isWished = wishlist.includes(Number(product.id));
    const mrp = getComparePrice(product);
    return `
      <article class="product-card">
        <button type="button" class="wish-btn ${isWished ? "selected" : ""}" onclick="toggleWishlist(${product.id})" aria-label="Add to wishlist" aria-pressed="${isWished}">${isWished ? "♥" : "♡"}</button>
        <div class="product-image" onclick="openProduct(${product.id})">
          <img src="${escapeHTML(product.image)}" alt="${escapeHTML(product.name)}" loading="lazy" onerror="this.onerror=null;this.style.opacity='0.25';">
        </div>
        <div class="product-content">
          <span class="product-category">${escapeHTML(product.category)}</span>
          <h3>${escapeHTML(product.name)}</h3>
          <div class="product-price">${money(product.price)} <small>${money(mrp)}</small></div>
          <div class="card-actions">
            <button type="button" class="buy-now-btn" onclick="buyNowDirect(${product.id})">Buy Now</button>
            <button type="button" class="add-btn" onclick="addToCart(${product.id})">Add to Bag</button>
            <button type="button" class="view-btn" onclick="openProduct(${product.id})">View</button>
          </div>
        </div>
      </article>`;
  }).join("");

  const count = document.getElementById("resultCount");
  if (count && targetId === "productGrid") count.textContent = `${list.length} products`;
}

function recordRecentlyViewed(id) {
  const numId = Number(id);
  recentlyViewed = [numId, ...recentlyViewed.filter(item => Number(item) !== numId)].slice(0, 8);
  writeStorage("lp_recently_viewed", recentlyViewed);
  renderRecentlyViewed();
}

function renderRecentlyViewed() {
  const section = document.getElementById("recentlyViewedSection");
  const strip = document.getElementById("recentlyViewedGrid");
  if (!section || !strip) return;
  const items = recentlyViewed.map(id => getProduct(id)).filter(Boolean);
  section.classList.toggle("hidden", items.length === 0);
  strip.innerHTML = items.map(product => `
    <div class="recent-chip" onclick="openProduct(${product.id})">
      <img src="${escapeHTML(product.image)}" alt="${escapeHTML(product.name)}" loading="lazy">
      <div>
        <div class="recent-title">${escapeHTML(product.name)}</div>
        <div class="recent-price">${money(product.price)}</div>
      </div>
    </div>`).join("");
}

function shareProductLink(id) {
  const prod = getProduct(id);
  if (!prod) return;
  const url = new URL(window.location.href);
  url.searchParams.set("product", String(prod.id));
  const shareUrl = url.toString();
  copyTextSafe(shareUrl);
  if (navigator.share) {
    navigator.share({ title: prod.name, text: `${prod.name} - ${money(prod.price)}`, url: shareUrl }).catch(() => {});
  }
  showToast("Product link copied!");
}

function openProductFromUrlIfPresent() {
  try {
    const params = new URLSearchParams(window.location.search);
    const prodId = Number(params.get("product") || 0);
    if (prodId && getProduct(prodId)) {
      dismissSplashScreen();
      openProduct(prodId);
    }
  } catch (_) {}
}

function filterCategory(category, button) {
  currentCategory = category;
  document.querySelectorAll(".category-tabs button").forEach(btn => btn.classList.remove("active"));
  if (button) button.classList.add("active");
  renderProducts();
}

function searchProducts() {
  currentSearch = (document.getElementById("searchInput")?.value || "").trim().toLowerCase();
  currentCategory = "All";
  document.querySelectorAll(".category-tabs button").forEach(btn => btn.classList.toggle("active", btn.dataset.category === "All"));
  renderProducts();
  document.getElementById("shop")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function showHome() {
  currentCategory = "All"; currentSearch = "";
  const search = document.getElementById("searchInput");
  if (search) search.value = "";
  document.querySelectorAll(".category-tabs button").forEach(btn => btn.classList.toggle("active", btn.dataset.category === "All"));
  renderProducts(); closeModal("wishlistModal"); window.scrollTo({ top: 0, behavior: "smooth" });
}

function setDetailZoom(zoomed) {
  isDetailZoomed = Boolean(zoomed);
  const img = document.getElementById("detailImage");
  if (!img) return;
  img.style.transition = "transform 0.25s ease";
  img.style.transformOrigin = "center center";
  img.style.transform = isDetailZoomed ? "scale(1.85)" : "scale(1)";
  img.style.cursor = isDetailZoomed ? "zoom-out" : "zoom-in";
}

function ensureDetailControls(wrap) {
  if (!wrap || wrap.dataset.sliderReady) return;
  wrap.dataset.sliderReady = "1";
  wrap.style.position = "relative"; wrap.style.overflow = "hidden";

  const prevBtn = document.createElement("button");
  prevBtn.type = "button"; prevBtn.textContent = "‹";
  prevBtn.style.cssText = "position:absolute;left:8px;top:50%;transform:translateY(-50%);z-index:2;width:34px;height:34px;border-radius:50%;border:1px solid rgba(255,255,255,0.22);background:rgba(8,11,20,0.75);color:#fff;font-size:20px;line-height:1;";
  prevBtn.onclick = e => { e.stopPropagation(); stepDetailSlide(-1); };

  const nextBtn = document.createElement("button");
  nextBtn.type = "button"; nextBtn.textContent = "›";
  nextBtn.style.cssText = "position:absolute;right:8px;top:50%;transform:translateY(-50%);z-index:2;width:34px;height:34px;border-radius:50%;border:1px solid rgba(255,255,255,0.22);background:rgba(8,11,20,0.75);color:#fff;font-size:20px;line-height:1;";
  nextBtn.onclick = e => { e.stopPropagation(); stepDetailSlide(1); };

  const badge = document.createElement("span");
  badge.id = "detailSlideIndicator";
  badge.style.cssText = "position:absolute;bottom:8px;left:50%;transform:translateX(-50%);z-index:2;padding:3px 10px;border-radius:999px;background:rgba(8,11,20,0.78);color:#fff;font-size:11px;letter-spacing:0.4px;pointer-events:none;";

  wrap.append(prevBtn, nextBtn, badge);
  wrap.addEventListener("touchstart", e => { if (!isDetailZoomed && e.touches?.length) touchStartX = e.touches[0].clientX; }, { passive: true });
  wrap.addEventListener("touchend", e => {
    if (isDetailZoomed || !e.changedTouches?.length) return;
    const diffX = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(diffX) > 45) stepDetailSlide(diffX < 0 ? 1 : -1);
  }, { passive: true });
  document.getElementById("detailImage")?.addEventListener("click", e => { e.stopPropagation(); setDetailZoom(!isDetailZoomed); });
}

function stepDetailSlide(direction) {
  if (!detailCategoryItems.length) return;
  detailIndex = (detailIndex + direction + detailCategoryItems.length) % detailCategoryItems.length;
  renderDetailSlide();
}

function renderDetailSlide() {
  const product = detailCategoryItems[detailIndex];
  if (!product) return;
  activeProduct = product; setDetailZoom(false);
  recordRecentlyViewed(product.id);

  const imgEl = document.getElementById("detailImage");
  imgEl.src = product.image; imgEl.alt = product.name;
  document.getElementById("detailName").textContent = product.name;
  document.getElementById("detailCategory").textContent = product.category;
  document.getElementById("detailPrice").textContent = money(product.price);
  document.getElementById("detailDescription").textContent = "Tap photo to zoom · Swipe or use arrows to browse " + product.category + ".";

  const indicator = document.getElementById("detailSlideIndicator");
  if (indicator) indicator.textContent = `${detailIndex + 1} / ${detailCategoryItems.length} · ${product.category}`;

  const sizeSelect = document.getElementById("detailSize");
  const sizes = product.category === "Shoes" ? ["6", "7", "8", "9", "10"] : product.category === "Dresses" ? ["S", "M", "L", "XL"] : ["Standard"];
  sizeSelect.innerHTML = sizes.map(size => `<option value="${escapeHTML(size)}">${escapeHTML(size)}</option>`).join("");

  document.getElementById("detailAddBtn").onclick = () => { addToCart(product.id, sizeSelect.value); closeModal("productModal"); };
  document.getElementById("detailBuyBtn").onclick = () => { addToCart(product.id, sizeSelect.value); closeModal("productModal"); openCheckout(); };
  const shareBtn = document.getElementById("detailShareBtn");
  if (shareBtn) shareBtn.onclick = () => shareProductLink(product.id);
}

function openProduct(id) {
  const product = getProduct(id);
  if (!product) return;
  const sameCategory = products.filter(item => item.category === product.category);
  detailCategoryItems = sameCategory.length ? sameCategory : [product];
  const foundIdx = detailCategoryItems.findIndex(item => Number(item.id) === Number(product.id));
  detailIndex = foundIdx >= 0 ? foundIdx : 0;
  ensureDetailControls(document.querySelector("#productModal .detail-image-wrap"));
  renderDetailSlide(); openModal("productModal");
}

function toggleWishlist(id) {
  id = Number(id);
  wishlist = wishlist.includes(id) ? (showToast("Removed from wishlist"), wishlist.filter(item => item !== id)) : (showToast("Added to wishlist"), [...wishlist, id]);
  saveWishlist(); renderProducts();
  if (!document.getElementById("wishlistModal")?.classList.contains("hidden")) renderWishlist();
}
function renderWishlist() {
  const list = products.filter(product => wishlist.includes(Number(product.id)));
  renderProducts("wishlistGrid", list);
  document.getElementById("wishlistEmpty")?.classList.toggle("hidden", list.length > 0);
}
function toggleWishlistView() { renderWishlist(); openModal("wishlistModal"); }

function addToCart(id, size = "Standard") {
  const product = getProduct(id);
  if (!product) return;
  const existing = cart.find(item => Number(item.id) === Number(product.id) && item.size === size);
  if (existing) existing.quantity = Math.min(99, Number(existing.quantity || 1) + 1);
  else cart.push({ id: Number(product.id), size, quantity: 1 });
  saveCart(); renderCart(); showToast("Added to your bag");
}
function changeQuantity(id, size, amount) {
  const item = cart.find(entry => Number(entry.id) === Number(id) && entry.size === size);
  if (!item) return;
  item.quantity = Math.min(99, item.quantity + amount);
  if (item.quantity <= 0) cart = cart.filter(entry => entry !== item);
  saveCart(); renderCart();
}
function removeCartItem(id, size) { cart = cart.filter(item => !(Number(item.id) === Number(id) && item.size === size)); saveCart(); renderCart(); }
function getCartSubtotal() { return cart.reduce((total, item) => total + ((getProduct(item.id)?.price || 0) * item.quantity), 0); }

function getDiscountAmount(subtotal = getCartSubtotal()) {
  const code = String(appliedCouponCode || "").trim().toUpperCase();
  const coupon = COUPONS[code];
  if (!coupon || subtotal <= 0) return 0;
  if (coupon.type === "percent") return Math.round(subtotal * (coupon.value / 100));
  return Math.min(subtotal, Number(coupon.value || 0));
}

function getCartTotal() {
  const sub = getCartSubtotal();
  return Math.max(0, sub - getDiscountAmount(sub));
}

function applyCouponCode() {
  const input = document.getElementById("couponInput");
  const code = String(input?.value || "").trim().toUpperCase();
  if (!code) {
    appliedCouponCode = "";
    writeStorage("lp_coupon", "");
    renderCart();
    return showToast("Coupon cleared");
  }
  if (!COUPONS[code]) return showToast("Invalid coupon. Try LUXE10 or FIRST100");
  appliedCouponCode = code;
  writeStorage("lp_coupon", code);
  renderCart();
  showToast(`Applied ${code} (${COUPONS[code].label})`);
}

function getDeliveryEstimateText(address = "") {
  const text = String(address || "").toLowerCase();
  if (text.includes("jaipur") || text.includes("sanganer") || text.includes("malpura")) {
    return "Est. Delivery: 1–2 days (Jaipur / Sanganer)";
  }
  return "Est. Delivery: 3–5 days across India";
}

function updateCounts() {
  const cartCount = cart.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  const cEl = document.getElementById("cartCount"); const wEl = document.getElementById("wishCount");
  if (cEl) cEl.textContent = cartCount; if (wEl) wEl.textContent = wishlist.length;

  const floatingBar = document.getElementById("floatingCartBar");
  const floatingText = document.getElementById("floatingCartText");
  if (floatingBar) floatingBar.classList.toggle("hidden", cartCount === 0);
  if (floatingText) floatingText.textContent = `View cart · ${cartCount} item${cartCount > 1 ? "s" : ""} · ${money(getCartTotal())}`;
}

function renderCart() {
  const container = document.getElementById("cartItems");
  const subtotal = getCartSubtotal();
  const discount = getDiscountAmount(subtotal);
  const total = Math.max(0, subtotal - discount);
  if (!container) return;

  container.innerHTML = cart.length
    ? cart.map(item => {
        const product = getProduct(item.id);
        if (!product) return "";
        return `
          <div class="cart-line">
            <img src="${escapeHTML(product.image)}" alt="${escapeHTML(product.name)}" onerror="this.onerror=null;this.style.visibility='hidden'">
            <div>
              <h4>${escapeHTML(product.name)}</h4>
              <p>${money(product.price)} · Size: ${escapeHTML(item.size)}</p>
              <div class="quantity-controls">
                <button type="button" onclick="changeQuantity(${product.id},'${escapeHTML(item.size)}',-1)">−</button>
                <span>${Number(item.quantity)}</span>
                <button type="button" onclick="changeQuantity(${product.id},'${escapeHTML(item.size)}',1)">+</button>
              </div>
            </div>
            <button type="button" class="remove-btn" aria-label="Remove item" onclick="removeCartItem(${product.id},'${escapeHTML(item.size)}')">✕</button>
          </div>`;
      }).join("")
    : `<div class="empty-state">Your shopping bag is empty.<br>Explore the collection to add products.</div>`;

  const sub = document.getElementById("cartSubtotal");
  const discEl = document.getElementById("cartDiscount");
  const chk = document.getElementById("checkoutTotal");
  const couponInput = document.getElementById("couponInput");
  if (couponInput && appliedCouponCode && !couponInput.value) couponInput.value = appliedCouponCode;
  if (sub) sub.textContent = money(subtotal);
  if (discEl) discEl.textContent = discount > 0 ? `-${money(discount)} (${appliedCouponCode})` : money(0);
  if (chk) chk.textContent = money(total);
  updateCounts();
}

function toggleCart(open) {
  const drawer = document.getElementById("cartDrawer"); const overlay = document.getElementById("cartOverlay");
  if (!drawer || !overlay) return;
  if (open) { renderCart(); drawer.classList.add("open"); overlay.classList.remove("hidden"); }
  else { drawer.classList.remove("open"); overlay.classList.add("hidden"); }
}

function toggleUpiPanel() {
  const method = document.getElementById("paymentMethod")?.value || "";
  document.getElementById("upiBox")?.classList.toggle("hidden", !method.startsWith("UPI ("));
  const submitBtn = document.getElementById("checkoutSubmitBtn");
  if (submitBtn) submitBtn.textContent = method.startsWith("Razorpay") ? "Pay with Razorpay →" : "Place Order Request →";
  const etaEl = document.getElementById("deliveryEstimateText");
  if (etaEl) etaEl.textContent = getDeliveryEstimateText(document.getElementById("customerAddress")?.value || userProfile?.addressBook?.address || "");
}
function copyUpiId() { copyTextSafe(UPI_ID); showToast(`Copied UPI ID: ${UPI_ID}`); }
function openUpiApp() {
  if (!enforceAuthAndProfileGate(true)) return;
  const details = getCustomerDetails();
  if (!validateCustomer(details)) return;
  const amount = Math.max(1, Number(getCartTotal()) || 1);
  const upiUrl = `upi://pay?pa=${encodeURIComponent(UPI_ID)}&pn=${encodeURIComponent(MERCHANT_NAME)}&am=${encodeURIComponent(amount.toFixed(2))}&cu=INR`;
  if (isWebViewOrPreview()) return showToast(`Pay ₹${amount.toLocaleString("en-IN")} via UPI app to ${UPI_ID}`);
  showToast(`Opening UPI app for ₹${amount.toLocaleString("en-IN")}...`);
  try { window.location.href = upiUrl; } catch (_) { showToast(`Use UPI ID: ${UPI_ID}`); }
}
function proceedToCheckoutModal() { clearAllCheckoutErrors(); prefillCheckoutFromProfile(); toggleCart(false); renderCart(); toggleUpiPanel(); openModal("checkoutModal"); }
function openCheckout() { if (!cart.length) return showToast("Your bag is empty"); if (enforceAuthAndProfileGate(true)) proceedToCheckoutModal(); }

function getCustomerDetails() {
  return {
    name: (document.getElementById("customerName")?.value || "").trim(),
    phone: (document.getElementById("customerPhone")?.value || "").trim(),
    address: (document.getElementById("customerAddress")?.value || "").trim(),
    payment: document.getElementById("paymentMethod")?.value || ""
  };
}
function validateCustomer(details) {
  clearAllCheckoutErrors();
  if (!enforceAuthAndProfileGate(true)) return false;
  if (!cart.length) return showToast("Your bag is empty"), false;
  if (details.name.length < 2) { const el = document.getElementById("customerName"); el?.classList.add("field-error"); el?.focus(); return showToast("Please enter your full name first"), false; }
  if (!/^[6-9]\d{9}$/.test(details.phone)) { const el = document.getElementById("customerPhone"); el?.classList.add("field-error"); el?.focus(); return showToast("Enter a valid 10-digit mobile number first"), false; }
  if (details.address.length < 8) { const el = document.getElementById("customerAddress"); el?.classList.add("field-error"); el?.focus(); return showToast("Please enter your complete delivery address first"), false; }
  return true;
}

function saveOrderRequest(details, itemsSnapshot, totalAmount, status = "Request pending confirmation", paymentId = "") {
  const order = {
    reference: "SLP-" + Date.now().toString().slice(-8),
    date: new Date().toISOString(),
    email: userProfile?.email || "",
    coupon: appliedCouponCode || "",
    customer: details,
    items: itemsSnapshot,
    total: totalAmount,
    status,
    paymentId
  };
  orderRequests.unshift(order);
  return writeStorage("lp_order_requests", orderRequests) ? order : null;
}

function buildPersonalWhatsAppUrl(orderRef, details, itemsSnapshot, totalAmount, paymentId = "") {
  const lines = itemsSnapshot.map(item => {
    const product = getProduct(item.id);
    const name = product?.name || `Item #${item.id}`;
    const qty = Number(item.quantity || 1);
    const price = Number(product?.price || 0);
    return `- ${name} (${item.size}) x${qty} = ${money(price * qty)}`;
  });

  const message = [
    `New Order - ${MERCHANT_NAME}`,
    `Ref: ${orderRef}`,
    `Name: ${details.name}`,
    `Phone: ${details.phone}`,
    `Address: ${details.address}`,
    appliedCouponCode ? `Coupon: ${appliedCouponCode}` : "",
    `Payment: ${details.payment || "Order Request"}`,
    paymentId ? `Payment ID: ${paymentId}` : "",
    "Items:",
    ...lines,
    `Total: ${money(totalAmount)}`
  ].filter(Boolean).join("\n");

  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

function finalizeSuccessfulOrder(details, paymentId = "") {
  const itemsSnapshot = cart.map(item => ({ ...item }));
  const totalAmount = getCartTotal();
  const statusText = paymentId ? `Paid via Razorpay (${paymentId})` : "Request pending confirmation";
  const savedOrder = saveOrderRequest(details, itemsSnapshot, totalAmount, statusText, paymentId);
  if (!savedOrder) return showToast("Could not save order locally.");

  const waUrl = buildPersonalWhatsAppUrl(savedOrder.reference, details, itemsSnapshot, totalAmount, paymentId);

  cart = [];
  appliedCouponCode = "";
  writeStorage("lp_coupon", "");
  saveCart();
  renderCart();
  syncProfileModalView();
  closeModal("checkoutModal");

  showToast(paymentId ? `Paid! Opening WhatsApp (${paymentId})...` : "Order saved! Opening WhatsApp...");
  window.open(waUrl, "_blank", "noopener,noreferrer");
}

function startRazorpayPayment(details) {
  if (!RAZORPAY_KEY_ID.startsWith("rzp_live_")) return showToast("Live API Key must start with rzp_live_");
  if (typeof window.Razorpay !== "function") return showToast("Razorpay checkout script failed to load.");
  const totalRupees = Number(getCartTotal());
  if (!totalRupees || totalRupees <= 0) return showToast("Invalid cart amount");
  const submitBtn = document.getElementById("checkoutSubmitBtn");
  if (submitBtn) submitBtn.disabled = true;

  const rzp = new window.Razorpay({
    key: RAZORPAY_KEY_ID, amount: Math.round(totalRupees * 100), currency: "INR", name: MERCHANT_NAME,
    description: `Order for ${details.name} (${cart.length} item${cart.length > 1 ? "s" : ""})`,
    prefill: { name: details.name, email: userProfile?.email || "", contact: details.phone },
    notes: { customer_email: userProfile?.email || "", delivery_address: details.address },
    theme: { color: "#2563eb" },
    handler: response => {
      if (submitBtn) submitBtn.disabled = false;
      const paymentId = response?.razorpay_payment_id ? String(response.razorpay_payment_id).trim() : "";
      if (!paymentId) return showToast("Payment response missing Payment ID.");
      finalizeSuccessfulOrder(details, paymentId);
    },
    modal: { ondismiss: () => { if (submitBtn) submitBtn.disabled = false; showToast("Payment cancelled"); } }
  });
  rzp.on("payment.failed", resp => { if (submitBtn) submitBtn.disabled = false; showToast("Payment failed: " + (resp?.error?.description || resp?.error?.reason || "Unknown")); });
  rzp.open();
}

function sendWhatsAppOrder() { const d = getCustomerDetails(); if (validateCustomer(d)) finalizeSuccessfulOrder(d, ""); }

function openAdminModal() { const pin = document.getElementById("adminPinInput"); if (pin) pin.value = ""; syncAdminView(); openModal("adminModal"); }
function syncAdminView() {
  const lockBox = document.getElementById("adminLockBox"); const workspace = document.getElementById("adminWorkspace");
  if (!lockBox || !workspace) return;
  lockBox.classList.toggle("hidden", isAdminUnlocked); workspace.classList.toggle("hidden", !isAdminUnlocked);
  if (isAdminUnlocked) { renderAdminProducts(); renderAdminOrders(); }
}
function unlockAdmin() {
  const entered = (document.getElementById("adminPinInput")?.value || "").trim();
  if (entered === ADMIN_PIN) { isAdminUnlocked = true; syncAdminView(); showToast("Admin unlocked"); }
  else showToast("Wrong PIN");
}

function switchAdminTab(tab) {
  const prodPanel = document.getElementById("adminProductsTab");
  const ordersPanel = document.getElementById("adminOrdersTab");
  if (prodPanel) prodPanel.classList.toggle("hidden", tab !== "products");
  if (ordersPanel) ordersPanel.classList.toggle("hidden", tab !== "orders");
  if (tab === "orders") renderAdminOrders();
}

function renderAdminOrders() {
  const listEl = document.getElementById("adminOrdersList");
  if (!listEl) return;
  if (!orderRequests.length) {
    listEl.innerHTML = `<p class="muted small">No orders recorded yet.</p>`;
    return;
  }
  listEl.innerHTML = orderRequests.map((order, idx) => `
    <div class="admin-item">
      <div>
        <strong>${escapeHTML(order.reference)}</strong> · ${money(order.total)}
        <span>${escapeHTML(order.customer?.name || "")} (${escapeHTML(order.customer?.phone || "")}) · ${escapeHTML(order.status || "")}</span>
      </div>
      <div class="admin-item-actions">
        <button type="button" onclick="cycleOrderStatus(${idx})">Next Stage</button>
      </div>
    </div>`).join("");
}

function cycleOrderStatus(index) {
  const order = orderRequests[index];
  if (!order) return;
  const current = String(order.status || "").toLowerCase();
  if (current.includes("deliver")) order.status = "Request pending confirmation";
  else if (current.includes("pack") || current.includes("dispatch") || current.includes("paid")) order.status = "Delivered";
  else order.status = "Packed & Dispatched";
  writeStorage("lp_order_requests", orderRequests);
  renderAdminOrders();
  renderProfileOrders();
  showToast(`Updated ${order.reference}: ${order.status}`);
}

function exportOrdersCSV() {
  if (!orderRequests.length) return showToast("No orders to export");
  const rows = [
    ["Reference", "Date", "Customer", "Phone", "Address", "Coupon", "Total", "Status", "PaymentID"],
    ...orderRequests.map(o => [
      o.reference || "",
      o.date || "",
      o.customer?.name || "",
      o.customer?.phone || "",
      o.customer?.address || "",
      o.coupon || "",
      o.total || 0,
      o.status || "",
      o.paymentId || ""
    ])
  ];
  const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `shopluxepulse-orders-${Date.now()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  showToast("Orders CSV exported");
}

function startEditProduct(id) {
  if (!isAdminUnlocked) return;
  const prod = getProduct(id); if (!prod) return;
  editingProductId = Number(prod.id);
  document.getElementById("newProdName").value = prod.name || "";
  document.getElementById("newProdCategory").value = prod.category || "Watches";
  document.getElementById("newProdPrice").value = prod.price || "";
  document.getElementById("newProdComparePrice").value = prod.compare_price || prod.comparePrice || "";
  document.getElementById("newProdImage").value = prod.image || "";
  const fileInput = document.getElementById("newProdFile"); if (fileInput) fileInput.value = "";
  const btn = document.getElementById("addProdSubmitBtn"); if (btn) btn.textContent = "Update Product ✓";
  document.getElementById("addProductForm")?.scrollIntoView({ behavior: "smooth" });
  showToast(`Editing: ${prod.name}`);
}

async function handleAddProduct(event) {
  event.preventDefault();
  if (!isAdminUnlocked || !supabaseClient) return showToast("Admin locked or DB missing");
  const name = (document.getElementById("newProdName")?.value || "").trim();
  const category = document.getElementById("newProdCategory")?.value || "Watches";
  const price = Number(document.getElementById("newProdPrice")?.value || 0);
  const compareRaw = Number(document.getElementById("newProdComparePrice")?.value || 0);
  const selectedFile = document.getElementById("newProdFile")?.files?.[0] || null;
  let image = (document.getElementById("newProdImage")?.value || "").trim();
  if (!name || price <= 0 || (!selectedFile && !image)) return showToast("Please fill name, price and choose a photo or URL");

  const btn = document.getElementById("addProdSubmitBtn"); if (btn) btn.disabled = true;
  if (selectedFile) {
    showToast("Uploading photo to cloud...");
    const ext = (selectedFile.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    const filePath = `prod_${Date.now()}.${ext}`;
    const { error: uploadError } = await supabaseClient.storage.from("products").upload(filePath, selectedFile, { upsert: true });
    if (uploadError) { if (btn) btn.disabled = false; return showToast("Photo upload failed: " + uploadError.message); }
    image = supabaseClient.storage.from("products").getPublicUrl(filePath)?.data?.publicUrl || "";
  }

  const comparePrice = compareRaw > price ? compareRaw : Math.round(price * 1.35);
  const payload = { name, category, price, image, compare_price: comparePrice };
  const res = editingProductId
    ? await supabaseClient.from("products").update(payload).eq("id", editingProductId)
    : await supabaseClient.from("products").insert([payload]);

  if (btn) { btn.disabled = false; btn.textContent = "+ Add Product"; }
  if (res.error) return showToast("Failed to save product: " + res.error.message);
  const wasEditing = Boolean(editingProductId); editingProductId = null; event.target.reset();
  showToast(wasEditing ? "Product updated!" : "Product & photo added to cloud!");
  await loadProductsFromCloud();
}

async function deleteAdminProduct(id) {
  if (!isAdminUnlocked || !supabaseClient) return;
  const prod = getProduct(id); if (!prod || !confirm(`Delete "${prod.name}"?`)) return;
  const { error } = await supabaseClient.from("products").delete().eq("id", id);
  if (error) return showToast("Failed to delete product");
  if (Number(editingProductId) === Number(id)) {
    editingProductId = null; document.getElementById("addProductForm")?.reset();
    const btn = document.getElementById("addProdSubmitBtn"); if (btn) btn.textContent = "+ Add Product";
  }
  showToast("Product deleted from database");
  await loadProductsFromCloud();
}

function renderAdminProducts() {
  const listEl = document.getElementById("adminProductList"); const countEl = document.getElementById("adminProdCount");
  if (!listEl) return;
  if (countEl) countEl.textContent = products.length;
  listEl.innerHTML = products.map(item => `
    <div class="admin-item">
      <div><strong>${escapeHTML(item.name)}</strong><span>${escapeHTML(item.category)} · ${money(item.price)}</span></div>
      <div class="admin-item-actions">
        <button type="button" onclick="startEditProduct(${item.id})">Edit</button>
        <button type="button" class="del-prod-btn" onclick="deleteAdminProduct(${item.id})">Delete</button>
      </div>
    </div>`).join("");
}

function openModal(id) { document.getElementById(id)?.classList.remove("hidden"); document.body.style.overflow = "hidden"; }
function closeModal(id) {
  if (id === "productModal") setDetailZoom(false);
  document.getElementById(id)?.classList.add("hidden");
  if (![...document.querySelectorAll(".modal")].some(modal => !modal.classList.contains("hidden"))) document.body.style.overflow = "";
}
function outsideClose(event, id) { if (event.target.id === id) closeModal(id); }

document.addEventListener("DOMContentLoaded", async function() {
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  let savedTheme = "dark";
  try { savedTheme = localStorage.getItem("lp_theme") || "dark"; } catch (_) {}
  applyTheme(savedTheme);
  initSplashScreen();

  document.getElementById("checkoutForm")?.addEventListener("submit", function(event) {
    event.preventDefault();
    const details = getCustomerDetails();
    if (!validateCustomer(details)) return;
    if (String(details.payment || "").startsWith("Razorpay")) return startRazorpayPayment(details);
    finalizeSuccessfulOrder(details, "");
  });

  if (supabaseClient?.auth) {
    try {
      const { data } = await supabaseClient.auth.getSession();
      const supaUser = data?.session?.user;
      if (supaUser?.email) await activateVerifiedSession(supaUser.email.toLowerCase(), supaUser.user_metadata?.full_name || "", supaUser.id);
    } catch (_) {}
  }

  renderProfileHeader(); prefillCheckoutFromProfile(); loadProductsFromCloud();
  renderRecentlyViewed(); renderCart(); renderWishlist(); toggleUpiPanel(); updateCounts();
});

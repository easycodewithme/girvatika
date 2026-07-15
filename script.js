/* ============================================================
   GirVatika — cart + interactions
   ============================================================ */
(function () {
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var WA_NUMBER = "919104100036";
  var money = function (n) { return "₹" + n.toLocaleString("en-IN"); };

  /* -------- Products -------- */
  var PRODUCTS = [
    { id: "ghee-250", name: "A2 Bilona Ghee", size: "250 ml", price: 499, mrp: 599, badge: "Trial Size", rating: "4.9", reviews: 86, img: "assets/product-250.jpg" },
    { id: "ghee-500", name: "A2 Bilona Ghee", size: "500 ml", price: 899, mrp: 1099, badge: "Most Loved", rating: "4.9", reviews: 214, img: "assets/product-500.jpg" },
    { id: "ghee-1000", name: "A2 Bilona Ghee", size: "1 Litre", price: 1699, mrp: 1999, badge: "Bestseller", rating: "5.0", reviews: 342, img: "assets/product-1000.jpg" },
    { id: "ghee-family", name: "Family Pack", size: "2 × 1 Litre", price: 3299, mrp: 3998, badge: "Best Value", rating: "5.0", reviews: 128, img: "assets/product-family.jpg" },
  ];
  var byId = {};
  PRODUCTS.forEach(function (p) { byId[p.id] = p; });

  var grid = document.getElementById("productsGrid");
  if (grid) {
    grid.innerHTML = PRODUCTS.map(function (p) {
      return '<article class="product reveal" data-reveal>' +
        '<span class="product__badge">' + p.badge + '</span>' +
        '<div class="product__media"><img class="product__img" src="' + p.img + '" alt="' + p.name + ' ' + p.size + '" loading="lazy"></div>' +
        '<div class="product__info">' +
          '<h3 class="product__name">' + p.name + '</h3>' +
          '<span class="product__size">' + p.size + ' · glass jar</span>' +
          '<div class="product__rating">★★★★★ <span>' + p.rating + ' (' + p.reviews + ')</span></div>' +
          '<div class="product__foot">' +
            '<span class="product__price">' + money(p.price) + '<small>' + money(p.mrp) + '</small></span>' +
            '<button class="btn btn--gold btn--sm product__add" data-add="' + p.id + '">Add</button>' +
          '</div>' +
        '</div>' +
      '</article>';
    }).join("");
  }

  /* -------- Cart state (localStorage) -------- */
  var cart = {};
  try { cart = JSON.parse(localStorage.getItem("gv_cart") || "{}") || {}; } catch (e) { cart = {}; }
  function saveCart() { try { localStorage.setItem("gv_cart", JSON.stringify(cart)); } catch (e) {} }
  function cartCount() { var n = 0; for (var k in cart) n += cart[k]; return n; }
  function cartTotal() { var t = 0; for (var k in cart) { if (byId[k]) t += byId[k].price * cart[k]; } return t; }

  var countEl = document.getElementById("cartCount");
  var itemsEl = document.getElementById("cartItems");
  var subtotalEl = document.getElementById("cartSubtotal");
  var drawer = document.getElementById("cartDrawer");

  function renderCart() {
    var n = cartCount();
    if (countEl) {
      countEl.textContent = n;
      countEl.classList.toggle("show", n > 0);
    }
    if (drawer) drawer.classList.toggle("is-empty", n === 0);
    if (itemsEl) {
      itemsEl.innerHTML = Object.keys(cart).map(function (id) {
        var p = byId[id]; if (!p) return "";
        var q = cart[id];
        return '<div class="cart-item" data-row="' + id + '">' +
          '<div class="cart-item__thumb"><img src="' + p.img + '" alt=""></div>' +
          '<div><div class="cart-item__name">' + p.name + '</div>' +
          '<div class="cart-item__size">' + p.size + '</div>' +
          '<div class="cart-item__price">' + money(p.price) + '</div>' +
          '<div class="qty"><button data-dec="' + id + '" aria-label="Decrease">−</button><span>' + q + '</span><button data-inc="' + id + '" aria-label="Increase">+</button></div>' +
          '</div>' +
          '<button class="cart-item__remove" data-rm="' + id + '" aria-label="Remove">🗑</button>' +
        '</div>';
      }).join("");
    }
    if (subtotalEl) subtotalEl.textContent = money(cartTotal());
  }

  function addToCart(id) {
    if (!byId[id]) return;
    cart[id] = (cart[id] || 0) + 1;
    saveCart(); renderCart();
    if (countEl) { countEl.classList.remove("bump"); void countEl.offsetWidth; countEl.classList.add("bump"); }
    showToast("Added " + byId[id].size + " to cart 🛒");
  }
  function decItem(id) { if (cart[id]) { cart[id]--; if (cart[id] <= 0) delete cart[id]; saveCart(); renderCart(); } }
  function incItem(id) { if (byId[id]) { cart[id] = (cart[id] || 0) + 1; saveCart(); renderCart(); } }
  function rmItem(id) { delete cart[id]; saveCart(); renderCart(); }

  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-add],[data-inc],[data-dec],[data-rm]");
    if (!t) return;
    if (t.dataset.add) addToCart(t.dataset.add);
    else if (t.dataset.inc) incItem(t.dataset.inc);
    else if (t.dataset.dec) decItem(t.dataset.dec);
    else if (t.dataset.rm) rmItem(t.dataset.rm);
  });

  /* -------- Cart drawer open/close -------- */
  var cartBtn = document.getElementById("cartBtn");
  function openDrawer() { if (drawer) { drawer.classList.add("open"); drawer.setAttribute("aria-hidden", "false"); document.body.style.overflow = "hidden"; } }
  function closeDrawer() { if (drawer) { drawer.classList.remove("open"); drawer.setAttribute("aria-hidden", "true"); document.body.style.overflow = ""; } }
  if (cartBtn) cartBtn.addEventListener("click", openDrawer);
  if (drawer) drawer.querySelectorAll("[data-cclose]").forEach(function (el) { el.addEventListener("click", closeDrawer); });

  /* -------- Checkout -------- */
  var checkoutModal = document.getElementById("checkoutModal");
  var checkoutForm = document.getElementById("checkoutForm");
  var checkoutBody = document.getElementById("checkoutBody");
  var checkoutSuccess = document.getElementById("checkoutSuccess");
  var checkoutSummary = document.getElementById("checkoutSummary");
  var checkoutBtn = document.getElementById("checkoutBtn");

  function openCheckout() {
    if (cartCount() === 0) { showToast("Your cart is empty"); return; }
    if (checkoutSummary) {
      var rows = Object.keys(cart).map(function (id) {
        var p = byId[id];
        return '<div class="cs-row"><span>' + p.name + " " + p.size + " × " + cart[id] + '</span><span>' + money(p.price * cart[id]) + '</span></div>';
      }).join("");
      checkoutSummary.innerHTML = rows + '<div class="cs-total"><span>Total</span><span>' + money(cartTotal()) + '</span></div>';
    }
    if (checkoutBody) checkoutBody.hidden = false;
    if (checkoutSuccess) checkoutSuccess.hidden = true;
    checkoutModal.classList.add("open");
    checkoutModal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }
  function closeCheckout() {
    if (!checkoutModal) return;
    checkoutModal.classList.remove("open");
    checkoutModal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }
  if (checkoutBtn) checkoutBtn.addEventListener("click", function () { closeDrawer(); openCheckout(); });
  if (checkoutModal) checkoutModal.querySelectorAll("[data-koclose]").forEach(function (el) { el.addEventListener("click", closeCheckout); });

  function setError(field, msg) {
    var wrap = field.closest(".field"); if (!wrap) return;
    var err = wrap.querySelector("[data-err]");
    wrap.classList.toggle("invalid", !!msg);
    if (err) err.textContent = msg || "";
  }
  if (checkoutForm) {
    checkoutForm.phone.addEventListener("input", function (e) { e.target.value = e.target.value.replace(/\D/g, ""); });
    checkoutForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var ok = true;
      var name = checkoutForm.name, phone = checkoutForm.phone, addr = checkoutForm.address;
      if (!name.value.trim()) { setError(name, "Please enter your name"); ok = false; } else setError(name, "");
      if (!/^\d{10}$/.test(phone.value.trim())) { setError(phone, "Enter a valid 10-digit number"); ok = false; } else setError(phone, "");
      if (!addr.value.trim()) { setError(addr, "Please enter your address"); ok = false; } else setError(addr, "");
      if (!ok) return;

      // Build WhatsApp order message
      var lines = ["*New GirVatika Order*", ""];
      Object.keys(cart).forEach(function (id) {
        var p = byId[id];
        lines.push("• " + p.name + " " + p.size + " × " + cart[id] + " = " + money(p.price * cart[id]));
      });
      lines.push("", "*Total: " + money(cartTotal()) + "*", "");
      lines.push("Name: " + name.value.trim());
      lines.push("Phone: " + phone.value.trim());
      lines.push("Address: " + addr.value.trim());
      var url = "https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(lines.join("\n"));
      window.open(url, "_blank");

      // Clear cart + show success
      cart = {}; saveCart(); renderCart();
      if (checkoutBody) checkoutBody.hidden = true;
      if (checkoutSuccess) checkoutSuccess.hidden = false;
    });
  }

  /* -------- Toast -------- */
  var toastEl = document.getElementById("toast");
  var toastTimer;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 2200);
  }

  /* -------- Nav: sticky shadow, progress, mobile menu -------- */
  var nav = document.getElementById("nav");
  var progress = document.getElementById("scrollProgress");
  var parallaxEls = Array.prototype.slice.call(document.querySelectorAll("[data-parallax]"));
  function onScroll() {
    var y = window.scrollY;
    if (nav) nav.classList.toggle("scrolled", y > 20);
    if (progress) { var h = document.documentElement.scrollHeight - window.innerHeight; progress.style.width = (h > 0 ? (y / h) * 100 : 0) + "%"; }
    if (!reduced) parallaxEls.forEach(function (el) {
      var speed = parseFloat(el.dataset.parallax || "0");
      var rect = el.getBoundingClientRect();
      el.style.transform = "translate3d(0," + (rect.top * -speed) + "px,0)";
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });

  var toggle = document.getElementById("navToggle");
  var links = document.getElementById("navLinks");
  if (toggle && links) {
    toggle.addEventListener("click", function () {
      var open = links.classList.toggle("open");
      toggle.classList.toggle("open", open);
      toggle.setAttribute("aria-expanded", String(open));
    });
    links.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", function () { links.classList.remove("open"); toggle.classList.remove("open"); }); });
  }

  /* -------- Reveal + stagger -------- */
  function initReveal() {
    var els = Array.prototype.slice.call(document.querySelectorAll("[data-reveal]"));
    if (reduced || !("IntersectionObserver" in window)) { els.forEach(function (el) { el.classList.add("in"); }); return; }
    document.querySelectorAll("[data-stagger]").forEach(function (g) {
      g.querySelectorAll("[data-reveal]").forEach(function (el, i) { el.style.setProperty("--d", (i * 85) + "ms"); });
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    els.forEach(function (el) { io.observe(el); });
  }

  /* -------- Counters -------- */
  function initCounters() {
    var counters = document.querySelectorAll(".count");
    if (reduced || !("IntersectionObserver" in window)) { counters.forEach(function (c) { c.textContent = (c.dataset.target || "") + (c.dataset.suffix || ""); }); return; }
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target, target = parseFloat(el.dataset.target || "0"), suffix = el.dataset.suffix || "", start = null;
        function step(ts) { if (start === null) start = ts; var p = Math.min((ts - start) / 1500, 1); var e = 1 - Math.pow(1 - p, 3); el.textContent = Math.round(target * e) + suffix; if (p < 1) requestAnimationFrame(step); else el.textContent = target + suffix; }
        requestAnimationFrame(step); cio.unobserve(el);
      });
    }, { threshold: 0.5 });
    counters.forEach(function (c) { cio.observe(c); });
  }

  /* -------- FAQ accordion -------- */
  var acc = document.getElementById("acc");
  if (acc) {
    acc.querySelectorAll(".acc__q").forEach(function (q) {
      q.addEventListener("click", function () {
        var item = q.closest(".acc__item");
        var a = item.querySelector(".acc__a");
        var isOpen = item.classList.contains("open");
        acc.querySelectorAll(".acc__item.open").forEach(function (it) { it.classList.remove("open"); it.querySelector(".acc__a").style.maxHeight = null; });
        if (!isOpen) { item.classList.add("open"); a.style.maxHeight = a.scrollHeight + "px"; }
      });
    });
  }

  /* -------- Hero parallax + 3D tilt (mouse) -------- */
  if (!reduced) {
    var hero = document.querySelector(".hero");
    var jar = document.querySelector(".hero__jar");
    var glow = document.querySelector(".hero__jarglow");
    var chip1 = document.querySelector(".hero__chip--1");
    var chip2 = document.querySelector(".hero__chip--2");
    if (hero && jar) {
      var tX = 0, tY = 0, cX = 0, cY = 0, active = false;
      hero.addEventListener("mousemove", function (e) {
        var r = hero.getBoundingClientRect();
        tX = (e.clientX - r.left) / r.width - 0.5;
        tY = (e.clientY - r.top) / r.height - 0.5;
        active = true;
      });
      hero.addEventListener("mouseleave", function () { tX = 0; tY = 0; });
      (function loop() {
        cX += (tX - cX) * 0.09;
        cY += (tY - cY) * 0.09;
        jar.style.transform =
          "perspective(900px) rotateY(" + (cX * 26) + "deg) rotateX(" + (-cY * 24) + "deg) " +
          "translate3d(" + (cX * 55) + "px," + (cY * 42) + "px,0) scale(1.04)";
        if (glow) glow.style.transform = "translate3d(" + (cX * -55) + "px," + (cY * -42) + "px,0)";
        if (chip1) chip1.style.transform = "translate3d(" + (cX * 34) + "px," + (cY * 30 - 6) + "px,0)";
        if (chip2) chip2.style.transform = "translate3d(" + (cX * -40) + "px," + (cY * -34 + 6) + "px,0)";
        requestAnimationFrame(loop);
      })();
    }
  }

  /* -------- Announcement marquee (duplicate for seamless loop) -------- */
  var at = document.getElementById("announceTrack");
  if (at && !reduced) at.innerHTML += at.innerHTML;

  /* -------- Footer year -------- */
  var y = document.getElementById("year"); if (y) y.textContent = String(new Date().getFullYear());

  /* -------- Init -------- */
  renderCart();
  initReveal();
  initCounters();
  onScroll();
})();

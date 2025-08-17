// ===== Page detection =====
const productContainer = document.querySelector(".product-list");
const isProductDetailPage = document.querySelector(".product-detail");
const isCartPage = document.querySelector(".cart");

if (productContainer) {
  displayProducts();
} else if (isProductDetailPage) {
  displayProductDetail();
} else if (isCartPage) {
  displayCart();
}
updateCartBadge(); // always sync badge

// ===== Helpers =====
function moneyToNumber(val) {
  // accepts "$100" or 100
  return typeof val === "number" ? val : parseFloat(String(val).replace(/[^0-9.]/g, ""));
}
function formatMoney(num) {
  return `$${Number(num).toFixed(2)}`;
}

// ===== Products Grid =====
function displayProducts() {
  products.forEach((product) => {
    const productCard = document.createElement("div");
    productCard.classList.add("product-card");
    productCard.innerHTML = `
      <div class="img-box">
        <img src="${product.colors[0].mainImage}" alt="${product.title}">
      </div>
      <h2 class="title">${product.title}</h2>
      <span class="price">${product.price}</span>
    `;
    productContainer.appendChild(productCard);

    const imgBox = productCard.querySelector(".img-box");
    imgBox.addEventListener("click", () => {
      sessionStorage.setItem("selectedProduct", JSON.stringify(product));
      window.location.href = "product-details.html";
    });
  });
}

// ===== Product Detail =====
function displayProductDetail() {
  const productData = JSON.parse(sessionStorage.getItem("selectedProduct"));
  if (!productData) return; // guard

  const titleEl = document.querySelector(".title");
  const priceEl = document.querySelector(".price");
  const descriptionEl = document.querySelector(".description");
  const mainImgContainer = document.querySelector(".main-img");
  const thumbnailContainer = document.querySelector(".thumbnail-list");
  const colorContainer = document.querySelector(".color-options");
  const sizeContainer = document.querySelector(".size-options");
  const addToCartBtn = document.querySelector("#add-to-cart");

  let selectedColor = productData.colors[0];
  let selectedSize = selectedColor.sizes[0];

  function updateProductDisplay(colorData) {
    if (!colorData.sizes.includes(selectedSize)) {
      selectedSize = colorData.sizes[0];
    }
    mainImgContainer.innerHTML = `<img src="${colorData.mainImage}" alt="${productData.title}">`;

    // thumbnails
    thumbnailContainer.innerHTML = "";
    const allThumbnails = [colorData.mainImage].concat(colorData.thumbnails.slice(0, 3));
    allThumbnails.forEach((thumb) => {
      const img = document.createElement("img");
      img.src = thumb;
      img.alt = "Thumbnail";
      thumbnailContainer.appendChild(img);
      img.addEventListener("click", () => {
        mainImgContainer.innerHTML = `<img src="${thumb}" alt="${productData.title}">`;
      });
    });

    // colors
    colorContainer.innerHTML = "";
    productData.colors.forEach((color) => {
      const img = document.createElement("img");
      img.src = color.mainImage;
      img.alt = color.name;
      if (color.name === colorData.name) img.classList.add("selected");
      colorContainer.appendChild(img);
      img.addEventListener("click", () => {
        selectedColor = color;
        updateProductDisplay(color);
      });
    });

    // sizes
    sizeContainer.innerHTML = "";
    colorData.sizes.forEach((size) => {
      const btn = document.createElement("button");
      btn.textContent = size;
      if (size === selectedSize) btn.classList.add("selected");
      sizeContainer.appendChild(btn);
      btn.addEventListener("click", () => {
        document.querySelectorAll(".size-options button").forEach((el) => el.classList.remove("selected"));
        btn.classList.add("selected");
        selectedSize = size;
      });
    });
  }

  titleEl.textContent = productData.title;
  priceEl.textContent = productData.price;
  descriptionEl.textContent = productData.description;
  updateProductDisplay(selectedColor);

  // ✅ pass the actual product object, not DOM
  addToCartBtn.addEventListener("click", () => {
    addToCart(productData, selectedColor, selectedSize);
  });
}

// ===== Cart Ops =====
function addToCart(product, color, size) {
  let cart = JSON.parse(sessionStorage.getItem("cart")) || [];

  const existingItem = cart.find(
    (item) => item.id === product.id && item.color === color.name && item.size === size
  );

  if (existingItem) {
    existingItem.quantity += 1;
  } else {
    cart.push({
      id: product.id,
      title: product.title,
      price: product.price, // keep original string like "$100"
      image: color.mainImage,
      color: color.name, // ✅ store color so it’s not undefined
      size: size,
      quantity: 1,
    });
  }

  sessionStorage.setItem("cart", JSON.stringify(cart));
  updateCartBadge();
}

function displayCart() {
  const cart = JSON.parse(sessionStorage.getItem("cart")) || [];
  const cartItemsContainer = document.querySelector(".cart-items");
  const subTotalEl = document.querySelector(".subtotal");
  const grandTotalEl = document.querySelector(".grand-total");

  cartItemsContainer.innerHTML = "";

  if (cart.length === 0) {
    cartItemsContainer.innerHTML = "<p>Your Cart is Empty</p>";
    subTotalEl.textContent = "$0.00";
    grandTotalEl.textContent = "$0.00";
    return;
  }

  let subtotal = 0;

  cart.forEach((item, index) => {
    const unitPrice = moneyToNumber(item.price);
    const itemTotal = unitPrice * item.quantity;
    subtotal += itemTotal;

    const cartItem = document.createElement("div");
    cartItem.classList.add("cart-item");
    cartItem.innerHTML = `
      <div class="product">
        <img src="${item.image}" alt="${item.title}">
        <div class="item-detail">
          <p>${item.title}</p>
          <div class="size-color-box">
            <span class="size">${item.size}</span>
            <span class="color">${item.color}</span>
          </div>
        </div>
      </div>
      <span class="price">${typeof item.price === "number" ? formatMoney(item.price) : item.price}</span>
      <div class="quantity">
        <input type="number" value="${item.quantity}" min="1" data-index="${index}">
      </div>
      <span class="total-price">${formatMoney(itemTotal)}</span>
      <button class="remove" data-index="${index}" aria-label="Remove item"><i class="ri-close-line"></i></button>
    `;
    cartItemsContainer.appendChild(cartItem);
  });

  subTotalEl.textContent = formatMoney(subtotal);
  grandTotalEl.textContent = formatMoney(subtotal); // delivery = free

  // bind actions after render
  removeCartItem();
  updateCartQuantity();
}

function removeCartItem() {
  document.querySelectorAll(".remove").forEach((button) => {
    button.addEventListener("click", function () {
      let cart = JSON.parse(sessionStorage.getItem("cart")) || [];
      const index = parseInt(this.getAttribute("data-index"), 10);
      if (!isNaN(index)) {
        cart.splice(index, 1);
        sessionStorage.setItem("cart", JSON.stringify(cart));
        displayCart();
        updateCartBadge();
      }
    });
  });
}

function updateCartQuantity() {
  document.querySelectorAll(".quantity input").forEach((input) => {
    input.addEventListener("change", function () {
      let cart = JSON.parse(sessionStorage.getItem("cart")) || [];
      let index = parseInt(this.getAttribute("data-index"), 10);
      let qty = parseInt(this.value, 10);
      if (!qty || qty < 1) qty = 1;
      if (!isNaN(index) && cart[index]) {
        cart[index].quantity = qty;
        sessionStorage.setItem("cart", JSON.stringify(cart));
        displayCart();
        updateCartBadge();
      }
    });
  });
}

function updateCartBadge() {
  const cart = JSON.parse(sessionStorage.getItem("cart")) || [];
  const cartCount = cart.reduce((total, item) => total + (item.quantity || 0), 0);
  const badge = document.querySelector(".cart-item-count");
  if (badge) {
    if (cartCount > 0) {
      badge.textContent = cartCount;
      badge.style.display = "block";
    } else {
      badge.style.display = "none";
    }
  }
}

/**
 * Rendert de showroomselectie vanuit data/fietsen.json.
 * De zaakvoerder beheert die lijst via Pages CMS (.pages.yml): deze file hoef je normaal niet te wijzigen.
 */
(async function () {
  const section = document.getElementById("uitgelicht");
  const grid = document.getElementById("featured-grid");
  if (!section || !grid) return;

  let bikes = [];
  try {
    const response = await fetch("/data/fietsen.json", { cache: "no-cache" });
    if (response.ok) bikes = (await response.json()).fietsen || [];
  } catch {
    /* Zonder lijst blijft de sectie verborgen */
  }

  /* Van laagste naar hoogste prijs, fietsen zonder prijs achteraan */
  const sortPrice = (bike) => Number(bike.prijs) || Infinity;
  bikes = bikes
    .filter((bike) => bike && bike.model && bike.foto)
    .sort((a, b) => (sortPrice(a) === sortPrice(b) ? 0 : sortPrice(a) - sortPrice(b)));

  if (!bikes.length) {
    section.hidden = true;
    return;
  }

  section.hidden = false;

  function imageSrc(image) {
    if (!image) return "";
    if (/^https?:\/\//i.test(image) || image.startsWith("/")) return image;
    if (image.includes("/")) return "/" + image.replace(/^\.\//, "");
    return "/assets/images/uitgelicht/" + image;
  }

  function formatPrice(price) {
    if (price == null || price === "") return "";
    const num = Number(price);
    if (Number.isNaN(num)) return String(price);
    return (
      "€\u00a0" +
      num.toLocaleString("nl-BE", {
        maximumFractionDigits: 0,
      })
    );
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* Logo's zonder witrand. rem is de hoogte, per merk gekozen zodat ze even zwaar ogen. */
  const BRAND_LOGOS = {
    Victoria: { file: "victoria", width: 748, height: 140, rem: 1.4 },
    Conway: { file: "conway", width: 1014, height: 119, rem: 1.1 },
    Norta: { file: "norta", width: 466, height: 108, rem: 1.55 },
    Oxford: { file: "oxford", width: 428, height: 74, rem: 1.35 },
    Qio: { file: "qio", width: 497, height: 210, rem: 1.85 },
    Trenergy: { file: "trenergy", width: 272, height: 54, rem: 1.7 },
  };

  function brandMarkup(brand) {
    const logo = BRAND_LOGOS[brand];
    if (!logo) {
      return brand
        ? '<p class="bike-card__brand bike-card__brand--text">' + escapeHtml(brand) + "</p>"
        : "";
    }
    return (
      '<p class="bike-card__brand"><img src="/assets/images/brands/card/' +
      logo.file +
      '.webp" alt="' +
      escapeHtml(brand) +
      '" loading="lazy" width="' +
      logo.width +
      '" height="' +
      logo.height +
      '" style="--logo-h: ' +
      logo.rem +
      'rem" /></p>'
    );
  }

  const fragment = document.createDocumentFragment();

  bikes.forEach((bike) => {
    const brand = (bike.merk || "").trim();
    const model = (bike.model || "").trim();
    const title = [brand, model].filter(Boolean).join(" ");
    const src = imageSrc(bike.foto);
    const priceLabel = formatPrice(bike.prijs);

    const brandHtml = brandMarkup(brand);

    const article = document.createElement("article");
    article.className = "bike-card";

    const mediaHtml =
      '<button type="button" class="bike-card__media" aria-label="Vergroot foto van ' +
      escapeHtml(title || "uitgelichte fiets") +
      '">' +
      '<img src="' +
      escapeHtml(src) +
      '" alt="' +
      escapeHtml(title || "Uitgelichte fiets") +
      '" loading="lazy" width="640" height="400" />' +
      "</button>";

    article.innerHTML =
      mediaHtml +
      '<div class="bike-card__body">' +
      brandHtml +
      '<div class="bike-card__meta">' +
      (model
        ? "<h4>" +
          /* Typenummers zoals B-4050 niet afbreken op het koppelteken */
          escapeHtml(model).replace(/\S+-\S+/g, '<span class="bike-card__nowrap">$&</span>') +
          "</h4>"
        : "") +
      (priceLabel
        ? '<p class="bike-card__price">' + escapeHtml(priceLabel) + "</p>"
        : "") +
      "</div>" +
      "</div>";

    fragment.appendChild(article);
  });

  grid.replaceChildren(fragment);

  /* Productfoto's hebben elk een andere witrand. Meet waar de fiets staat, zodat
     alle fietsen even groot zijn en met de wielen op de vloerlijn staan. */
  function fitBike(img) {
    const nw = img.naturalWidth;
    const nh = img.naturalHeight;
    if (!nw || !nh) return;
    const w = 240;
    const h = Math.round((w * nh) / nw);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    let data;
    try {
      ctx.drawImage(img, 0, 0, w, h);
      data = ctx.getImageData(0, 0, w, h).data;
    } catch {
      return; /* foto van een ander domein: gewone weergave */
    }
    let x0 = w, x1 = -1, y0 = h, y1 = -1;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        /* Donker genoeg om fiets te zijn, niet de zachte schaduw */
        if (data[i + 3] > 60 && Math.min(data[i], data[i + 1], data[i + 2]) < 120) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
      }
    }
    if (x1 <= x0 || y1 <= y0) return;
    /* Alles in delen van de kaderbreedte; het kader is 3:2 */
    const boxH = 2 / 3;
    const scale = Math.min(0.82 / ((x1 - x0 + 1) / w), (boxH * 0.9) / ((y1 - y0 + 1) / w));
    img.style.width = scale * 100 + "%";
    img.style.left = (0.46 - (scale * (x0 + x1 + 1)) / 2 / w) * 100 + "%";
    img.style.bottom = ((-scale * (h - y1 - 1)) / w / boxH) * 100 + "%";
    img.classList.add("is-fitted");
  }

  /* Maakt de witte fotoachtergrond echt transparant. mix-blend-mode alleen volstaat niet:
     iOS Safari kan die negeren, waardoor rond elke fiets een wit vlak staat. */
  async function cutOutWhite(img) {
    const scale = Math.min(1, 1400 / img.naturalWidth);
    const w = Math.round(img.naturalWidth * scale);
    const h = Math.round(img.naturalHeight * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const pixels = ctx.getImageData(0, 0, w, h);
    const d = pixels.data;
    for (let i = 0; i < d.length; i += 4) {
      /* Bijna-wit telt als wit. Hoe lichter de pixel, hoe transparanter: zo blijft de schaduw zacht. */
      const r = Math.min(255, d[i] * 1.04);
      const g = Math.min(255, d[i + 1] * 1.04);
      const b = Math.min(255, d[i + 2] * 1.04);
      const white = Math.min(r, g, b);
      const alpha = 255 - white;
      d[i] = alpha ? ((r - white) * 255) / alpha : 0;
      d[i + 1] = alpha ? ((g - white) * 255) / alpha : 0;
      d[i + 2] = alpha ? ((b - white) * 255) / alpha : 0;
      d[i + 3] = alpha;
    }
    ctx.putImageData(pixels, 0, 0);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) return;
    /* De vergrote weergave blijft de originele foto gebruiken */
    img.dataset.full = img.currentSrc || img.src;
    img.src = URL.createObjectURL(blob);
    img.classList.add("is-cutout");
    await img.decode();
  }

  async function prepareBike(img) {
    try {
      /* Safari meldt "load" soms voor de foto gedecodeerd is; dan is het canvas nog leeg */
      await img.decode();
    } catch {
      /* gewoon verder proberen */
    }
    fitBike(img);
    try {
      await cutOutWhite(img);
    } catch {
      /* foto van een ander domein: mix-blend-mode in de CSS vangt dit op */
    }
    img.classList.add("is-ready");
  }

  grid.querySelectorAll(".bike-card__media img").forEach((img) => {
    if (img.complete && img.naturalWidth) prepareBike(img);
    else {
      img.addEventListener("load", () => prepareBike(img), { once: true });
      img.addEventListener("error", () => img.classList.add("is-ready"), { once: true });
    }
  });

  /* Lightbox for featured bike photos */
  (function initFeaturedLightbox() {
    let activeOverlay = null;
    let lastFocus = null;
    let onKey = null;

    function closeLightbox() {
      if (!activeOverlay) return;
      const overlay = activeOverlay;
      activeOverlay = null;
      if (onKey) {
        document.removeEventListener("keydown", onKey);
        onKey = null;
      }
      document.body.style.overflow = "";
      overlay.remove();
      if (lastFocus && typeof lastFocus.focus === "function") {
        lastFocus.focus();
      }
      lastFocus = null;
    }

    function openLightbox(src, alt, caption) {
      if (!src) return;
      closeLightbox();
      lastFocus = document.activeElement;

      const overlay = document.createElement("div");
      overlay.className = "bike-lightbox";
      overlay.setAttribute("role", "dialog");
      overlay.setAttribute("aria-modal", "true");
      overlay.setAttribute("aria-label", caption || alt || "Vergrote fietsfoto");

      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "bike-lightbox__close";
      closeBtn.setAttribute("aria-label", "Sluiten");
      closeBtn.textContent = "\u00D7";

      const figure = document.createElement("figure");
      figure.className = "bike-lightbox__figure";

      const img = document.createElement("img");
      img.className = "bike-lightbox__img";
      img.src = src;
      img.alt = alt || "";

      figure.appendChild(img);
      if (caption) {
        const figcaption = document.createElement("figcaption");
        figcaption.className = "bike-lightbox__caption";
        figcaption.textContent = caption;
        figure.appendChild(figcaption);
      }

      overlay.appendChild(closeBtn);
      overlay.appendChild(figure);
      document.body.appendChild(overlay);
      document.body.style.overflow = "hidden";
      activeOverlay = overlay;
      closeBtn.focus();

      onKey = (e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          closeLightbox();
        }
      };
      document.addEventListener("keydown", onKey);

      closeBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        closeLightbox();
      });
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) closeLightbox();
      });
    }

    section.addEventListener("click", (e) => {
      const trigger = e.target.closest(".bike-card__media");
      if (!trigger || !section.contains(trigger)) return;
      const img = trigger.querySelector("img");
      if (!img) return;
      const card = trigger.closest(".bike-card");
      const modelEl = card && card.querySelector("h4");
      const brandEl =
        card && card.querySelector(".bike-card__brand img, .bike-card__brand--text");
      const brand =
        (brandEl && (brandEl.getAttribute("alt") || brandEl.textContent || "").trim()) ||
        "";
      const model = (modelEl && modelEl.textContent.trim()) || "";
      const caption = [brand, model].filter(Boolean).join(" ");
      openLightbox(img.dataset.full || img.currentSrc || img.src, img.alt, caption);
    });
  })();
})();

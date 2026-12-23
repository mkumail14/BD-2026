const firebaseConfig = {
  apiKey: "AIzaSyDNNVKlafvB6Qdh2G4wjxwUQzKQlYTiw54",
  authDomain: "hz-bd-2026.firebaseapp.com",
  projectId: "hz-bd-2026",
  storageBucket: "hz-bd-2026.firebasestorage.app",
  messagingSenderId: "708595693079",
  appId: "1:708595693079:web:bede92ef3b7e0220be0e52",
  measurementId: "G-MTPMBWN1MZ"
};

const soloPhotos = [
  { src: "Solo/1.jpg", caption: "Pure sunshine 🐾" },
  { src: "Solo/2.jpg", caption: "Sweetest smile ✨" },
  { src: "Solo/3.jpg", caption: "20 & glowing 🌸" },
  { src: "Solo/4.jpg", caption: "Cutest vibe 💖" },
  { src: "Solo/5.jpg", caption: "Warmest heart 🐱" },
  { src: "Solo/6.jpg", caption: "Always radiant ✨" }
];

const duoPhotos = [
  { src: "duo/1.jpg", caption: "Favorite laughs together 🐾" },
  { src: "duo/2.jpg", caption: "Side by side always 💗" },
  { src: "duo/3.jpg", caption: "To many more memories ✨" }
];

const allImages = [
  "Solo/1.jpg",
  "Solo/2.jpg",
  "Solo/3.jpg",
  "Solo/4.jpg",
  "Solo/5.jpg",
  "Solo/6.jpg",
  "Solo/7.jpg",
  "duo/1.jpg",
  "duo/2.jpg",
  "duo/3.jpg"
];

const SECTIONS = ["welcome", "solo", "memories", "wish"];
const sessionId = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

const sectionMs = {
  welcome: 0,
  solo: 0,
  memories: 0,
  wish: 0
};

const slideMs = {
  "duo/1.jpg": 0,
  "duo/2.jpg": 0,
  "duo/3.jpg": 0
};

const imageMs = Object.fromEntries(allImages.map((src) => [src, 0]));
const visibleImages = new Set();

let activeSection = "welcome";
let activeStartedAt = Date.now();
let lastImageTick = Date.now();
let currentSlide = 0;
let focusedImage = null;
let db = null;

function initFirebase() {
  const hasConfig = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);
  if (!hasConfig || typeof firebase === "undefined") {
    return;
  }
  if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
  }
  if (typeof firebase.analytics === "function") {
    firebase.analytics();
  }
  db = firebase.firestore();
}

function setDoc(docRef, data, options) {
  return docRef.set(data, options);
}

function flushActiveTime() {
  if (document.visibilityState === "hidden") {
    return;
  }
  const now = Date.now();

  if (activeStartedAt !== null) {
    sectionMs[activeSection] += Math.max(0, now - activeStartedAt);
    activeStartedAt = now;
  }

  if (lastImageTick !== null) {
    const delta = Math.max(0, now - lastImageTick);
    lastImageTick = now;

    if (focusedImage && imageMs[focusedImage] !== undefined) {
      imageMs[focusedImage] += delta;
      if (slideMs[focusedImage] !== undefined) {
        slideMs[focusedImage] += delta;
      }
      return;
    }

    if (activeSection === "memories") {
      const slideSrc = duoPhotos[currentSlide].src;
      slideMs[slideSrc] += delta;
      imageMs[slideSrc] += delta;
      return;
    }

    visibleImages.forEach((src) => {
      if (imageMs[src] !== undefined) {
        imageMs[src] += delta;
      }
    });
  }
}

function toSecondsMap(msMap) {
  const out = {};
  Object.keys(msMap).forEach((key) => {
    out[key] = Math.round(msMap[key] / 1000);
  });
  return out;
}

function buildAnalyticsPayload() {
  const sections = toSecondsMap(sectionMs);
  const slides = toSecondsMap(slideMs);
  const images = toSecondsMap(imageMs);
  const totalSeconds =
    sections.welcome + sections.solo + sections.memories + sections.wish;

  return {
    sessionId,
    name: "Hibah Zehra",
    currentSection: activeSection,
    currentSlide: activeSection === "memories" ? duoPhotos[currentSlide].src : null,
    focusedImage: focusedImage || null,
    totalSeconds,
    sections,
    slides,
    images,
    updatedAt: new Date().toISOString()
  };
}

function syncAnalytics() {
  flushActiveTime();
  if (!db) {
    return;
  }
  const docRef = db.collection("visits").doc(sessionId);
  const payload = buildAnalyticsPayload();
  setDoc(docRef, payload, { merge: true }).catch(() => {});
}

function shuffleArray(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function renderBackgroundCollage() {
  const container = document.getElementById("bg-collage");
  const picks = shuffleArray(allImages).slice(0, 9);
  container.innerHTML = picks
    .map((src) => {
      const tilt = ((Math.random() - 0.5) * 10).toFixed(1);
      return `
        <div class="bg-tile" style="--tilt: ${tilt}deg;">
          <img src="${src}" alt="" loading="lazy" />
        </div>
      `;
    })
    .join("");
}

function renderSoloGallery() {
  const grid = document.getElementById("solo-grid");
  grid.innerHTML = soloPhotos
    .map(
      (item, index) => `
        <figure class="photo-card">
          <div class="photo-frame">
            <img
              src="${item.src}"
              alt="Hibah Zehra photo ${index + 1}"
              class="zoomable"
              data-track-img="${item.src}"
              data-caption="${item.caption}"
              loading="lazy"
            />
          </div>
          <figcaption class="photo-caption">${item.caption}</figcaption>
        </figure>
      `
    )
    .join("");
}

function renderMemoriesSlider() {
  const track = document.getElementById("memories-track");
  const dots = document.getElementById("slider-dots");

  track.innerHTML = duoPhotos
    .map(
      (item, index) => `
        <figure class="slide-card">
          <div class="slide-frame">
            <img
              src="${item.src}"
              alt="Memory ${index + 1}"
              class="zoomable"
              data-caption="${item.caption}"
              loading="lazy"
            />
          </div>
          <figcaption class="slide-caption">${item.caption}</figcaption>
        </figure>
      `
    )
    .join("");

  dots.innerHTML = duoPhotos
    .map(
      (_, index) =>
        `<button type="button" class="slider-dot${index === 0 ? " active" : ""}" data-slide="${index}" aria-label="Go to memory ${index + 1}"></button>`
    )
    .join("");

  updateSlider();
}

function updateSlider() {
  const track = document.getElementById("memories-track");
  const dots = document.querySelectorAll(".slider-dot");
  track.style.transform = `translateX(-${currentSlide * 100}%)`;
  dots.forEach((dot, idx) => {
    dot.classList.toggle("active", idx === currentSlide);
  });
}

function moveSlide(step) {
  flushActiveTime();
  const total = duoPhotos.length;
  currentSlide = (currentSlide + step + total) % total;
  updateSlider();
  syncAnalytics();
}

function setupImageVisibilityObserver() {
  if (!("IntersectionObserver" in window)) {
    return;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      flushActiveTime();
      entries.forEach((entry) => {
        const src = entry.target.dataset.trackImg;
        const page = entry.target.closest(".page");
        const isOnActivePage = page && page.dataset.section === activeSection;
        if (entry.isIntersecting && isOnActivePage) {
          visibleImages.add(src);
        } else {
          visibleImages.delete(src);
        }
      });
    },
    { threshold: 0.4 }
  );

  document.querySelectorAll("[data-track-img]").forEach((img) => {
    observer.observe(img);
  });
}

function refreshVisibleImagesForSection(sectionName) {
  visibleImages.clear();
  document
    .querySelectorAll(`#${sectionName} [data-track-img]`)
    .forEach((img) => {
      const rect = img.getBoundingClientRect();
      if (rect.bottom > 0 && rect.top < window.innerHeight) {
        visibleImages.add(img.dataset.trackImg);
      }
    });
}

function goToSection(nextSection) {
  if (!SECTIONS.includes(nextSection) || nextSection === activeSection) {
    return;
  }

  flushActiveTime();

  const prevEl = document.getElementById(activeSection);
  const nextEl = document.getElementById(nextSection);

  prevEl.classList.remove("visible");
  setTimeout(() => {
    prevEl.classList.remove("active");
    nextEl.classList.add("active");
    requestAnimationFrame(() => {
      nextEl.classList.add("visible");
      refreshVisibleImagesForSection(nextSection);
    });
  }, 180);

  activeSection = nextSection;
  activeStartedAt = document.visibilityState === "hidden" ? null : Date.now();
  lastImageTick = document.visibilityState === "hidden" ? null : Date.now();

  document.querySelectorAll(".step-dot").forEach((dot) => {
    dot.classList.toggle("active", dot.dataset.step === nextSection);
  });

  if (nextSection === "wish") {
    launchParticles(18);
  }

  syncAnalytics();
}

function openLightbox(src, caption) {
  flushActiveTime();
  focusedImage = src;
  const lightbox = document.getElementById("lightbox");
  document.getElementById("lightbox-img").src = src;
  document.getElementById("lightbox-caption").textContent = caption || "";
  lightbox.classList.add("open");
  lightbox.setAttribute("aria-hidden", "false");
  syncAnalytics();
}

function closeLightbox() {
  if (!focusedImage) {
    return;
  }
  flushActiveTime();
  focusedImage = null;
  const lightbox = document.getElementById("lightbox");
  lightbox.classList.remove("open");
  lightbox.setAttribute("aria-hidden", "true");
  syncAnalytics();
}

function launchParticles(count) {
  const layer = document.getElementById("confetti-layer");
  const symbols = ["🐾", "💗", "🐱", "✨", "🌸"];

  for (let i = 0; i < count; i += 1) {
    const node = document.createElement("span");
    node.className = "particle";
    node.textContent = symbols[Math.floor(Math.random() * symbols.length)];
    node.style.left = `${Math.random() * 100}%`;
    node.style.fontSize = `${14 + Math.random() * 12}px`;
    node.style.animationDuration = `${4.2 + Math.random() * 3.4}s`;
    node.style.animationDelay = `${Math.random() * 1.2}s`;
    node.style.setProperty("--drift", `${(Math.random() - 0.5) * 80}px`);
    node.style.setProperty("--spin", `${(Math.random() - 0.5) * 240}deg`);
    layer.appendChild(node);
    node.addEventListener("animationend", () => node.remove());
  }
}

function bindEvents() {
  document.querySelectorAll("[data-next]").forEach((btn) => {
    btn.addEventListener("click", () => goToSection(btn.dataset.next));
  });

  document.querySelectorAll("[data-prev]").forEach((btn) => {
    btn.addEventListener("click", () => goToSection(btn.dataset.prev));
  });

  document.querySelectorAll(".step-dot").forEach((dot) => {
    dot.addEventListener("click", () => goToSection(dot.dataset.step));
  });

  document.getElementById("kitty-tap").addEventListener("click", () => {
    launchParticles(10);
  });

  document.getElementById("slide-prev").addEventListener("click", () => moveSlide(-1));
  document.getElementById("slide-next").addEventListener("click", () => moveSlide(1));

  document.getElementById("slider-dots").addEventListener("click", (event) => {
    const target = event.target.closest("[data-slide]");
    if (!target) {
      return;
    }
    flushActiveTime();
    currentSlide = Number(target.dataset.slide);
    updateSlider();
    syncAnalytics();
  });

  document.addEventListener("click", (event) => {
    const img = event.target.closest(".zoomable");
    if (!img) {
      return;
    }
    const src = img.getAttribute("src");
    const caption = img.dataset.caption || img.alt || "";
    openLightbox(src, caption);
  });

  document.getElementById("lightbox-close").addEventListener("click", closeLightbox);
  document.getElementById("lightbox").addEventListener("click", (event) => {
    if (event.target.id === "lightbox") {
      closeLightbox();
    }
  });

  const track = document.getElementById("memories-track");
  let touchStartX = 0;
  track.addEventListener("touchstart", (e) => {
    touchStartX = e.touches[0].clientX;
  }, { passive: true });
  track.addEventListener("touchend", (e) => {
    const deltaX = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(deltaX) > 40) {
      moveSlide(deltaX < 0 ? 1 : -1);
    }
  }, { passive: true });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      syncAnalytics();
      activeStartedAt = null;
      lastImageTick = null;
    } else {
      activeStartedAt = Date.now();
      lastImageTick = Date.now();
    }
  });

  window.addEventListener("beforeunload", () => {
    syncAnalytics();
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initFirebase();
  renderBackgroundCollage();
  renderSoloGallery();
  renderMemoriesSlider();
  setupImageVisibilityObserver();
  bindEvents();

  const initialPage = document.getElementById("welcome");
  requestAnimationFrame(() => {
    initialPage.classList.add("visible");
    refreshVisibleImagesForSection("welcome");
  });

  launchParticles(14);
  setInterval(syncAnalytics, 10000);
});

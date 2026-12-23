const firebaseConfig = {
  apiKey: "AIzaSyDNNVKlafvB6Qdh2G4wjxwUQzKQlYTiw54",
  authDomain: "hz-bd-2026.firebaseapp.com",
  projectId: "hz-bd-2026",
  storageBucket: "hz-bd-2026.firebasestorage.app",
  messagingSenderId: "708595693079",
  appId: "1:708595693079:web:bede92ef3b7e0220be0e52",
  measurementId: "G-MTPMBWN1MZ"
};

if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}

const db = firebase.firestore();

function formatSeconds(sec) {
  const value = Number(sec) || 0;
  if (value < 60) {
    return `${value}s`;
  }
  const mins = Math.floor(value / 60);
  const rem = value % 60;
  return `${mins}m ${rem}s`;
}

function formatDate(iso) {
  if (!iso) {
    return "Unknown time";
  }
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return iso;
  }
  return d.toLocaleString();
}

function renderSummary(visits) {
  document.getElementById("stat-visits").textContent = String(visits.length);

  let totalSec = 0;
  const sectionTotals = {};
  const imageTotals = {};

  visits.forEach((v) => {
    totalSec += Number(v.totalSeconds) || 0;
    const secs = v.sections || {};
    Object.keys(secs).forEach((k) => {
      sectionTotals[k] = (sectionTotals[k] || 0) + (Number(secs[k]) || 0);
    });
    const imgs = v.images || {};
    Object.keys(imgs).forEach((k) => {
      imageTotals[k] = (imageTotals[k] || 0) + (Number(imgs[k]) || 0);
    });
  });

  document.getElementById("stat-time").textContent = formatSeconds(totalSec);

  const topSection = Object.entries(sectionTotals).sort((a, b) => b[1] - a[1])[0];
  document.getElementById("stat-section").textContent =
    topSection && topSection[1] > 0 ? `${topSection[0]} (${formatSeconds(topSection[1])})` : "-";

  const topPhoto = Object.entries(imageTotals).sort((a, b) => b[1] - a[1])[0];
  document.getElementById("stat-photo").textContent =
    topPhoto && topPhoto[1] > 0 ? `${topPhoto[0]} (${formatSeconds(topPhoto[1])})` : "-";
}

function renderVisits(visits) {
  const list = document.getElementById("visits-list");
  const status = document.getElementById("status-msg");

  if (!visits.length) {
    status.textContent = "No visits recorded yet.";
    list.innerHTML = "";
    return;
  }

  status.textContent = `Showing ${visits.length} live session(s).`;

  list.innerHTML = visits
    .map((v) => {
      const sections = v.sections || {};
      const slides = v.slides || {};
      const images = v.images || {};

      const sectionHtml = ["welcome", "solo", "memories", "wish"]
        .map(
          (key) => `
            <div class="metric-chip">
              <span>${key}</span>
              <strong>${formatSeconds(sections[key])}</strong>
            </div>
          `
        )
        .join("");

      const slideHtml = Object.keys(slides).length
        ? Object.entries(slides)
            .map(
              ([src, sec]) => `
                <div class="image-chip">
                  <img src="../${src}" alt="${src}" />
                  <div class="image-chip-info">
                    <span>${src}</span>
                    <strong>${formatSeconds(sec)}</strong>
                  </div>
                </div>
              `
            )
            .join("")
        : `<div class="metric-chip"><span>No slide data</span><strong>0s</strong></div>`;

      const imageHtml = Object.keys(images).length
        ? Object.entries(images)
            .map(
              ([src, sec]) => `
                <div class="image-chip">
                  <img src="../${src}" alt="${src}" />
                  <div class="image-chip-info">
                    <span>${src}</span>
                    <strong>${formatSeconds(sec)}</strong>
                  </div>
                </div>
              `
            )
            .join("")
        : `<div class="metric-chip"><span>No image data</span><strong>0s</strong></div>`;

      return `
        <article class="visit-card">
          <div class="visit-top">
            <div>
              <div class="visit-time">${formatDate(v.updatedAt)}</div>
              <div class="visit-id">Session: ${v.sessionId || "-"}</div>
            </div>
            <div class="badge-row">
              <span class="pill">Total: ${formatSeconds(v.totalSeconds)}</span>
              <span class="pill">Section: ${v.currentSection || "-"}</span>
              ${v.currentSlide ? `<span class="pill">Slide: ${v.currentSlide}</span>` : ""}
              ${v.focusedImage ? `<span class="pill">Zoom: ${v.focusedImage}</span>` : ""}
            </div>
          </div>

          <p class="block-title">Sections</p>
          <div class="metrics-grid">${sectionHtml}</div>

          <p class="block-title">Memories Slides</p>
          <div class="image-metrics">${slideHtml}</div>

          <p class="block-title">All Photos</p>
          <div class="image-metrics">${imageHtml}</div>
        </article>
      `;
    })
    .join("");
}

function loadVisits() {
  const status = document.getElementById("status-msg");
  status.textContent = "Loading visits...";
  db.collection("visits")
    .orderBy("updatedAt", "desc")
    .get()
    .then((snapshot) => {
      const visits = snapshot.docs.map((doc) => doc.data());
      renderSummary(visits);
      renderVisits(visits);
    })
    .catch((err) => {
      status.textContent = `Error reading Firestore: ${err.message}`;
    });
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("refresh-btn").addEventListener("click", loadVisits);

  db.collection("visits")
    .orderBy("updatedAt", "desc")
    .onSnapshot(
      (snapshot) => {
        const visits = snapshot.docs.map((doc) => doc.data());
        renderSummary(visits);
        renderVisits(visits);
      },
      (err) => {
        document.getElementById("status-msg").textContent =
          `Error reading Firestore: ${err.message}`;
      }
    );
});

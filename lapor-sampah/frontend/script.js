const API_BASE = window.location.origin;

const reportForm = document.getElementById("reportForm");
const reportsList = document.getElementById("reportsList");
const formMessage = document.getElementById("formMessage");
const submitBtn = document.getElementById("submitBtn");
const refreshBtn = document.getElementById("refreshBtn");
const totalReportsEl = document.getElementById("totalReports");
const todayReportsEl = document.getElementById("todayReports");

async function fetchReports() {
  try {
    const response = await fetch(`${API_BASE}/laporan`);
    if (!response.ok) throw new Error("Gagal mengambil data laporan");

    const reports = await response.json();
    renderReports(reports);
    updateStats(reports);
  } catch (error) {
    reportsList.innerHTML = `<p class="empty-state">${error.message}</p>`;
  }
}

function renderReports(reports) {
  if (!Array.isArray(reports) || reports.length === 0) {
    reportsList.innerHTML = `<p class="empty-state">Belum ada laporan.</p>`;
    return;
  }

  reportsList.innerHTML = reports
    .slice()
    .reverse()
    .map((report) => {
      const createdAt = new Date(report.createdAt).toLocaleString("id-ID");
      const safeDescription = sanitizeText(report.deskripsi);
      return `
        <article class="report-item">
          <img src="${API_BASE}${report.fotoUrl}" alt="Foto laporan sampah">
          <div class="report-content">
            <p>${safeDescription}</p>
            <small>${createdAt}</small>
          </div>
        </article>
      `;
    })
    .join("");
}

function updateStats(reports) {
  totalReportsEl.textContent = reports.length;

  const today = new Date();
  const todayCount = reports.filter((report) => {
    const createdDate = new Date(report.createdAt);
    return (
      createdDate.getDate() === today.getDate() &&
      createdDate.getMonth() === today.getMonth() &&
      createdDate.getFullYear() === today.getFullYear()
    );
  }).length;

  todayReportsEl.textContent = todayCount;
}

function sanitizeText(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

reportForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const deskripsi = document.getElementById("deskripsi").value.trim();
  const fotoFile = document.getElementById("foto").files[0];

  if (!deskripsi || !fotoFile) {
    formMessage.textContent = "Deskripsi dan foto wajib diisi.";
    formMessage.className = "message error";
    return;
  }

  const formData = new FormData();
  formData.append("deskripsi", deskripsi);
  formData.append("foto", fotoFile);

  submitBtn.disabled = true;
  submitBtn.textContent = "Mengirim...";

  try {
    const response = await fetch(`${API_BASE}/laporan`, {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      const payload = await response.json();
      throw new Error(payload.message || "Gagal mengirim laporan");
    }

    reportForm.reset();
    formMessage.textContent = "Laporan berhasil dikirim.";
    formMessage.className = "message success";
    await fetchReports();
  } catch (error) {
    formMessage.textContent = error.message;
    formMessage.className = "message error";
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Kirim Laporan";
  }
});

refreshBtn.addEventListener("click", fetchReports);

fetchReports();

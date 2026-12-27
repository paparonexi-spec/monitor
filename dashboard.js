const $ = (id) => document.getElementById(id);

async function api(path, options = {}) {
  const response = await fetch(`/api${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) }
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || result.success === false) {
    throw new Error(result.message || `Request gagal (${response.status})`);
  }
  return result.data;
}

function setText(id, value) {
  $(id).textContent = value ?? 0;
}

async function loadDashboard() {
  try {
    const data = await api("/dashboard");
    const d = data?.summary || data?.dashboard || data || {};
    setText("totalData", d.totalData ?? d.total ?? d.totalMonitoring ?? 0);
    setText("totalNotifications", d.totalNotifications ?? d.notificationsSuccess ?? d.notifikasiBerhasil ?? 0);
    setText("totalActivities", d.totalActivities ?? d.activities ?? d.aktivitasTercatat ?? 0);
    setText("needsReview", d.needsReview ?? d.needReview ?? d.perluDiperiksa ?? 0);
    $("gasState").textContent = "Terhubung";
  } catch (error) {
    $("gasState").textContent = "Belum terhubung";
    console.warn("Dashboard:", error.message);
  }
}

async function loadRecords() {
  const body = $("recordsBody");
  body.innerHTML = '<tr><td colspan="4" class="empty">Memuat data...</td></tr>';
  try {
    const result = await api("/records");
    const records = Array.isArray(result) ? result : (result.records || result.data || []);
    if (!records.length) {
      body.innerHTML = '<tr><td colspan="4" class="empty">Belum ada data monitoring.</td></tr>';
      return;
    }
    body.replaceChildren();
    records.forEach((record) => {
      const tr = document.createElement("tr");
      [record.nama ?? record.name, record.kategori ?? record.category, record.status, record.tanggal ?? record.date]
        .forEach((value) => {
          const td = document.createElement("td");
          td.textContent = value ?? "—";
          tr.appendChild(td);
        });
      body.appendChild(tr);
    });
  } catch (error) {
    body.innerHTML = `<tr><td colspan="4" class="empty"></td></tr>`;
    body.querySelector(".empty").textContent = error.message;
  }
}

$("refreshButton").addEventListener("click", loadDashboard);
$("loadRecords").addEventListener("click", loadRecords);

$("telegramForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const feedback = $("telegramFeedback");
  const button = event.currentTarget.querySelector("button[type=submit]");
  feedback.className = "feedback";
  feedback.textContent = "Mengirim pesan...";
  button.disabled = true;
  try {
    await api("/notifications/telegram", {
      method: "POST",
      body: JSON.stringify({
        chatId: $("chatId").value.trim() || undefined,
        message: $("message").value.trim()
      })
    });
    feedback.className = "feedback success";
    feedback.textContent = "Pesan berhasil dikirim ke Telegram.";
    $("message").value = "";
  } catch (error) {
    feedback.className = "feedback error";
    feedback.textContent = error.message;
  } finally {
    button.disabled = false;
  }
});

loadDashboard();

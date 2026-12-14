
const form = document.getElementById("form");
const result = document.getElementById("result");
const sendButton = document.getElementById("sendButton");

let logs = [];

function updateStats() {
    document.getElementById("total").textContent = logs.length;

    document.getElementById("sent").textContent =
        logs.filter(x => x.status === "accepted").length;

    document.getElementById("pending").textContent =
        logs.filter(x => x.status === "pending").length;

    document.getElementById("failed").textContent =
        logs.filter(x => x.status === "failed").length;
}

function renderLogs() {
    const tbody = document.getElementById("logs");
    tbody.replaceChildren();

    logs.forEach(item => {
        const tr = document.createElement("tr");

        [
            item.time,
            item.phone,
            item.category,
            item.message,
            item.status
        ].forEach(value => {
            const td = document.createElement("td");
            td.textContent = value;
            tr.appendChild(td);
        });

        tbody.appendChild(tr);
    });

    updateStats();
}

form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const phone = document.getElementById("phone").value.trim();
    const category = document.getElementById("category").value;
    const message = document.getElementById("message").value.trim();

    if (!/^62\d{8,15}$/.test(phone)) {
        result.textContent = "Gunakan format nomor internasional, contoh 62812xxxxxxxx.";
        return;
    }

    if (!message) {
        result.textContent = "Isi pesan tidak boleh kosong.";
        return;
    }

    sendButton.disabled = true;
    sendButton.textContent = "Mengirim...";

    result.textContent = "Menghubungi WhatsApp Cloud API...";

    const log = {
        time: new Date().toLocaleString("id-ID"),
        phone,
        category,
        message,
        status: "pending"
    };

    try {
        const response = await fetch("/send-message", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                to: phone,
                message
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.error?.error?.message ||
                data.error?.message ||
                "Pengiriman gagal"
            );
        }

        log.status = "accepted";
        log.messageId = data.data?.messages?.[0]?.id || "";

        result.textContent =
            "Berhasil diterima API Meta. ID: " + log.messageId;

    } catch (error) {

        log.status = "failed";
        result.textContent = "Gagal mengirim: " + error.message;

    } finally {

        logs.unshift(log);
        renderLogs();

        sendButton.disabled = false;
        sendButton.textContent = "Kirim WhatsApp →";
    }
});

document.getElementById("clear").addEventListener("click", () => {
    logs = [];
    renderLogs();
    result.textContent = "Riwayat dashboard dibersihkan.";
});

document.getElementById("export").addEventListener("click", () => {

    const header = ["Waktu", "Nomor", "Kategori", "Pesan", "Status"];

    const rows = logs.map(item => [
        item.time,
        item.phone,
        item.category,
        item.message,
        item.status
    ]);

    const csv = [header, ...rows]
        .map(row => row.map(value =>
            '"' + String(value).replace(/"/g, '""') + '"'
        ).join(","))
        .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
        type: "text/csv;charset=utf-8"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "riwayat-whatsapp.csv";
    link.click();

    URL.revokeObjectURL(url);
});

document.getElementById("add").addEventListener("click", () => {

    const phone = prompt("Masukkan nomor WhatsApp:");

    if (!phone) return;

    const name = prompt("Masukkan nama kontak:");

    if (!name) return;

    const contact = document.createElement("div");
    contact.className = "contact";

    const initial = document.createElement("b");
    initial.textContent = name.substring(0, 2).toUpperCase();

    const info = document.createElement("span");

    const strong = document.createElement("strong");
    strong.textContent = name;

    const small = document.createElement("small");
    small.textContent = phone;

    const active = document.createElement("i");
    active.textContent = "Aktif";

    info.append(strong, small);
    contact.append(initial, info, active);

    document.getElementById("contactList").appendChild(contact);

});

updateStats();

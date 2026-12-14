
import express from "express";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(express.json({ limit: "20kb" }));
app.use(express.static(path.join(__dirname, "public")));

// Endpoint pengiriman WhatsApp
app.post("/send-message", async (req, res) => {
    try {
        const { to, message } = req.body;

        if (!to || !message) {
            return res.status(400).json({
                success: false,
                error: {
                    message: "Nomor dan pesan wajib diisi."
                }
            });
        }

        if (!/^62\d{8,15}$/.test(to)) {
            return res.status(400).json({
                success: false,
                error: {
                    message: "Format nomor WhatsApp tidak valid."
                }
            });
        }

        if (typeof message !== "string" || message.length > 4096) {
            return res.status(400).json({
                success: false,
                error: {
                    message: "Pesan tidak valid atau terlalu panjang."
                }
            });
        }

        const token = process.env.WHATSAPP_TOKEN;
        const phoneNumberId = process.env.PHONE_NUMBER_ID;

        if (!token || !phoneNumberId) {
            return res.status(500).json({
                success: false,
                error: {
                    message: "Konfigurasi Meta belum lengkap."
                }
            });
        }

        const response = await fetch(
            `https://graph.facebook.com/v25.0/${phoneNumberId}/messages`,
            {
                method: "POST",

                headers: {
                    "Authorization": `Bearer ${token}`,
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    messaging_product: "whatsapp",
                    recipient_type: "individual",
                    to: to,
                    type: "text",
                    text: {
                        body: message
                    }
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            return res.status(response.status).json({
                success: false,
                error: data
            });
        }

        return res.json({
            success: true,
            data: data
        });

    } catch (error) {

        console.error("WhatsApp API error:", error);

        return res.status(500).json({
            success: false,
            error: {
                message: "Terjadi kesalahan pada server."
            }
        });
    }
});

app.listen(PORT, () => {
    console.log("--------------------------------");
    console.log("WA MONITOR SERVER");
    console.log(`http://localhost:${PORT}`);
    console.log("--------------------------------");
});

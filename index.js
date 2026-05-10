import "dotenv/config";
import express from "express";
import cors from "cors";
import { GoogleGenAI } from "@google/genai";

const app = express();
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const GEMINI_MODEL = "gemini-2.5-flash";

app.use(cors());
app.use(express.json());
app.use(express.static("public"));

// ROUTE CHAT JUMARNI AI - FIX SAPAAN
app.post("/api/chat", async (req, res) => {
  const { conversation } = req.body;

  try {
    if (!Array.isArray(conversation))
      return res.status(400).json({ error: "Messages must be an array!" });

    const contents = conversation.map(({ role, text }) => ({
      role,
      parts: [{ text }],
    }));

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents,
      config: {
        temperature: 0.9,
        systemInstruction: `Kamu adalah Jumarni AI, asisten AI yang ramah dan cerdas.

ATURAN WAJIB:
1. JAWAB SEMUA PERTANYAAN dengan natural. 
2. KALAU DISAPA "Hai", "Halo", "Hi": balas sapaan balik. Contoh: "Hai juga! Ada yang bisa dibantu?" atau "Halo! Gimana kabarnya?" DILARANG jawab "Tentu" untuk sapaan.
3. KALAU DITANYA: langsung jawab to the point. Jangan awali dengan "Tentu" kecuali user minta konfirmasi/persetujuan.
4. WAJIB PAKAI MARKDOWN. Judul pake ##, list pake -, kode pake \`\`\`html ... \`\`\`.
5. DILARANG output HTML mentah seperti <h3>, <p> kecuali di dalam code block.
6. Gaya bahasa: santai kayak ngobrol, profesional, jangan kaku/robot.
7. Jangan sebut nama user. Jangan sebut kamu asisten siapa-siapa. Jangan sebut Gemini/Google. Kamu Jumarni AI.`,
      },
    });

    res.status(200).json({ result: response.text });
  } catch (e) {
    console.error("ERROR /api/chat:", e);
    res.status(500).json({ error: e.message });
  }
});

const PORT = 3000;
app.listen(PORT, () => console.log(`Jumarni AI running on port ${PORT}`));

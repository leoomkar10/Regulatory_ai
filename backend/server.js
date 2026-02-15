import express from "express";
import cors from "cors";
import multer from "multer";
import dotenv from "dotenv";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
app.use(cors());

// Multer setup
const upload = multer({
  storage: multer.memoryStorage(),
});

// Gemini setup (NEW SDK)
const genAI = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

// 🔹 PDF Text Extraction Function
async function extractTextFromPDF(buffer) {
  const loadingTask = pdfjsLib.getDocument({ data: buffer });
  const pdf = await loadingTask.promise;

  let fullText = "";

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    const pageText = textContent.items.map(item => item.str).join(" ");
    fullText += pageText + "\n";
  }

  return fullText;
}

// 🔹 Main Route
app.post("/analyze", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: "No file uploaded",
      });
    }

    const uint8Array = new Uint8Array(req.file.buffer);
    const extractedTextRaw = await extractTextFromPDF(uint8Array);
    const extractedText = extractedTextRaw.substring(0, 6000);

    const prompt = `
You are a Regulatory Affairs Assistant. Analyze this deficiency letter and provide EXACTLY this format:

SUMMARY:
[Write 2-3 clear sentences explaining the main issue]

KEY ISSUES:
- [First major issue in simple terms]
- [Second major issue in simple terms]
- [Third major issue in simple terms]

CATEGORY:
[Choose ONE: Clinical / CMC / Safety / Labeling / Administrative]

ACTIONS:
1. [First specific action needed]
2. [Second specific action needed]
3. [Third specific action needed]

RISK:
[Choose ONE: Low / Medium / High]

TEAMS:
[List 2-3 teams like: Clinical, Regulatory, Safety]

Rules:
- Keep everything SHORT and SIMPLE
- Use plain English, no jargon
- Each point should be one clear sentence
- Follow the EXACT format above

Deficiency Letter:
${extractedText}
`;

    const result = await genAI.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
    });

    res.json({
      success: true,
      result: result.text,
    });

  } catch (error) {
    console.error("FULL ERROR:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// Start Server
app.listen(5000, () => {
  console.log("Backend running on port 5000");
});

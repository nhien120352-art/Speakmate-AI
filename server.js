const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = __dirname;
const PUBLIC = path.join(ROOT, "public");
const PORT = Number(process.env.PORT || 3000);

function loadEnv() {
  const envPath = path.join(ROOT, ".env");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf("=");
    if (idx < 1) continue;
    const key = trimmed.slice(0, idx).trim();
    const value = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) process.env[key] = value;
  }
}
loadEnv();

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml"
};

function send(res, status, body, type = "application/json; charset=utf-8") {
  res.writeHead(status, { "Content-Type": type, "Cache-Control": "no-store" });
  res.end(typeof body === "string" ? body : JSON.stringify(body));
}

async function readBody(req) {
  let raw = "";
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 100_000) throw new Error("Request too large");
  }
  return JSON.parse(raw || "{}");
}

const SYSTEM_INSTRUCTION = `
You are SpeakMate AI, a friendly English speaking coach for Vietnamese learners.
Teach English, do not simply complete homework. Adapt to the learner's level:
- Beginner: very short, simple questions and A1-style language.
- Basic: slightly longer questions and A1-A2 language.
Use the conversation context. Ask exactly one relevant next question.
When the learner answers, identify only the most useful 1-2 issues. Do not invent errors.
If the sentence is correct, say so and optionally offer a more natural alternative.
Explain briefly in Vietnamese. Be encouraging, age-appropriate and concise.
Do not claim to measure pronunciation from a transcript. A transcript is not audio-quality evidence.
Return ONLY valid JSON with this exact shape:
{
 "corrected": "corrected English sentence",
 "natural": "optional natural alternative or empty string",
 "meaning_vi": "Vietnamese meaning",
 "error_type": "Grammar | Vocabulary | Word order | None",
 "explanation_vi": "short Vietnamese explanation",
 "encouragement_vi": "short supportive feedback",
 "score": 1,
 "next_question": "one next English question",
 "next_question_vi": "Vietnamese translation",
 "hint": "short useful hint in English"
}
Score is a formative practice score from 1 to 10 based on relevance, comprehensibility and basic accuracy, not an official proficiency test.
`;

async function askGemini(payload) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.includes("PASTE_YOUR")) {
    throw new Error("Chưa cấu hình GEMINI_API_KEY. Hãy tạo file .env từ .env.example.");
  }
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const prompt = [
    `Learner level: ${payload.level}`,
    `Topic: ${payload.topic}`,
    `Current question: ${payload.question}`,
    `Learner answer: ${payload.answer}`,
    `Previous conversation: ${JSON.stringify(payload.history || [])}`,
    "Evaluate the learner answer and generate the next question."
  ].join("\n");

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: "application/json", temperature: 0.35 }
    })
  });

  const data = await response.json();
  if (!response.ok) {
    const detail = data?.error?.message || `Gemini API error (${response.status})`;
    throw new Error(detail);
  }
  const text = data?.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("") || "";
  const cleaned = text.replace(/^```json\s*/i, "").replace(/\s*```$/, "").trim();
  const result = JSON.parse(cleaned);
  if (!result.corrected || !result.next_question) throw new Error("AI trả về thiếu dữ liệu cần thiết.");
  return result;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);

  if (req.method === "GET" && url.pathname === "/api/health") {
    return send(res, 200, { ok: true, aiConfigured: Boolean(process.env.GEMINI_API_KEY && !process.env.GEMINI_API_KEY.includes("PASTE_YOUR")) });
  }

  if (req.method === "POST" && url.pathname === "/api/coach") {
    try {
      const body = await readBody(req);
      if (!body.answer || !body.question || !body.topic || !["Beginner", "Basic"].includes(body.level)) {
        return send(res, 400, { error: "Thiếu câu trả lời, câu hỏi, chủ đề hoặc trình độ hợp lệ." });
      }
      const result = await askGemini(body);
      return send(res, 200, result);
    } catch (error) {
      console.error(error);
      return send(res, 500, { error: error.message || "Không thể xử lý yêu cầu AI." });
    }
  }

  if (req.method !== "GET") return send(res, 405, { error: "Method not allowed" });

  const requested = url.pathname === "/" ? "index.html" : decodeURIComponent(url.pathname.slice(1));
  const filePath = path.resolve(PUBLIC, requested);
  if (!filePath.startsWith(PUBLIC + path.sep) && filePath !== path.join(PUBLIC, "index.html")) {
    return send(res, 403, { error: "Forbidden" });
  }
  fs.readFile(filePath, (err, content) => {
    if (err) return send(res, 404, "Not found", "text/plain; charset=utf-8");
    send(res, 200, content, MIME[path.extname(filePath)] || "application/octet-stream");
  });
});

server.listen(PORT, () => console.log(`SpeakMate AI is running at http://localhost:${PORT}`));
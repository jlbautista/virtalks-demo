import { pool } from "./db.js";
import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

export async function ask(question) {
  const embedModel = genAI.getGenerativeModel({ model: "embedding-001" });

  const qEmbedding = (await embedModel.embedContent(question)).embedding.values;

  const result = await pool.query(
    `
    SELECT content, source_url, source_title
    FROM documents
    ORDER BY embedding <-> $1
    LIMIT 5
    `,
    [qEmbedding]
  );

  // construir contexto con referencias numeradas
  let context = "";
  let sourcesMap = {};

  result.rows.forEach((row, index) => {
    const ref = `[${index + 1}]`;
    context += `${ref} ${row.content}\n\n`;

    sourcesMap[ref] = {
      title: row.source_title,
      url: row.source_url,
    };
  });

  console.log("\n📚 Contexto recuperado:\n");
  console.log(context.substring(0, 500));

  const llm = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

  const prompt = `
Responde la pregunta usando SOLO el contexto proporcionado.

Reglas:
- Usa referencias como [1], [2], etc.
- No inventes información
- Si no está en el contexto, dilo

Contexto:
${context}

Pregunta:
${question}
`;

  const response = await llm.generateContent(prompt);
  const answer = response.response.text();

  console.log("\n🧠 Respuesta:\n");
  console.log(answer);

  console.log("\n🔗 Fuentes:\n");
  Object.entries(sourcesMap).forEach(([ref, src]) => {
    console.log(`${ref} ${src.title} - ${src.url}`);
  });
}
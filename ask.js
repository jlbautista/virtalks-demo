import { pool } from "./db.js";
import { GoogleGenAI } from "@google/genai";

function toVectorLiteral(values) {
    return `[${values.join(",")}]`;
}

function getGenAI() {
    if (!process.env.GEMINI_API_KEY) {
        throw new Error("GEMINI_API_KEY no está definida.");
    }
    return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
}

export async function ask(question) {
    const genAI = getGenAI();

    const embedResponse = await genAI.models.embedContent({
        model: "gemini-embedding-001",
        contents: [question],
        config: {
            taskType: "RETRIEVAL_QUERY",
            outputDimensionality: 768,
        },
    });

    const qEmbedding = embedResponse.embeddings?.[0]?.values;
    if (!qEmbedding) {
        throw new Error("No se pudo generar embedding para la pregunta.");
    }
    const queryVector = toVectorLiteral(qEmbedding);

    const result = await pool.query(
        `
        SELECT content, source_url, source_title
        FROM documents
        ORDER BY embedding <-> $1::vector
        LIMIT 5
        `,
        [queryVector]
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

    const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
    });
    const answer = response.text || "No se pudo generar una respuesta.";

    console.log("\n🧠 Respuesta:\n");
    console.log(answer);

    console.log("\n🔗 Fuentes:\n");
    Object.entries(sourcesMap).forEach(([ref, src]) => {
        console.log(`${ref} ${src.title} - ${src.url}`);
    });

    return {
        answer,
        sources: sourcesMap,
    };
}
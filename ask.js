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
        SELECT content, metadata
        FROM documents
        ORDER BY embedding <=> $1::vector ASC
        LIMIT 50
        `,
        [queryVector]
    );
    if (result.rows.length === 0) {
    console.log("⚠️ No se encontraron fragmentos relevantes en la base de datos.");
    return {
        answer: "Lo siento, no encontré información en mis documentos que pueda responder a tu pregunta.",
        sources: {}
    };
    }

    const uniqueTitles = [...new Set(result.rows.map(r => r.metadata.source_title))];
    
    const reRankerPrompt = `
    Pregunta del usuario: "${question}"
    Lista de documentos encontrados:
    ${uniqueTitles.map((t, i) => `${i}. ${t}`).join("\n")}

    Indica los números de los documentos (ej: 0, 2) que PROBABLEMENTE contienen la respuesta. 
    Responde SOLO con los números separados por comas.`;

    const reRankerRes = await genAI.models.generateContent({
        model: "gemini-2.5-flash",
        contents: reRankerPrompt,
    });
    const selectedIndices = (reRankerRes.text || "").split(",").map(n => parseInt(n.trim()));
    const selectedTitles = selectedIndices.map(i => uniqueTitles[i]);

    // 4. FILTRAR Y LIMITAR (Diversidad)
    const finalChunks = [];
    const counts = {};

    for (const row of result.rows) {
        const title = row.metadata.source_title;
        // Solo aceptamos si el título fue seleccionado por el Re-Ranker
        if (selectedTitles.includes(title)) {
            counts[title] = (counts[title] || 0) + 1;
            if (counts[title] <= 4) { // Max 4 fragmentos por título seleccionado
                finalChunks.push(row);
            }
        }
        if (finalChunks.length >= 12) break;
    }

    // construir contexto con referencias numeradas
    let context = "";
    let sourcesMap = {};

    finalChunks.forEach((row, index) => {
        const ref = `[${index + 1}]`;
        context += `${ref} ${row.content}\n\n`;

        sourcesMap[ref] = {
        title: row.metadata?.source_title,
        url: row.metadata?.source_url,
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
import axios from "axios";
import { load } from "cheerio";
import { pool } from "./db.js";
import { GoogleGenAI } from "@google/genai";

function toVectorLiteral(values) {
    return `[${values.join(",")}]`;
}

export async function ingest(url) {
    const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    let data;
    try {
        const response = await axios.get(url, {
            headers: {
                "User-Agent": "virtalks-demo/1.0",
                Accept: "text/html",
            },
            timeout: 15000,
        });
        data = response.data;
    } catch (error) {
        throw new Error(`Error al descargar ${url}: ${error.message}`);
    }

    const $ = load(data);
    const title = $("title").text();
    
    // Limpieza básica: eliminamos scripts y estilos antes de sacar el texto
    $("script, style").remove();
    const text = $("body").text().replace(/\s+/g, " ").trim();

    // Fragmentación (Chunks)
    const chunks = text.match(/(.|[\r\n]){1,1000}/g) || [];
    const limitedChunks = chunks.slice(0, 20); // Procesamos los primeros 20 para el ejemplo

    try {
        const batchResponse = await genAI.models.embedContent({
            model: "gemini-embedding-001",
            contents: limitedChunks,
            config: {
                taskType: "RETRIEVAL_DOCUMENT",
                outputDimensionality: 768,
            },
        });

        const embeddings = batchResponse.embeddings || [];

        if (embeddings.length !== limitedChunks.length) {
            throw new Error("No se generaron embeddings para todos los fragmentos.");
        }

        // Guardamos en la base de datos
        for (let i = 0; i < limitedChunks.length; i++) {
            const embeddingVector = toVectorLiteral(embeddings[i].values);
            await pool.query(
                `INSERT INTO documents (content, embedding, source_url, source_title)
                 VALUES ($1, $2::vector, $3, $4)`,
                [limitedChunks[i], embeddingVector, url, title]
            );
        }

        console.log(`✅ Ingestado con éxito: ${title} (${limitedChunks.length} fragmentos)`);
    } catch (error) {
        console.error("❌ Error generando embeddings:", error);
        throw error;
    }
}
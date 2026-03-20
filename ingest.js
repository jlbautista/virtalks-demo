import axios from "axios";
import { load } from "cheerio";
import { pool } from "./db.js";
import { GoogleGenAI } from "@google/genai";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";  
import crypto from "crypto";


function toVectorLiteral(values) {
    return `[${values.join(",")}]`;
}

export async function ingest(url) {

    const safeUrl = encodeURI(url);

    const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    let data;
    try {
        const response = await axios.get(safeUrl, {
            headers: {
                "User-Agent": "virtalks-demo/1.0",
                Accept: "text/html",
            },
            timeout: 15000,
        });
        data = response.data;
    } catch (error) {
        throw new Error(`Error al descargar ${safeUrl}: ${error.message}`);
    }

    const $ = load(data);
    const title = $("title").text();
    
    // Limpieza básica: eliminamos scripts y estilos antes de sacar el texto
    $("script, style").remove();
    const text = $("body").text().replace(/\s+/g, " ").trim();

    // Fragmentación (Chunks)
    // Fragmentación Inteligente (Recursive Splitter)
    // Este splitter intenta cortar por párrafos, luego oraciones y al final palabras.
    const splitter = new RecursiveCharacterTextSplitter({
        chunkSize: 1500,
        chunkOverlap: 300, // Solapamos 200 caracteres para no perder contexto entre fragmentos
    });

    const output = await splitter.createDocuments([text]);
    const limitedChunks = output.slice(0, 50).map(doc => `Título: ${title}\nURL: ${url}\nCONTENIDO:\n${doc.pageContent}`);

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
            const content = limitedChunks[i];
            const embeddingVector = toVectorLiteral(embeddings[i].values);

            const checksum = crypto.createHash("sha256").update(content).digest("hex");

            const metadata = {
                source_url: url,
                source_title: title,
                ingested_at: new Date().toISOString()
            };

            await pool.query(
                `INSERT INTO documents (content, embedding, metadata, checksum)
                 VALUES ($1, $2::vector, $3, $4)
                 ON CONFLICT (checksum) DO NOTHING`,
                [content, embeddingVector, JSON.stringify(metadata), checksum]
            );
        }

        console.log(`✅ Ingestado con éxito: ${title} (${limitedChunks.length} fragmentos)`);
    } catch (error) {
        console.error("❌ Error generando embeddings:", error);
        throw error;
    }
}
import axios from "axios";
import { load } from "cheerio";
import { pool } from "./db.js";
import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

export async function ingest(url) {
  let data;
  try {
    const response = await axios.get(url, {
      headers: {
        "User-Agent": "virtalks-demo/1.0 (+https://github.com/jlbautista/virtalks-demo)",
        Accept: "text/html,application/xhtml+xml",
        "Accept-Language": "es-ES,es;q=0.9,en;q=0.8",
      },
      timeout: 15000,
    });
    data = response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const status = error.response?.status ?? "sin status";
      throw new Error(`No se pudo descargar la URL (${status}): ${url}`);
    }
    throw error;
  }

  const $ = load(data);

  const title = $("title").text();
  const text = $("body").text().replace(/\s+/g, " ").trim();

  const chunks = text.match(/(.|[\r\n]){1,500}/g) || [];

  const model = genAI.getGenerativeModel({ model: "embedding-001" });

  for (let chunk of chunks.slice(0, 10)) {
    const result = await model.embedContent(chunk);
    const embedding = result.embedding.values;

    await pool.query(
      `
      INSERT INTO documents (content, embedding, source_url, source_title)
      VALUES ($1, $2, $3, $4)
      `,
      [chunk, embedding, url, title]
    );
  }

  console.log(`Ingestado: ${title}`);
}
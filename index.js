import dotenv from "dotenv";
dotenv.config();

import express from "express";
import { ingest } from "./ingest.js";
import { ask } from "./ask.js";


const app = express();
app.use(express.json());
const PORT = Number(process.env.PORT) || 3000;

app.get("/health", (req, res) => {
  res.status(200).send("OK");
});

app.post("/ingest", async (req, res) => {
  const { url } = req.body;
  await ingest(url);
  res.send("OK");
});

app.post("/ask", async (req, res) => {
  const { question } = req.body;
  const result = await ask(question);
  res.json(result);
});

app.listen(PORT, () => {
  console.log(`Servidor en puerto ${PORT}`);
});
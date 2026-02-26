import express from "express";
import dotenv from "dotenv";
import { ingest } from "./ingest.js";
import { ask } from "./ask.js";

dotenv.config();

const app = express();
app.use(express.json());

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
  await ask(question);
  res.send("OK");
});

app.listen(3000, () => {
  console.log("Servidor en puerto 3000");
});
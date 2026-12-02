import { Router } from "express";
import { v4 as uuid } from "uuid";
import { readJson, writeJson } from "../lib/jsonDb.js";

const router = Router();

router.get("/tickets", (req, res) => {
  const tickets = readJson("tickets", []);
  tickets.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({ tickets });
});

router.post("/tickets", (req, res) => {
  const { category = "Other's", subject = "", description = "" } = req.body || {};
  if (!subject.trim() || !description.trim()) {
    return res.status(400).json({ error: "Subject and description are required" });
  }
  const ticket = {
    id: `tkt_${uuid().slice(0, 6)}`,
    category,
    subject: subject.trim(),
    description: description.trim(),
    status: "OPEN",
    createdAt: new Date().toISOString(),
  };
  const tickets = readJson("tickets", []);
  tickets.unshift(ticket);
  writeJson("tickets", tickets);
  res.status(201).json({ ticket });
});

router.get("/chat", (req, res) => {
  res.json({ messages: readJson("chat_history", []) });
});

router.post("/chat", (req, res) => {
  const { message = "" } = req.body || {};
  const history = readJson("chat_history", []);
  const userMsg = { id: `msg_${uuid().slice(0, 6)}`, role: "user", text: message, createdAt: new Date().toISOString() };
  const projects = readJson("projects", []).filter((p) => !p.trashed);
  const replyText =
    `AI Guru (Autodraft Local): You currently have ${projects.length} active projects. ` +
    `For "${message.slice(0, 60)}", I recommend using Village Folklore or Cartoon Studio V2 in 16:9, generating a 3-chapter outline in Story Gen, and pairing it with Arjun (Storyteller) in Audio Gen.`;
  const botMsg = { id: `msg_${uuid().slice(0, 6)}`, role: "assistant", text: replyText, createdAt: new Date().toISOString() };
  history.push(userMsg, botMsg);
  writeJson("chat_history", history.slice(-30));
  res.json({ reply: botMsg, messages: history.slice(-30) });
});

export default router;

import { Router } from "express";
import { v4 as uuid } from "uuid";
import { readJson, writeJson } from "../lib/jsonDb.js";

const router = Router();

router.post("/login", (req, res) => {
  const { email, password } = req.body || {};
  const users = readJson("users", []);
  const user = users.find(
    (u) => u.email.toLowerCase() === String(email || "").trim().toLowerCase() && u.password === password
  );
  if (!user) {
    return res.status(401).json({ error: "Invalid email or password" });
  }
  const { password: _, ...safeUser } = user;
  const token = `ad_tok_${Buffer.from(user.id + ":" + Date.now()).toString("base64url")}`;
  return res.json({ token, user: safeUser });
});

router.post("/register", (req, res) => {
  const { email, password, name } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" });
  }
  const users = readJson("users", []);
  if (users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase())) {
    return res.status(409).json({ error: "Account already exists" });
  }
  const newUser = {
    id: `usr_${uuid().slice(0, 8)}`,
    email: email.trim(),
    password,
    name: name?.trim() || email.split("@")[0],
    plan: "FREE",
    credits: 100,
    maxCredits: 100,
    referral_code: `AD${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
    youtubeChannel: { connected: false, channelId: null, channelName: null, subscribers: 0 },
    createdAt: new Date().toISOString(),
  };
  users.push(newUser);
  writeJson("users", users);
  const { password: _, ...safeUser } = newUser;
  const token = `ad_tok_${Buffer.from(newUser.id + ":" + Date.now()).toString("base64url")}`;
  return res.status(201).json({ token, user: safeUser });
});

router.get("/me", (req, res) => {
  const users = readJson("users", []);
  const email = req.headers["x-user-email"];
  const user = (email && users.find((u) => u.email === email)) || users[0];
  if (!user) return res.status(404).json({ error: "User not found" });
  const { password: _, ...safeUser } = user;
  return res.json({ user: safeUser });
});

router.post("/youtube/connect", (req, res) => {
  const { channelName } = req.body || {};
  const users = readJson("users", []);
  if (!users.length) return res.status(404).json({ error: "User not found" });
  users[0].youtubeChannel = {
    connected: true,
    channelId: `UC_${uuid().slice(0, 8)}`,
    channelName: channelName?.trim() || "Mayur Animation Studio",
    subscribers: 14200,
  };
  writeJson("users", users);
  const { password: _, ...safeUser } = users[0];
  return res.json({ user: safeUser });
});

router.post("/youtube/disconnect", (req, res) => {
  const users = readJson("users", []);
  if (!users.length) return res.status(404).json({ error: "User not found" });
  users[0].youtubeChannel = { connected: false, channelId: null, channelName: null, subscribers: 0 };
  writeJson("users", users);
  const { password: _, ...safeUser } = users[0];
  return res.json({ user: safeUser });
});

export default router;

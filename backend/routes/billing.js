import { Router } from "express";
import { v4 as uuid } from "uuid";
import { readJson, writeJson } from "../lib/jsonDb.js";

const router = Router();

router.get("/", (req, res) => {
  const plans = readJson("plans", { MONTHLY: [], YEARLY: [] });
  const invoices = readJson("invoices", []);
  const users = readJson("users", []);
  const user = users[0] || {};
  res.json({
    currentPlan: user.plan || "PRO",
    credits: user.credits ?? 2450,
    maxCredits: user.maxCredits ?? 3000,
    plans,
    invoices,
  });
});

router.post("/switch", (req, res) => {
  const { planName = "Pro", credits = 3000, amount = "₹1,999" } = req.body || {};
  const users = readJson("users", []);
  if (users[0]) {
    users[0].plan = planName.toUpperCase();
    users[0].credits = Number(credits) || 3000;
    users[0].maxCredits = Number(credits) || 3000;
    writeJson("users", users);
  }
  const invoices = readJson("invoices", []);
  const inv = {
    id: `inv_${uuid().slice(0, 6)}`,
    date: new Date().toISOString().slice(0, 10),
    plan: planName,
    amount,
    status: "PAID",
  };
  invoices.unshift(inv);
  writeJson("invoices", invoices);
  res.json({ currentPlan: users[0]?.plan, credits: users[0]?.credits, invoice: inv });
});

export default router;

import { Router } from "express";
import { v4 as uuid } from "uuid";
import { readJson, writeJson } from "../lib/jsonDb.js";

const router = Router();

router.get("/", (req, res) => {
  const users = readJson("users", []);
  const payouts = readJson("payouts", []);
  const referralCode = users[0]?.referral_code || "MAYURAD490";
  const totalPaid = payouts.filter((p) => p.status === "PAID").reduce((s, p) => s + p.amount, 0);
  const pending = payouts.filter((p) => p.status === "REQUESTED").reduce((s, p) => s + p.amount, 0);
  const availableBalance = Math.max(0, 4200 - totalPaid - pending);

  res.json({
    referralCode,
    referralLink: `https://autodraft.in/?ref=${referralCode}`,
    availableBalance,
    totalEarned: 4200,
    referralsCount: 14,
    payouts,
  });
});

router.post("/payout", (req, res) => {
  const { amount = 1000, method = "UPI", destination = "" } = req.body || {};
  if (!destination.trim()) return res.status(400).json({ error: "Destination (UPI ID or Bank account) is required" });
  const payouts = readJson("payouts", []);
  const item = {
    id: `pay_${uuid().slice(0, 6)}`,
    amount: Number(amount) || 1000,
    currency: "INR",
    method,
    destination: destination.trim(),
    status: "REQUESTED",
    createdAt: new Date().toISOString(),
  };
  payouts.unshift(item);
  writeJson("payouts", payouts);
  res.status(201).json({ payout: item });
});

export default router;

import express from "express";
import cors from "cors";
import { seedDatabase, STORAGE_DIR } from "./lib/jsonDb.js";
import authRoutes from "./routes/auth.js";
import projectRoutes from "./routes/projects.js";
import generationRoutes from "./routes/generations.js";
import audioRoutes from "./routes/audio.js";
import videoRoutes from "./routes/videos.js";
import storyRoutes from "./routes/stories.js";
import seoRoutes from "./routes/seo.js";
import modelRoutes from "./routes/models.js";
import billingRoutes from "./routes/billing.js";
import affiliateRoutes from "./routes/affiliate.js";
import supportRoutes from "./routes/support.js";
import mcpBridgeRoutes from "./routes/mcpBridge.js";

seedDatabase();

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors({ origin: "*" }));
app.use(express.json({ limit: "20mb" }));
app.use("/storage", express.static(STORAGE_DIR));

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", mode: "local-json", port: PORT });
});

app.use("/api/auth", authRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/generations", generationRoutes);
app.use("/api/audio", audioRoutes);
app.use("/api/videos", videoRoutes);
app.use("/api/stories", storyRoutes);
app.use("/api/seo", seoRoutes);
app.use("/api/models", modelRoutes);
app.use("/api/billing", billingRoutes);
app.use("/api/affiliate", affiliateRoutes);
app.use("/api/support", supportRoutes);
app.use("/api/mcp", mcpBridgeRoutes);

app.listen(PORT, () => {
  console.log(`Autodraft Express backend running at http://localhost:${PORT}`);
});

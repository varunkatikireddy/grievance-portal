// must be FIRST import
import "dotenv/config";

import express from "express";
import cors from "cors";
import grievancesRouter from "./routes/grievances";
import { verifyTransporter } from "./utils/mailer";

const app = express();
const PORT = process.env.PORT || 4000;

app.use(
  cors({
    origin: ["http://localhost:5173", "http://localhost:3000"],
  })
);
app.use(express.json());

app.use("/api/grievances", grievancesRouter);

app.get("/health", (_req, res) => res.json({ status: "ok" }));

app.listen(PORT, async () => {
  console.log(`🚀 Backend running on http://localhost:${PORT}`);
  await verifyTransporter();
});

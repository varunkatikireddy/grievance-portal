// src/routes/grievances.ts
import { Router, Request, Response } from "express";
import { z } from "zod";
import { getTransporter } from "../utils/mailer";
import { prisma } from "../utils/prisma";
import { createGrievanceLimiter } from "../middleware/rateLimiter";
import { sanitizeForEmail } from "../utils/sanitize";
import { env } from "../utils/env";

const router = Router();

// ---------- Schemas ----------
const grievanceSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().min(1, "Description is required"),
  category: z.string().optional(),
});

type GrievanceBody = z.infer<typeof grievanceSchema>;

const listQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

const idParamSchema = z.object({
  id: z.string().regex(/^\d+$/, "ID must be a numeric string"),
});

// ---------- Helpers ----------
const toSafe = <T extends { id: bigint }>(g: T) => ({
  ...g,
  id: g.id.toString(),
});

// ---------- Routes ----------

// Create
router.post(
  "/",
  createGrievanceLimiter,
  async (req: Request<unknown, unknown, GrievanceBody>, res: Response) => {
    const parsed = grievanceSchema.safeParse(req.body);
    if (!parsed.success) {
      const errors = parsed.error.flatten();
      return res.status(400).json({ ok: false, errors: errors.fieldErrors });
    }

    try {
      const created = await prisma.grievance.create({
        data: {
          title: parsed.data.title,
          description: parsed.data.description,
          category: parsed.data.category ?? null,
          // status defaults in your Prisma schema
        },
      });

      console.log("📝 New grievance created:", {
        id: created.id.toString(),
        title: created.title,
        createdAt: created.createdAt,
      });

      // fire-and-forget notification (don’t block response)
      (async () => {
        try {
          const transporter = getTransporter();
          await transporter.sendMail({
            from: env.ALERT_FROM ?? env.SMTP_USER,
            to: env.ALERT_TO,
            subject: `New grievance #${created.id.toString()}: ${sanitizeForEmail(created.title)}`,
            text: created.description,
            html: `<p>${sanitizeForEmail(created.description)}</p><small>Category: ${
              created.category ? sanitizeForEmail(created.category) : "N/A"
            }</small>`,
            replyTo: env.SMTP_USER,
          });
        } catch (e) {
          console.error("⚠️ email failed for grievance", created.id.toString(), e);
        }
      })();

      return res.status(201).json({ ok: true, grievance: toSafe(created) });
    } catch (err) {
      console.error("Create grievance error:", err);
      return res.status(500).json({ ok: false, error: "Internal Server Error" });
    }
  }
);

// List (paginated)
router.get("/", async (req: Request, res: Response) => {
  try {
    const { page, pageSize } = listQuerySchema.parse(req.query);

    const [items, total] = await Promise.all([
      prisma.grievance.findMany({
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.grievance.count(),
    ]);

    const safeItems = items.map(toSafe);
    return res.json({ ok: true, page, pageSize, total, items: safeItems });
  } catch (err) {
    console.error("List grievances error:", err);
    return res.status(500).json({ ok: false, error: "Internal Server Error" });
  }
});

// Get by id
router.get("/:id", async (req: Request, res: Response) => {
  try {
    const { id } = idParamSchema.parse(req.params);
    const g = await prisma.grievance.findUnique({ where: { id: BigInt(id) } });
    if (!g) return res.status(404).json({ ok: false, error: "Not found" });
    return res.json({ ok: true, grievance: toSafe(g) });
  } catch (err) {
    console.error("Get grievance error:", err);
    return res.status(400).json({ ok: false, error: "Invalid ID" });
  }
});

export default router;

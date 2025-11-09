"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const zod_1 = require("zod");
const mailer_1 = require("../utils/mailer");
const prisma_1 = require("../utils/prisma");
const rateLimiter_1 = require("../middleware/rateLimiter");
const sanitize_1 = require("../utils/sanitize");
const router = (0, express_1.Router)();
const grievanceSchema = zod_1.z.object({
    title: zod_1.z.string().min(1, "Title is required"),
    description: zod_1.z.string().min(1, "Description is required"),
    category: zod_1.z.string().optional(),
});
router.post("/", rateLimiter_1.createGrievanceLimiter, async (req, res) => {
    const parsed = grievanceSchema.safeParse(req.body);
    if (!parsed.success) {
        const errors = parsed.error.flatten();
        return res.status(400).json({ ok: false, errors: errors.fieldErrors });
    }
    try {
        const created = await prisma_1.prisma.grievance.create({
            data: {
                title: parsed.data.title,
                description: parsed.data.description,
                category: parsed.data.category ?? null,
                // status defaults to "PENDING" per schema
            },
        });
        console.log("📝 New grievance created:", {
            id: created.id.toString(),
            title: created.title,
            createdAt: created.createdAt,
        });
        // fire-and-forget email (no need to block the response)
        (async () => {
            try {
                const transporter = (0, mailer_1.getTransporter)();
                await transporter.sendMail({
                    from: process.env.ALERT_FROM || process.env.SMTP_USER,
                    to: process.env.ALERT_TO,
                    subject: `New grievance #${created.id}: ${(0, sanitize_1.sanitizeForEmail)(created.title)}`,
                    text: created.description,
                    html: `<p>${(0, sanitize_1.sanitizeForEmail)(created.description)}</p><small>Category: ${created.category ? (0, sanitize_1.sanitizeForEmail)(created.category) : "N/A"}</small>`,
                    replyTo: process.env.SMTP_USER,
                });
            }
            catch (e) {
                console.error("⚠️ email failed for grievance", created.id.toString(), e);
            }
        })();
        // important: BigInt -> string for JSON
        const payload = { ...created, id: created.id.toString() };
        return res.status(201).json({ ok: true, grievance: payload });
    }
    catch (err) {
        console.error("Create grievance error:", err);
        return res.status(500).json({ ok: false, error: "Internal Server Error" });
    }
});
router.get("/", async (req, res) => {
    try {
        const page = Math.max(1, Number(req.query.page) || 1);
        const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize) || 20));
        const [items, total] = await Promise.all([
            prisma_1.prisma.grievance.findMany({
                orderBy: { createdAt: "desc" },
                skip: (page - 1) * pageSize,
                take: pageSize,
            }),
            prisma_1.prisma.grievance.count(),
        ]);
        // BigInt -> string
        const safeItems = items.map((g) => ({ ...g, id: g.id.toString() }));
        return res.json({ ok: true, page, pageSize, total, items: safeItems });
    }
    catch (err) {
        console.error("List grievances error:", err);
        return res.status(500).json({ ok: false, error: "Internal Server Error" });
    }
});
router.get("/:id", async (req, res) => {
    try {
        const id = BigInt(req.params.id);
        const g = await prisma_1.prisma.grievance.findUnique({ where: { id } });
        if (!g)
            return res.status(404).json({ ok: false, error: "Not found" });
        return res.json({ ok: true, grievance: { ...g, id: g.id.toString() } });
    }
    catch (err) {
        console.error("Get grievance error:", err);
        return res.status(400).json({ ok: false, error: "Invalid ID" });
    }
});
exports.default = router;

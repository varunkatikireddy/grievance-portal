// src/utils/env.ts
import { z } from "zod";

const EnvSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),

  // numbers/booleans: coerce from strings safely
  PORT: z.coerce.number().int().positive().default(4000),

  // prisma/mongo connection URL (keep the same key you actually use)
  DATABASE_URL: z.string().url("DATABASE_URL must be a valid URL"),

  // SMTP (optional in dev, required in prod – validated below)
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().optional(),
  SMTP_SECURE: z.coerce.boolean().optional(), // parses "true"/"false"/1/0
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  ALERT_FROM: z.string().email().optional(),
  ALERT_TO: z.string().email().optional(),

  // Comma-separated string of origins; we’ll split into an array after parse
  CORS_ORIGINS: z.string().optional(),
});

export type Env = z.infer<typeof EnvSchema> & {
  CORS_ORIGINS_ARR: string[];
};

const parsed = EnvSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("❌ Environment variable validation failed:");
  for (const issue of parsed.error.issues) {
    console.error(`  - ${issue.path.join(".")}: ${issue.message}`);
  }
  // do not proceed with a bad env in production
  process.exit(1);
}

const base = parsed.data;

// turn "https://a.com,https://b.com" into ["https://a.com","https://b.com"]
const CORS_ORIGINS_ARR = (base.CORS_ORIGINS ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

// In production, ensure SMTP is fully configured if you plan to send emails
if (base.NODE_ENV === "production") {
  const requiredIfProd: Array<keyof typeof base> = [
    "SMTP_HOST",
    "SMTP_PORT",
    "SMTP_USER",
    "SMTP_PASS",
    "ALERT_FROM",
    "ALERT_TO",
  ];
  const missing = requiredIfProd.filter((k) => base[k] === undefined);
  if (missing.length) {
    console.error(
      `❌ Missing SMTP env vars in production: ${missing.join(", ")}`
    );
    process.exit(1);
  }
}

export const env: Env = {
  ...base,
  CORS_ORIGINS_ARR,
};

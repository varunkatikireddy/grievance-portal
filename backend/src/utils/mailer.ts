import nodemailer from "nodemailer";

let _transporter: nodemailer.Transporter | null = null;

function createTransporter() {
  const { SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS } =
    process.env;

  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER) {
    console.warn("⚠️  Mailer env vars are missing; mail will not be sent.");
  }

  const isProduction = process.env.NODE_ENV === "production";
  
  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT || 587),
    secure: SMTP_SECURE === "true",
    auth:
      SMTP_USER && SMTP_PASS ? { user: SMTP_USER, pass: SMTP_PASS } : undefined,
    logger: !isProduction, // Only log in development
    debug: !isProduction, // Only debug in development
  });

  return transporter;
}

export function getTransporter() {
  if (!_transporter) _transporter = createTransporter();
  return _transporter;
}

export async function verifyTransporter() {
  const transporter = getTransporter();
  try {
    await transporter.verify();
    console.log("✅ SMTP transporter verified — ready to send mail");
  } catch (err) {
    console.error("❌ SMTP transporter verification failed:", err);
  }
}

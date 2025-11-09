"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getTransporter = getTransporter;
exports.verifyTransporter = verifyTransporter;
const nodemailer_1 = __importDefault(require("nodemailer"));
let _transporter = null;
function createTransporter() {
    const { SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS } = process.env;
    if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER) {
        console.warn("⚠️  Mailer env vars are missing; mail will not be sent.");
    }
    const isProduction = process.env.NODE_ENV === "production";
    const transporter = nodemailer_1.default.createTransport({
        host: SMTP_HOST,
        port: Number(SMTP_PORT || 587),
        secure: SMTP_SECURE === "true",
        auth: SMTP_USER && SMTP_PASS ? { user: SMTP_USER, pass: SMTP_PASS } : undefined,
        logger: !isProduction, // Only log in development
        debug: !isProduction, // Only debug in development
    });
    return transporter;
}
function getTransporter() {
    if (!_transporter)
        _transporter = createTransporter();
    return _transporter;
}
async function verifyTransporter() {
    const transporter = getTransporter();
    try {
        await transporter.verify();
        console.log("✅ SMTP transporter verified — ready to send mail");
    }
    catch (err) {
        console.error("❌ SMTP transporter verification failed:", err);
    }
}

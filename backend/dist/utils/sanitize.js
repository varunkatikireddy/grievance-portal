"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.escapeHtml = escapeHtml;
exports.sanitizeForEmail = sanitizeForEmail;
/**
 * Basic HTML sanitization to prevent XSS attacks
 * For production, consider using a library like DOMPurify or sanitize-html
 */
function escapeHtml(text) {
    const map = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;",
    };
    return text.replace(/[&<>"']/g, (m) => map[m]);
}
function sanitizeForEmail(text) {
    return escapeHtml(text);
}

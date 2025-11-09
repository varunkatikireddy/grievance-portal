/**
 * Basic HTML sanitization to prevent XSS attacks
 * For production, consider using a library like DOMPurify or sanitize-html
 */
export function escapeHtml(text: string): string {
  const map: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  };
  return text.replace(/[&<>"']/g, (m) => map[m]);
}

export function sanitizeForEmail(text: string): string {
  return escapeHtml(text);
}


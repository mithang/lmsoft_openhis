/** Redact mọi giá trị nhạy cảm trước khi log — không bao giờ log token/password/secret. */
const SENSITIVE_KEYS = ['authorization', 'password', 'passwd', 'token', 'access_token', 'secret', 'apikey', 'api-key', 'cookie', 'set-cookie'];

export function redactHeaders(headers: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(headers)) {
    out[k] = SENSITIVE_KEYS.includes(k.toLowerCase()) ? '[REDACTED]' : v;
  }
  return out;
}

export function redactBody(body: unknown): unknown {
  if (body === null || typeof body !== 'object') return body;
  if (Array.isArray(body)) return body.map(redactBody);
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(body as Record<string, unknown>)) {
    out[k] = SENSITIVE_KEYS.some((s) => k.toLowerCase().includes(s)) ? '[REDACTED]' : redactBody(v);
  }
  return out;
}

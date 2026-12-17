/**
 * Thông báo lỗi hiển thị cho người dùng (dot-281).
 * Lỗi mạng/timeout của trình duyệt có message tiếng Anh ("Failed to fetch",
 * "Load failed", AbortError...) — không đưa thẳng ra giao diện.
 * Lỗi nghiệp vụ từ BFF/backend đã là tiếng Việt thì giữ nguyên.
 */
const NETWORK_RE = /failed to fetch|fetch failed|networkerror|load failed|network request failed/i;
const TIMEOUT_RE = /abort|timed?\s?out|signal timed out/i;
const PARSE_RE = /unexpected token|is not valid json|unexpected end of json/i;

export function friendlyErrorMessage(error: unknown, fallback: string): string {
  const name = error instanceof Error ? error.name : '';
  const message = error instanceof Error ? error.message.trim() : '';
  if (name === 'AbortError' || name === 'TimeoutError' || TIMEOUT_RE.test(message)) {
    return 'Máy chủ phản hồi quá lâu, vui lòng thử lại';
  }
  if (NETWORK_RE.test(message)) {
    return 'Không kết nối được máy chủ, vui lòng kiểm tra mạng và thử lại';
  }
  if (!message || PARSE_RE.test(message)) return fallback;
  return message;
}

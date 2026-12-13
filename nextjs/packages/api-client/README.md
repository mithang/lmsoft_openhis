# @his-next/api-client

Fetch client tập trung gọi API .NET (BaseAPI 7001 / API từng portal).

- Envelope `BusResult<T>`: `code === 10000` mới là thành công, còn lại `ApiError`.
- Timeout mặc định 15s; retry tối đa 1 lần, **chỉ** lỗi mạng/timeout/5xx.
- Mọi request gắn `X-Trace-Id`.
- Log **không chứa secret**: `Authorization`/`token`/`password`/`cookie` đều redact.

Dùng ở **server (BFF)** — không gọi trực tiếp từ browser để khỏi lộ base URL nội
bộ và token.

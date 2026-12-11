# Proxy song song — định tuyến dần sang Next.js (Strangler Fig)

## Chọn nginx (không phải Caddy)

- Lý do: nginx là chuẩn quen thuộc với ops, config tường minh từng location,
  dễ review; hệ hiện tại đã dùng nginx-style reverse proxy trong vận hành.
  Caddy tiện HTTPS tự động nhưng team chưa dùng, không đổi công cụ giữa lúc
  migration.
- TLS: terminate ở nginx khi có domain/cert thật; trên VM dev chạy HTTP nội bộ.

## Nguyên tắc

- Route nào **đã migrate** → Next.js; chưa → .NET cũ. Cutover từng portal =
  sửa 1 location + reload nginx (rollback = revert location đó).
- Phase 0: **chưa cutover gì**. Chỉ có route mẫu `/sample/*` → Next.js mẫu
  (port 3000) để demo; còn lại về .NET cũ.
- Cookie SSO host-bound `127.0.0.1`: proxy phải giữ nguyên `Host` header
  (`proxy_set_header Host $host`) để cookie không vỡ.
- Xem file mẫu: `proxy/nginx.conf`.

## Vận hành

```bash
nginx -t -c /path/to/proxy/nginx.conf   # kiểm tra config
nginx -s reload                          # áp dụng sau khi sửa location
```

# Deploy production web Next.js — kế hoạch (dot-212)

Trạng thái: **thiết kế + thử 1 app xong, chưa deploy production hàng loạt,
chưa mở public.** Mở public / reverse proxy / TLS / tên miền là quyết định
của user, không tự làm.

## Cổng cố định (khớp `start` trong package.json từng app, bind 127.0.0.1)

| App | Cổng | App | Cổng |
|---|---:|---|---:|
| web-sso | 3520 | web-emr | 3535 |
| web-sett | 3521 | web-herp | 3536 |
| web-mrqc | 3020 | web-pds | 3537 |
| web-or | 3531 | web-base-web | 3538 |
| web-mrms | 3532 | web-base-hosp | 3533 |
| web-cis | 3534 | | |

Giữ nguyên cổng staging hiện tại làm cổng production nội bộ để không phải đổi
`NEXT_PUBLIC_APP_URL` trong `.env.local` từng app. Backend .NET 8 giữ nguyên
cổng hiện tại (SSO 5208, BaseAPI 7001, Sett.API 7002, API module 5320/5331–5337,
AuthCenter 8015, Manage 8016); web .NET 5220/5221/5231–5238 vẫn shed, sẽ remove.

## RAM — số đo thật và kết luận

Đo dot-212 trên máy hiện tại (8GB, prod SQL/Redis/.NET 8 đang chạy,
RAM available ~570–1.065MB tùy lúc): `web-sett` bản build sẵn,
`next start` heap trần 512MB → **RSS ~215MB ổn định** (mốc 14s: 258MB,
34s: 214MB, 54s: 215MB, ~2 phút: 215MB), HTTP 200 ~16–18ms.

- 11 app × ~215MB ≈ **2,4GB** — **không an toàn trên máy 8GB hiện tại** khi
  SQL + 13 dịch vụ .NET đang chiếm phần lớn RAM. Chạy đủ 11 cùng lúc có nguy
  cơ đẩy máy vào swap/OOM và kéo sập backend.
- An toàn trên máy này: chạy thường trực **2–3 cổng chính** (ví dụ SSO + Sett
  + CIS ≈ 650MB) khi RAM available còn >400MB sau khi chạy, các cổng còn lại
  để trong `shed-next.txt`, bật khi cần.
- Chạy đủ 11 thường trực cần máy riêng hoặc thêm RAM: ước lượng tối thiểu
  **+4GB** cho web (2,4GB app + đệm build/đỉnh tải), tách khỏi máy SQL càng tốt.
- Build vẫn phải tuần tự từng app một (`taskset -c 0`,
  `NODE_OPTIONS=--max-old-space-size=1024`), không build trên máy đang phục vụ
  giờ cao điểm.

## Thành phần trong thư mục này

- `run-next-portal.sh <app>` — launcher 1 app: kiểm tra `.next/BUILD_ID`,
  `.env.local`, `node_modules/.bin/next`, từ chối nếu cổng đã có tiến trình,
  proxy unset, heap trần `NEXT_HEAP_MB` (mặc định 512), bind 127.0.0.1.
  Đã thử thật với `web-sett`: lên cổng 3521, HTTP 200, kill đúng PID cổng đóng.
- `recovery-next.sh` — mẫu recovery idempotent: chỉ khởi động app đang tắt,
  tôn trọng `~/workspace/shed-next.txt`, dừng khởi động thêm khi RAM
  available <400MB. **Chưa gắn vào `recovery.sh` prod** — gắn là bước deploy
  riêng, sau khi user quyết chạy thường trực cổng nào.
- `systemd/openhis-next@.service` — mẫu unit 1 app (`MemoryMax=640M`,
  restart on-failure) cho máy chủ thật. Máy hiện tại sống bằng
  recovery.sh + watchdog; không cài unit vòng này.

## Quy trình deploy 1 cổng (khi user quyết)

1. Build tuần tự app đó ở `nextjs/` (pnpm `~/.local/bin/pnpm`), ghi BUILD_ID.
2. Kiểm tra `.env.local` đủ khóa theo `.env.local.example` (không in giá trị).
3. Khởi động bằng launcher, probe trang chính HTTP 200 + đăng nhập adopt
   1 lượt kiểm chứng, chụp desktop/mobile.
4. Theo dõi RSS/RAM available 15 phút; tụt dưới 300MB thì tắt cổng vừa thêm.
5. Rollback: kill đúng PID (verify cmdline/cwd), cổng đóng là xong — bản
   build cũ giữ nguyên trong `.next` cho tới lần build sau; muốn quay bản cũ
   thì build lại từ commit cũ.
6. Lưu ý: BFF session nằm trong bộ nhớ tiến trình — restart 1 cổng làm người
   dùng cổng đó phải đăng nhập lại (cookie SSO .NET vẫn còn, adopt lại được).

## Việc còn chờ quyết định của user

1. Chạy thường trực cổng nào trên máy hiện tại, hay cấp máy/RAM riêng cho đủ 11.
2. Mở public hay chỉ nội bộ; nếu public: tên miền, reverse proxy, TLS,
   và rà lại F-API-01 (token Sett.API/localhost-trust) trước khi phơi ra ngoài.
3. Gắn `recovery-next.sh` vào recovery/watchdog, hoặc chuyển systemd khi có
   máy chủ thật.

# Deploy production web Next.js — kế hoạch (dot-212, RAM dot-213, an toàn dot-502)

Trạng thái: **thiết kế + thử 1 app xong, chưa deploy production hàng loạt,
chưa mở public, chưa cài systemd, chưa gắn recovery/watchdog.** Các template
trong thư mục này mặc định an toàn (default-deny, heap 256) nhưng sửa template
không phải là deploy. Mở public / reverse proxy / TLS / tên miền, cài systemd
hay gắn watchdog đều là quyết định riêng của user, không tự làm.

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

Đo lại dot-213 (không đăng nhập, trang chính + làm ấm 15 route × 3 lượt):
standalone **không giảm RSS** so với `next start` (web-sett idle 70s đều
~149MB; web-mrqc standalone idle ~135MB), nhưng khởi động nhanh hơn
(ready ~1,5–1,9s so với ~4,6s) và gói deploy tự chứa ~85–88MB/app.
Heap trần 256MB: web-sett warm RSS ~194MB, median 7–9ms — thấp hơn heap
512MB (~202MB, median 7–10ms); heap 192MB warm ~188MB median không đổi,
heap 128MB median/max xấu đi rõ nên không dùng. Launcher mặc định
`NEXT_HEAP_MB=256`, tăng qua env cho cổng tải nặng.

- Ước lượng từ số đo: 11 app idle ≈ **1,65GB**, warm ≈ **2,1GB** — vẫn
  **không an toàn trên máy 8GB hiện tại** khi SQL + 13 dịch vụ .NET đang
  chiếm phần lớn RAM (RAM available đo được có lúc chỉ ~140–600MB).
  Chạy đủ 11 cùng lúc có nguy cơ đẩy máy vào swap/OOM và kéo sập backend.
- An toàn trên máy này: chạy thường trực **2–3 cổng chính** khi RAM
  available còn >400MB sau khi chạy, các cổng còn lại để trong
  `shed-next.txt`, bật khi cần.
- Chạy đủ 11 thường trực cần máy riêng hoặc thêm RAM: ước lượng tối thiểu
  **+4GB** cho web (app warm + đệm build/đỉnh tải), tách khỏi máy SQL càng tốt.
- Chưa chứng minh: RSS khi đăng nhập thật/tải nghiệp vụ nặng (báo cáo,
  xuất file) ở heap 256MB — theo dõi khi deploy cổng đầu tiên.
- Build vẫn phải tuần tự từng app một (`taskset -c 0`,
  `NODE_OPTIONS=--max-old-space-size=1024`), không build trên máy đang phục vụ
  giờ cao điểm.

## Thành phần trong thư mục này

- `run-next-portal.sh <app>` — launcher 1 app: kiểm tra `.next/BUILD_ID`
  tồn tại (chỉ tồn tại, xem cảnh báo build cũ dưới), `.env.local`, từ chối
  nếu cổng đã có tiến trình, proxy unset, heap trần `NEXT_HEAP_MB` (mặc định
  256 thống nhất mọi template), bind 127.0.0.1. Ưu tiên standalone
  `server.js` (đồng bộ `.next/static` + `public` + `.env.local` vào gói
  standalone mỗi lần khởi động), thiếu standalone thì fallback `next start`.
  Cả 11 cổng đã bật `output: 'standalone'` trong `next.config.ts` (dot-213).
- `recovery-next.sh` — mẫu recovery idempotent, **default-deny** (dot-502):
  thiếu `~/workspace/shed-next.txt` hoặc file rỗng thì **không khởi động
  cổng nào** (trước đây thiếu file = thử bật cả 11, ngược kết luận RAM).
  Muốn chạy phải tạo shed file tường minh liệt kê mọi app không chạy thường
  trực, chỉ để ngoài 2–3 cổng đã chốt trên máy 8GB; máy riêng muốn bật cả 11
  cũng phải ghi tường minh 1 dòng comment (vd `# allow-all`). Đọc shed có
  chuẩn hoá (dot-596): trim whitespace đầu/cuối từng dòng (CRLF, space, tab
  đều khớp), bỏ dòng trống/BOM; cổng chỉ mở khi có ≥1 dòng có nghĩa (tên
  app hoặc comment tường minh `#...`) — file toàn whitespace hoặc toàn dòng
  lạ vẫn default-deny 0 cổng kèm cảnh báo, dòng lạ (vd gõ sai tên app) bị
  cảnh báo và bỏ qua. Chốt phụ: dừng khởi động thêm khi RAM available
  <400MB. **Chưa gắn vào `recovery.sh` prod/watchdog** — gắn là bước deploy
  riêng, sau khi user quyết cổng nào.
- `systemd/openhis-next@.service` — mẫu unit 1 app (`NEXT_HEAP_MB=256` thống
  nhất launcher/README, `MemoryMax=512M` là trần bảo vệ không phải ngân sách
  RAM, restart on-failure) cho máy chủ thật; chỉ enable số cổng đã chốt theo
  RAM, không enable cả 11 theo mặc định. Máy hiện tại sống bằng
  recovery.sh + watchdog; chưa cài unit, không tự cài.

## Cảnh báo bắt buộc trước mọi lần deploy (dot-501)

- **BUILD_ID cũ = chạy code cũ.** Launcher chỉ kiểm tra `.next/BUILD_ID` tồn
  tại và cảnh báo khi HEAD repo mới hơn mốc build; nó không chứng minh bản
  build khớp source. Nếu có commit chạm app/`packages` sau lần build, phải
  **rebuild tuần tự từng app** trước khi deploy, nếu không sẽ chạy code cũ
  lặng lẽ. Đối chiếu mốc build trong log launcher với commit chạm app/packages.
- **`NEXT_PUBLIC_*` là build-time.** Các biến này đã đóng vào client bundle
  lúc build; đổi port/URL public trong `.env.local` sau build không có hiệu
  lực với client, copy `.env.local` vào standalone lúc start chỉ đổi biến
  server-runtime. Đổi bất kỳ `NEXT_PUBLIC_*` nào (vd lên máy/tên miền thật)
  **bắt buộc rebuild** app đó, sửa env rồi restart là chưa đủ và sẽ deploy
  sai URL lặng lẽ.

## Quy trình deploy 1 cổng (khi user quyết)

1. Build tuần tự đúng 1 app ở `nextjs/` (pnpm `~/.local/bin/pnpm`), ghi
   BUILD_ID + mốc build: `pnpm --filter @his-next/<app> build`. Không chạy
   script `build` ở root `nextjs/` cho deploy 1 cổng — nó build cả packages,
   `web-sample` và `mobile`, nặng RAM/đĩa ngoài phạm vi. Build lại cũng bắt
   buộc khi BUILD_ID cũ hơn source hoặc khi đổi `NEXT_PUBLIC_*` (mục trên).
2. Kiểm tra `.env.local` đủ khóa theo `.env.local.example` của chính app đó
   (khóa khác nhau theo app, không dùng root `.env.example` làm chuẩn;
   không in giá trị).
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

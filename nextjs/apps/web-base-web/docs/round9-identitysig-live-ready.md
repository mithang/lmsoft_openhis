# Vòng 9 slice 1/6 — identitySig sẵn sàng live (dot-3394)

- **Nhánh:** `dot-3394-baseweb-identitysig-live-ready`, từ V2.2
  `849ed8402`, worktree riêng. Không merge, không push; parent
  verify và merge.
- **Phạm vi duy nhất:** registry `identitySig` và mã liên quan
  trong `nextjs/apps/web-base-web`. Không sửa `Shell.tsx`,
  `globals.css` hay ma trận `docs/review100-matrix.md`.

## 1. Planning (kế hoạch)

Đọc `docs/identity-sig-registry.md` (dot-3386: đang làm, chưa
live, domain chưa chốt trong tài liệu) và đợt L1 của
`docs/livecheck112-plan.md` (nền phiên và `identitySig` kiểm
trước; probe âm không chạm cơ sở dữ liệu phải nhận
`IDENTITY_SIG_INVALID`). Mục tiêu slice: đóng residual sẵn sàng
live ở mức mã nguồn để đợt L1 chạy được ngay khi triển khai và
đặt biến môi trường — không tự tuyên bố PASS live.

## 2. Review (rà soát trước khi làm)

- Mã ký đã merge ở vòng 7: `src/lib/identity-sig.ts` và
  `src/lib/base-api.ts` (dot-3382), cắt chữ ký giả của trình
  duyệt (dot-3383), secret phiên và rotation (dot-3384), khóa
  envelope ngoài HOSP.API (dot-3385). Mọi caller HOSP.API đi qua
  `callBase` (`base-bff.ts`, `code-lookups-server.ts`,
  `visit-num.ts`); chỉ `base-api.ts` gọi `hospApiUrl()`.
- Residual thật còn lại: (a) registry còn ghi trạng thái cũ và
  domain "chưa tự chọn", lệch mã nguồn đã merge; (b) chưa có
  kiểm thử mô phỏng phía kiểm chứng để chứng minh probe âm bị
  từ chối và envelope ký đúng qua; (c) chưa có khóa máy cho tập
  đường gọi và domain ba nơi (BFF, verifier backend, tài liệu).
- Rủi ro khi bật kiểm chứng phía máy chủ vẫn như registry ghi:
  caller chưa ký của `BaseController` (web-sett) sẽ nhận
  `IDENTITY_SIG_INVALID`; thứ tự bật và biến môi trường giữ
  nguyên trong registry, slice này không đổi.

## 3. Development (thực hiện)

- `docs/identity-sig-registry.md`: trạng thái cập nhật thành
  "ĐÃ KÝ Ở MÃ NGUỒN, SẴN SÀNG LIVE, CHƯA LIVE"; domain đã chốt
  ký đúng hai domain chung phía máy chủ, không sửa verifier;
  điều kiện đóng vòng 7 mục 1 ghi đã đạt ở mức mã nguồn, các
  mục bằng chứng live còn lại giữ nguyên.
- `tests/unit/dot3394-baseweb-identitysig-live-ready.test.ts`:
  mô phỏng độc lập verifier backend (HMAC, cửa sổ ±5 phút giờ
  Việt Nam, hash payload hiệu lực, tiêu nonce một lần) và khóa
  registry (domain ba nơi khớp nhau; chỉ `base-api.ts` và định
  nghĩa trong `env.ts` chạm `hospApiUrl()` trong `src`).
- `tests/unit/dot3386-baseweb-identity-docs-matrix.test.ts`:
  cập nhật hai khẳng định trạng thái theo registry mới, còn lại
  giữ nguyên.

## 4. Testing (kiểm thử)

Kiểm thử targeted của slice này và các kiểm thử identity liên
quan (dot-3382 đến dot-3386) phải PASS; kết quả ghi ở mục 6 sau
khi chạy. Probe âm trong kiểm thử: envelope không ký, chữ ký
giả, chữ ký của action khác, sửa payload hoặc danh tính sau khi
ký, phát lại cùng envelope, `GetToken` không ký hoặc chữ ký giả
đều bị từ chối `IDENTITY_SIG_INVALID`; envelope và `GetToken`
ký đúng qua; chữ ký giả không tiêu nonce nên envelope thật gửi
sau vẫn qua; mỗi lần thử lại một nonce mới;
`IDENTITY_SIG_INVALID` không bị coi là token hết hạn để thử lại.

## 5. Review (rà soát sau khi làm)

- Không đổi hành vi chạy thật: slice chỉ sửa tài liệu và kiểm
  thử, mã ký giữ nguyên như đã merge ở vòng 7.
- Không ghi giá trị secret, credential hay token vào tài liệu,
  kiểm thử (chỉ secret giả cố định) hoặc báo cáo.
- Giao diện không đổi nên không có thay đổi ocean hay nội dung
  hiển thị; tài liệu tiếng Việt đủ dấu.
- Chưa live: chưa triển khai bản ký lên máy chủ đang chạy, chưa
  đặt `BFF_SESSION_SECRET` hai phía, chưa probe âm trên máy chủ
  thật, chưa ảnh desktop và mobile. Các việc đó thuộc đợt L1
  của web-checker theo `docs/livecheck112-plan.md`, kèm rà
  caller chưa ký (web-sett) trước khi bật kiểm chứng phía
  HOSP.API.

## 6. Publishing (bàn giao)

- Bàn giao nhánh cho parent verify và merge; worker không merge,
  không push, không xóa nhánh.
- Bằng chứng kiểm thử targeted ghi trong báo cáo bàn giao kèm
  mã băm commit.

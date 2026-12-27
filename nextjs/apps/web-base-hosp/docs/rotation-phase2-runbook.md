# Runbook diễn tập rotation secret — pha 2 dual-secret (X-04/X-09)

Cập nhật dot-2909 (review161 slice4, đính chính pha 1 —
xem Trình tự ba pha) trên nền dot-2902 (review160 slice3),
dual-secret dot-2890 + ký GetToken `bffSig`/ràng negotiate
`hubticket` dot-2897. Tài liệu vận hành này + script
`scripts/rotation-phase2-probe.mjs` biến bước pha 2 trong
checklist `docs/identity-sig-registry.md` thành probe chạy
được. **Không ghi giá trị secret/credential/token vào tài
liệu này, repo, log, report hay ảnh chụp** — chỉ tên biến
môi trường. Secret mới sinh và giữ trong secret store;
parent/launcher nạp env cho tiến trình, không gõ giá trị
vào shell history, không truyền qua argv (lộ qua `ps`).

## Phạm vi và nguyên tắc

- Cửa sổ dual-secret áp cho ba họ ký: `identitySig`
  (Base/suppliers/notice), `bffSig` (`Auth/GetToken`) và
  `hubTicket` (`signalr/negotiate` + WebSocket). Signer chỉ
  ký secret hiện tại; verifier chấp nhận hiện tại +
  `*_PREVIOUS` trong cửa sổ.
- Session cookie BFF ký cùng `BFF_SESSION_SECRET` hiện tại
  không có PREVIOUS: đổi secret ở pha 2 làm cookie cũ mất
  hiệu lực, người dùng đăng nhập/SSO-adopt lại — hành vi
  đúng, lên lịch ngoài giờ cao điểm và thông báo trước.
- Credential tài khoản dịch vụ `SVC_NEXTJS_*` không thuộc
  cửa sổ này; dual-credential vẫn là residual vận hành
  riêng (cần backend/AuthCenter chấp nhận song song).
- web-base-web và web-sett chưa ký `identitySig`/`bffSig`:
  chỉ bật env secret phía HOSP.API 5333 khi mọi caller đang
  chạy đã ký, hoặc hai portal đó đang dừng — nếu không
  chúng nhận `IDENTITY_SIG_INVALID` ngay ở GetToken.
- Rotation định kỳ ≤ 90 ngày; nghi lộ secret thì bỏ qua
  pha 1, đổi thẳng hiện tại + gỡ PREVIOUS ngay (mục
  rollback), chấp nhận envelope/ticket đang bay bị từ chối.
- **Đính chính dot-2909 (defect r160)**: bản cũ bảo pha 1
  đặt PREVIOUS trùng secret hiện tại, nhưng PREVIOUS trùng
  hiện tại bị code từ chối fail-closed ở BFF, backend và
  script. Quy trình đúng: pha 1 không đặt `*_PREVIOUS`; giá
  trị khác hiện tại chỉ xuất hiện ở pha 2 (hiện tại = mới,
  `*_PREVIOUS` = cũ). Không nới code cho PREVIOUS trùng.

## Biến môi trường (chỉ tên, không giá trị)

| Nơi | Biến | Pha 2 phải là |
| --- | --- | --- |
| BFF web-base-hosp | `BFF_SESSION_SECRET` | secret mới |
| BFF web-base-hosp | `BFF_SESSION_SECRET_PREVIOUS` | secret cũ |
| HOSP.API 5333 | `BFF_SESSION_SECRET` | secret mới (khớp BFF) |
| HOSP.API 5333 | `BFF_SESSION_SECRET_PREVIOUS` | secret cũ (khớp BFF) |
| HOSP.API 5333 | `NOTICE_HUB_TICKET_SECRET` | secret mới (khớp BFF) |
| HOSP.API 5333 | `NOTICE_HUB_TICKET_SECRET_PREVIOUS` | secret cũ (khớp BFF) |
| HOSP.API 5333 | `IDENTITY_NONCE_REDIS_CONNECTION` hoặc `RedisConfig__Connection` | Redis nonce tới được từ mọi instance |
| Tiến trình chạy script | cặp `BFF_SESSION_SECRET[_PREVIOUS]` (+ `NOTICE_*` nếu đặt) và `HOSP_API_URL` | cùng cặp với BFF/5333, nạp từ cùng secret store/launcher |

Secret phải ≥ 32 ký tự, PREVIOUS khác hiện tại; PREVIOUS
đặt mà hỏng/trùng/thiếu hiện tại là lỗi cấu hình fail-closed
ở cả BFF, backend và script. Cặp `NOTICE_*` nếu đặt phải
khớp cặp `BFF_SESSION_SECRET` tương ứng (BFF mint ticket
bằng `BFF_SESSION_SECRET`, backend verify bằng
`NOTICE_HUB_TICKET_SECRET`) — script từ chối chạy khi lệch
để không che cấu hình gãy. `HOSP_API_URL` phải là https,
hoặc http loopback (`127.0.0.1`/`localhost`), không
userinfo/query/fragment.

## Trình tự ba pha (tóm tắt, chi tiết ở registry)

1. **Pha 1 chuẩn bị**: giữ hiện tại = cũ ở BFF + 5333,
   pha 1 không đặt `*_PREVIOUS` (unset/rỗng), không đặt
   trước secret mới vào PREVIOUS; sinh secret mới trong
   secret store, kiểm tra luồng thật còn qua và cookie
   phiên cũ còn sống. Không restart chỉ để chuẩn bị
   PREVIOUS — pha này không nạp env mới.
2. **Pha 2 chuyển**: hiện tại = mới, `*_PREVIOUS` = cũ ở
   mọi instance, thứ tự verifier trước, signer sau — 5333
   trước, BFF sau: 5333 deploy cặp mới/cũ trước (chấp nhận
   cả hai), BFF deploy cùng cặp sau (bắt đầu ký mới). BFF
   trước thì ký mới trong khi 5333 còn chỉ nhận cũ, bị từ
   chối lệch pha. Chạy script mục dưới
   ngay sau khi các instance đã lên. Envelope/ticket ký
   secret cũ còn trong cửa sổ (±5 phút / TTL 120s) vẫn qua
   nhờ PREVIOUS; luồng mới ký secret mới; cookie cũ mất
   hiệu lực là đúng kỳ vọng.
3. **Pha 3 đóng**: chờ ≥ 15 phút từ pha 2 và mọi instance
   đã ở secret mới, gỡ `*_PREVIOUS` mọi nơi +
   restart/redeploy, hoàn tất trong 24 giờ. Sau pha 3,
   envelope/ticket/GetToken ký secret cũ phải bị từ chối
   (`IDENTITY_SIG_INVALID` / negotiate `401`).

## Chạy script pha 2

Trong thư mục `nextjs/apps/web-base-hosp`:

```sh
# 1) Harness không mạng, không cần secret thật (CI/kiểm tra script):
node scripts/rotation-phase2-probe.mjs --dry-run --ephemeral

# 2) Dry-run với cặp env pha 2 thật (vẫn không mạng):
node scripts/rotation-phase2-probe.mjs --dry-run

# 3) Probe live pha 2 thật tới HOSP.API (parent/web-checker,
#    sau deploy pha 2; env đã nạp sẵn, không gõ giá trị):
node scripts/rotation-phase2-probe.mjs --live --confirm-phase2
```

- Mặc định là `--dry-run`: không mạng, không login, không
  ghi. `--ephemeral` tự sinh cặp secret trong bộ nhớ, chỉ
  dùng cho dry-run; `--live` cấm `--ephemeral` và bắt buộc
  `--confirm-phase2`.
- Exit code: `0` mọi check PASS, `1` có check FAIL, `2`
  lỗi cấu hình/tham số (chỉ nêu tên biến). Output JSON chỉ
  gồm `id/pass/expected/observed` (mã HTTP + `sub_code`);
  không in secret, chữ ký, ticket, token, mật khẩu hay body.
- Probe live write-free: account/identity `ZZFAKE` + mật
  khẩu ngẫu nhiên + svc token giả, không credential thật,
  không login, không chạm action nghiệp vụ/DB ghi.
  Negotiate ký đúng chỉ cấp `connectionToken` SignalR hết
  hạn ngắn (script chỉ kiểm có mặt, không in, không nối
  hub). GetToken ký đúng dừng ở `AUTH_FAILED` vì account
  ZZFAKE không tồn tại — không cấp token.

## Đọc kết quả live pha 2

| Nhóm check | Kỳ vọng PASS | Ý nghĩa |
| --- | --- | --- |
| `health-origin-unsigned` | HTTP bất kỳ | Origin tới được; health unsigned có chủ đích (compensating control ở registry) |
| `gettoken-unsigned`, `gettoken-fake-sig` | `IDENTITY_SIG_INVALID`, không token | Cổng `bffSig` bật, unsigned không thành oracle credential |
| `gettoken-previous`, `gettoken-current` | `AUTH_FAILED`, không token | Qua cổng sig (PREVIOUS/hiện tại) rồi credential ZZFAKE bị từ chối — cửa sổ dual-secret sống |
| `gettoken-replay-current` | `IDENTITY_SIG_INVALID` | Nonce dedupe (Redis) chặn replay nguyên body |
| `base-unsigned` | `IDENTITY_SIG_INVALID` | Cổng `identitySig` bật trước action/DB |
| `base-previous`, `base-current` | `TOKEN_IS_EXPIRED` hoặc `TOKEN_IS_ILLEGAL` | Qua cổng sig rồi svc token giả bị từ chối, không chạm action |
| `base-replay-current` | `IDENTITY_SIG_INVALID` | Nonce dedupe envelope chặn replay |
| `negotiate-no-ticket`, `negotiate-fake-ticket`, `negotiate-other-identity-ticket` | HTTP `401`, không `connectionToken` | Negotiate ràng ticket thật, không xin token bằng identity tự khai |
| `negotiate-previous-ticket`, `negotiate-current-ticket` | HTTP `200` + `connectionToken` (không in) | Ticket ký cũ/mới đều qua trong cửa sổ |

## Dừng và rollback

Dừng diễn tập khi bất kỳ điều nào sau đây xảy ra ngoài kỳ
vọng cookie pha 2. Khi quyết định rollback về pha 1: hiện
tại = cũ, gỡ `*_PREVIOUS`, thứ tự signer trước, verifier
sau — BFF trước, 5333 sau (5333 còn cửa sổ dual-secret nên
vẫn nhận chữ ký cũ của BFF trong lúc chờ; 5333 trước sẽ chỉ
nhận cũ trong khi BFF còn ký mới). Đang ở pha 2 mà chỉ lệch
một nơi thì sửa nơi lệch về đúng cặp hiện tại = mới,
`*_PREVIOUS` = cũ thay vì rollback vội:

- Unsigned/sig giả qua được cổng (`AUTH_FAILED` thay vì
  `IDENTITY_SIG_INVALID`, negotiate không ticket nhận
  `200`): backend chưa bật secret hoặc đang staged — kiểm
  tra env phía 5333 đã nạp + đã restart chưa, không tuyên
  bố rotation đóng.
- Ký PREVIOUS FAIL trong khi ký hiện tại PASS: PREVIOUS
  chưa deploy/không khớp giữa BFF, 5333 và tiến trình
  script — sửa nơi lệch về cặp pha 2, hoặc rollback về
  pha 1 theo thứ tự trên; lặp probe nền, không thử secret
  đoán.
- Ký hiện tại FAIL trong khi PREVIOUS PASS: secret mới
  lệch giữa các nơi — sửa nơi lệch hoặc rollback như trên,
  rà soát nguồn nạp env (chỉ tên biến/nguồn, không in giá
  trị).
- Replay PASS (không bị dedupe): nonce store Redis hỏng/
  không tới được — dừng, sửa Redis/env trước khi tiếp tục;
  không lùi về dedupe in-process ở production.
- Luồng thật desktop/mobile hoặc session/idle gãy ngoài
  việc đăng nhập lại ở pha 2: rollback về pha 1 theo thứ tự
  trên, ghi thời gian ICT + `sub_code`/HTTP quan sát được.

Nghi lộ secret: đổi thẳng secret hiện tại sang giá trị mới
+ gỡ `*_PREVIOUS` ngay ở mọi nơi + restart/redeploy, người
dùng đăng nhập lại, ghi sự kiện + thời gian vào report
(không ghi giá trị), rồi diễn tập lại từ pha 1 với cặp mới
khi ổn định.

## Bằng chứng phải ghi mỗi lần diễn tập

- Thời gian ICT bắt đầu/kết thúc từng pha, người/parent
  thực hiện deploy, số instance 5333 (replay chéo instance
  nếu ≥ 2, hoặc ghi rõ một instance).
- Output JSON của script (đã khử secret sẵn) cho dry-run
  env + live pha 2; sau pha 3 lặp probe âm và ghi kết quả
  ký secret cũ bị từ chối.
- Ảnh desktop + mobile sau login lại ở pha 2, session/idle
  còn sống, số POST ghi ngoài ZZFAKE phải bằng 0.
- Lịch rotation kế tiếp ≤ 90 ngày đã đặt; thiếu pha/bằng
  chứng nào thì ghi PARTIAL kèm phần thiếu, không tự
  promote X-04/X-09.

## Residual sau dot-2909

- dot-2909 đính chính pha 1 (không đặt PREVIOUS trùng hiện
  tại) đồng bộ registry/runbook/probe, khóa bằng test
  dot2909; script + runbook khóa bằng test dot2902 và dry-run
  ephemeral; live pha 1–3 thật, deploy env và bằng chứng
  web-checker thuộc parent — chưa có bằng chứng live thì
  X-04/X-09 vẫn PARTIAL.
- Dual-credential `SVC_NEXTJS_*`, rate-limit riêng cho
  `/api/connection-status` (vòng X-18) và ký cho
  web-base-web/web-sett thuộc vòng của chúng.

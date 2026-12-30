# Vòng 14 slice S1 — sửa đường đọc checkstate ủy quyền cơ sở (LC-030/036)

- **Nền:** V2.2 `5eeac579f`, branch `dot-r14-baseweb-s1-checkstate`,
  worktree `~/workspace/wt-r14-s1`.
- **Phạm vi duy nhất:** đường đọc ủy quyền họ F3 — ba tệp BFF
  (`src/lib/base-actions.ts`, `src/lib/base-bff.ts`,
  `src/lib/base-api.ts`), test liên quan và tài liệu này. Không sửa
  đường ghi, giao diện, backend .NET, kiến trúc SSO/session hay khóa
  dữ liệu thật. Không hợp nhất, không đẩy mã, không đăng nhập trực
  tiếp, không đụng HO71.

## 1. Planning (kế hoạch)

Mục tiêu: tìm đúng khóa mà backend tính `checkstate` ở
`GetAuthOrganizeList`, đối chiếu khóa ghi của
`UpdateAuthOrganizeList`, giải thích bằng chứng vòng 13 (lưu ủy
quyền có một hàng giả trong SQL nhưng API đọc trả `checkstate`
bằng 0, giao diện hiện 0/1, danh sách chỉ có một cơ sở cấp cao
nhất và cơ sở mới tạo không xuất hiện), rồi sửa tối thiểu đúng gốc
để LC-030/036 đọc lại được trạng thái đã lưu.

## 2. Review (senior tự approve)

Đối chiếu mã gốc và mã hiện tại cho kết quả sau:

| Đường | Khóa ứng dụng | Khóa cơ sở | Nơi lưu/đọc |
| --- | --- | --- | --- |
| Ghi `Application_UpdateAuthOrganizeList` | `keyValue` là `Sys_Application.Id` | `orgList[]` là `Sys_Organize.Id` | Ghi `Sys_OrganizeApplication(ApplicationId, OrganizeId)` trong `SysApplicationDmnService.UpdateAuthOrganizeList` |
| Đọc đúng `Organize_GetAuthOrganizeList` có `appid` | `appid` là `Sys_Application.Id` | `checkstate` đếm `t.Id == item.Id` theo `Sys_Organize.Id` | `GetAuthedOrgListByAppId(appid)` nối `a.OrganizeId = b.Id`, danh sách mọi cơ sở `zt = '1'` |
| Đọc khi thiếu `appid` | Không có | Danh sách đã ủy quyền rỗng | Rơi nhánh `GetValidTopOrgList()` chỉ cơ sở cấp cao nhất (`ParentId is null`, `zt = '1'`), `checkstate` luôn 0 |

Kết luận: khóa đọc và khóa ghi vốn khớp nhau, backend .NET và
action/controller gốc (`Organize/GetAuthOrganizeList?appid=`,
`Application/UpdateAuthOrganizeList`) không sai. Lỗi nằm ở lớp BFF
của web-base-web: giao diện gửi đúng `appid`, nhưng
`sanitizeBasePayload` coi `appid` là trường identity cấm nên cắt
mất, rồi `buildBaseEnvelope` lại coi `appid` là khóa envelope nên
cắt lần hai. Backend vì thế không bao giờ nhận `appid`, luôn rơi
nhánh chỉ cơ sở cấp cao nhất — khớp trọn bằng chứng vòng 13, kể cả
việc cơ sở con mới tạo không xuất hiện và hàng ủy quyền đã lưu
không phản ánh thành `checkstate` bằng 1.

Senior tự approve phương án sửa hẹp nhất theo mẫu web-base-hosp
dot-2398 đã duyệt trước đó: chỉ action đọc
`Organize_GetAuthOrganizeList` được giữ `appid`/`appId` scalar cấp
cao nhất qua hai lớp BFF; mọi action khác, `appid` lồng sâu và các
trường identity còn lại vẫn bị cắt. Không đổi khóa dữ liệu, không
nới quyền, không chạm SSO/session. `appid` nằm trong payload hiệu
lực đã ký `identitySig` (cả phía ký lẫn `IdentitySigVerifier` phía
backend đều không coi `appid` là khóa envelope) nên chữ ký vẫn
khớp hai phía.

## 3. Development (phát triển)

- `src/lib/base-actions.ts`: `sanitizeBasePayload(input, action?)`
  chỉ giữ `appid` scalar cấp cao nhất khi action đúng
  `Organize_GetAuthOrganizeList`; đệ quy entity/mảng không truyền
  cờ ngoại lệ nên `appid` lồng sâu vẫn bị cắt.
- `src/lib/base-bff.ts`: dispatch truyền `action` vào sanitize để
  ngoại lệ áp đúng một action đọc.
- `src/lib/base-api.ts`: `buildBaseEnvelope` không cắt `appid`
  scalar khi action đúng `Organize_GetAuthOrganizeList`; action
  khác hoặc không khai action vẫn cắt như cũ, identity envelope vẫn
  do máy chủ ghi đè.
- Test mới `tests/unit/round14-s1-checkstate-appid.test.ts` khóa
  ngoại lệ hai lớp, chuỗi sanitize rồi envelope, chữ ký
  `identitySig` có `appid` trong payload hiệu lực, và đối chiếu
  khóa đọc/ghi trong mã backend .NET. Hai test khóa chuỗi cũ
  (dot-3383, dot-517) cập nhật theo chữ ký gọi mới có `action`.

## 4. Testing (kiểm thử)

Chạy thật trên worktree này bằng vitest của ứng dụng (không dựng
Next.js, không đăng nhập trực tiếp):

- Đợt một, 7 tệp liên quan (test mới của slice, dot-3383, dot-517,
  dot-523, dot-3382, dot-3347, round13-s3): **92/92 xanh**, trong đó
  test mới 11/11.
- Đợt hai, 3 tệp sanitize nền (base-dot147, dot-285, dot-1496):
  **19/19 xanh**.
- Kiểm tra kiểu toàn ứng dụng `tsc --noEmit`: **đạt**, không lỗi.

## 5. Review (rà soát sau kiểm thử)

Diff chỉ nằm trong phạm vi đã khai: ba tệp BFF đường đọc, hai test
khóa chuỗi cập nhật theo chữ ký gọi mới, một test mới và tài liệu
này. Không sửa backend .NET vì khóa đọc/ghi đã khớp; không sửa
đường ghi hay giao diện. Ngoại lệ `appid` bị khóa chặt theo đúng
một action, chỉ cấp cao nhất, chỉ scalar, nên client vẫn không giả
được identity envelope ở bất kỳ action nào khác.

Giới hạn trung thực: slice này chứng minh ở tầng mã và kiểm thử
đơn vị. LC-030/036 chỉ được nâng PASS trực tiếp sau khi parent hợp
nhất, dựng lại và người kiểm tra web trực tiếp chạy lại kịch bản
vòng 13 (tạo cơ sở giả, lưu ủy quyền, đọc lại thấy cơ sở con xuất
hiện và `checkstate` bằng 1, giao diện hiện 1/1) trên bản dựng đã
hợp nhất. Slice không tự nâng PASS live cho mục nào.

## 6. Publishing (phát hành)

Commit local trên branch `dot-r14-baseweb-s1-checkstate` cho parent
kiểm chứng, hợp nhất và đẩy mã. Slice không tự hợp nhất, không đẩy
mã, không xóa Web MVC, không commit symlink `node_modules` hay
`.env.local`.

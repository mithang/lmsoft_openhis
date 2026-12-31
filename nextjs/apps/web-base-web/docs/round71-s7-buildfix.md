# Vòng 71 S7 — sửa build lint + web-check lại (web-base-web)

Nền: V2.2 `01b95e5d2`, branch `dot-r71-baseweb-webcheck`,
worktree `~/workspace/wt-r71-webcheck`. Worker S7 không
merge/push, không chạm `Shell.tsx`, không HO71.

## Planning

Web-checker vòng 71 FAIL-BUILD lint trên nền, hai lỗi:

1. `src/components/OceanConfirmDialog.tsx:108` — disable
   comment `react-hooks/exhaustive-deps`, rule không tồn tại
   trong eslint config gốc `nextjs/eslint.config.mjs` (chỉ
   `@eslint/js` recommended + `typescript-eslint` recommended
   + `no-console`), nên chính comment bị báo lỗi.
2. `src/lib/catalog.ts:1159` — destructure
   `_ok/_data/_total/_source` để bỏ khóa dự trữ khỏi `extra`
   của `catalogOk`, bốn biến thừa bị `no-unused-vars` (config
   gốc không có ignore pattern cho rest-sibling).

Phạm vi sửa đúng hai file trên, thêm
`tests/unit/round71-s7-buildfix.test.ts` và tài liệu này.
Không sửa eslint config để né lỗi, không thêm disable comment
mới, không đổi hành vi nghiệp vụ.

## Review (thiết kế sửa, senior tự phê duyệt)

- `OceanConfirmDialog`: kiểm deps thật — `restoreFocus` chỉ
  đọc `openerRef`, `document` và helper import
  `focusRestoreTarget`, không đọc state/prop nào. Cách đúng
  gốc là ổn định hàm bằng `useCallback(..., [])` rồi khai
  deps thật: effect gỡ component `[restoreFocus]`, effect
  mở/đóng `[request, restoreFocus]`. Vì `restoreFocus` ổn
  định suốt vòng đời component, hai effect không chạy lại
  thêm lần nào so với trước; hành vi trả tiêu điểm khi đóng
  qua `request -> null` và khi cha gỡ hẳn component (vòng 70
  S3) giữ nguyên.
- `catalogOk`: thay destructure-bỏ-khóa bằng lọc
  `Reflect.ownKeys(extraSource)` loại bốn khóa dự trữ
  `ok/data/total/source` và khóa không liệt kê, rồi
  `Object.fromEntries`. So với rest cũ: khóa chuỗi liệt kê
  giữ nguyên giá trị, khóa symbol liệt kê vẫn được sao,
  khóa không liệt kê vẫn bị bỏ, getter chỉ gọi một lần, và
  `__proto__` trong `extra` được định nghĩa thành thuộc tính
  riêng (không đổi prototype — an toàn hơn gán thẳng).
  Không dùng lại `stripEnvelopeKeys` vì helper đó cắt khóa
  bí mật đệ quy cho đường gửi upstream, khác hợp đồng
  response ở đây (extra hợp lệ như `note`/`orgFiltered`
  phải giữ nguyên văn).
- Guard hồi quy: test tĩnh cấm `eslint-disable` và bốn biến
  thừa quay lại trong hai file, test hành vi chốt
  `catalogOk` không cho `extra` ghi đè
  `ok/data/total/source`, `[]`/tổng 0 thật, `__proto__`
  không pollute, khóa không liệt kê bị bỏ, mảng thưa vẫn
  ném `TypeError` (vòng 70 S4).

## Development

- `OceanConfirmDialog.tsx`: import `useCallback`,
  `restoreFocus` thành `useCallback` deps rỗng, bỏ disable
  comment, hai effect khai deps thật.
- `catalog.ts`: lọc khóa dự trữ bằng
  `Reflect.ownKeys` + `Object.fromEntries`, không biến thừa.
- Thêm test + tài liệu này. Một commit duy nhất.

## Testing

- ESLint hai file đã sửa (config gốc): phải sạch.
- Targeted test `round71-s7-buildfix` + test liên quan
  vòng 70 S3/S4 và `catalog-dot55`.
- `tsc --noEmit` toàn app.
- Sau commit: web-check live trọn trên chính worktree đã
  sửa (build standalone flock heavy-gate RAM >= 1400MB,
  heap1536, taskset, cổng 3538; login demo an toàn 1
  lần/lượt; 21 màn desktop+mobile mẫu 3; tree; form invalid
  POST ghi = 0; counts DB trước/sau; idle 60s; logout; dừng
  staging exact PID). Bằng chứng live ghi tại
  `hidden_files/verify-baseweb-r71-webcheck/REPORT.md` của
  goal (ngoài repo) kèm ảnh — tài liệu này viết trước live
  nên không tự ghi kết quả live vào đây.

## Publishing

Worker chỉ commit trên branch, không merge/push; parent
verify rồi merge/push theo quy trình. Residual: rule
`react-hooks/exhaustive-deps` vẫn không có trong config gốc
nên deps của các component khác chưa được máy kiểm — ngoài
phạm vi slice này, ghi nhận để parent cân nhắc bổ sung
plugin ở vòng riêng (không tự thêm dependency).

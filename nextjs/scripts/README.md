# nextjs/scripts

Script kiểm tra tĩnh chạy bằng Node thuần (không dependency), dùng cho CI
và chạy tay trước khi merge.

## check-column-keys.mjs

Guard hồi quy pattern "column key tiếng Việt / có dấu cách" (W95/W106,
dot-1301): chặn literal `key:` / `field:` / `rowKey:` / `paramKey:` chứa
dấu cách hoặc ký tự ngoài ASCII trong `nextjs/apps/*/src` — lớp lỗi làm
cột luôn trống vì key không khớp tên cột/alias API trả về (vd đọc
`'mã tài khoản'` thay vì `'Account'`), build vẫn xanh nên cần guard riêng.

```bash
# từ gốc repo
node nextjs/scripts/check-column-keys.mjs

# trỏ vào cây nextjs khác (vd chạy từ worktree sparse)
node nextjs/scripts/check-column-keys.mjs /path/to/nextjs
```

- Exit `0`: sạch. Exit `1`: có hit, in `file:dòng` cho từng hit.
  Exit `2`: không thấy thư mục `apps/` (sai đường dẫn).
- Loại trừ: `shots/`, `tests/`, `e2e/`, `__tests__/`, `*.test.*`,
  `*.spec.*`, dòng comment thuần, giá trị động/template `${...}`.
- Không quét `name:` (còn là nhãn/tiêu đề hiển thị hợp lệ).
- Ngoại lệ text tài liệu (không đọc dữ liệu): khai `ALLOWLIST` trong
  script kèm lý do, hoặc gắn marker `column-key-guard: allow` trên cùng
  dòng / dòng ngay trên.

Đã gắn vào `nextjs/package.json` scripts (dot-1302): chạy
`pnpm check:column-keys` từ thư mục `nextjs/` (tương đương
`node scripts/check-column-keys.mjs`). Repo chưa có cấu hình CI
(`.github/` v.v.) nên đây là điểm gắn cho CI khi có: thêm bước chạy
lệnh trên và coi exit `1` là fail.

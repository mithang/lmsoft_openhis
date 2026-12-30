# Vòng 12 — Lát 5: Dọn dẹp worktree đã hợp nhất và sạch

- Nhánh: `dot-3421-baseweb-worktree-cleanup`, tách từ `26670d244`.
- Phạm vi ghi trong kho mã: chỉ tệp này
  (`nextjs/apps/web-base-web/docs/round12-s5-workflow.md`).
- Việc chính nằm ngoài kho mã: dọn các worktree của `lmsoft_openhis`
  đã hợp nhất vào `V2.2` và sạch, bằng `git worktree remove` và
  `git branch -d` (không dùng `--force`, không dùng `-D`,
  không dùng `rm -rf`).

## 1. Lập kế hoạch (Planning)

- Kiểm kê toàn bộ worktree bằng `git worktree list --porcelain`.
- Với từng worktree, kiểm tra ba điều kiện: đã hợp nhất vào `V2.2`
  (`git merge-base --is-ancestor HEAD V2.2`), sạch
  (`git status --porcelain` rỗng) và không bị khóa (không có dòng
  `locked` trong bản kiểm kê).
- Danh sách bảo vệ tuyệt đối, không đụng tới: worktree chính `V2.2`,
  sáu worktree vòng 12 `wt-baseweb-r12-s1` đến `wt-baseweb-r12-s6`,
  các worktree còn thay đổi chưa lưu của `dot-1968`, `dot-1970`,
  `dot-1973`, mọi nhánh chưa hợp nhất (kể cả `dich-tieng-viet`) và
  `HO71`.
- Nếu có liên kết tượng trưng `node_modules` thì gỡ liên kết bằng
  `unlink` trước, không xóa xuyên qua đích của liên kết.

## 2. Rà soát kế hoạch (Review)

- Senior tự duyệt: chỉ xóa khi cả ba điều kiện hợp nhất, sạch và
  không bị khóa cùng đúng ngay trước thời điểm xóa; bất kỳ điều kiện
  nào không đạt thì giữ nguyên và ghi rõ lý do.
- Không xóa nhánh đứng riêng lẻ ngoài các nhánh gắn với worktree bị
  xóa trong lát này, tránh xóa nhầm nhánh đang chờ rà soát.
- Worktree tách rời (detached) và worktree còn thay đổi chưa lưu đều
  được giữ nguyên, kể cả khi phần đầu (HEAD) đã hợp nhất.

## 3. Phát triển (Development)

- Kiểm kê ban đầu: 36 worktree (kể cả worktree chính).
- Tám worktree đạt đủ điều kiện, đã kiểm tra lại ngay trước khi xóa
  và đã xóa kèm nhánh tương ứng bằng `git branch -d`:
  - `lmsoft_openhis-wt3409` — `dot-3409-baseweb-red-tests` (`58bb4c6ff`)
  - `lmsoft_openhis-wt3410` — `dot-3410-baseweb-ocean-css` (`357d71901`)
  - `lmsoft_openhis-wt3411` — `dot-3411-baseweb-viet-dau-pages` (`a4b3ee232`)
  - `lmsoft_openhis-wt3412` — `dot-3412-baseweb-ocean-components` (`514109b2e`)
  - `lmsoft_openhis-wt3413` — `dot-3413-baseweb-round11-matrix` (`cca2d12ee`)
  - `lmsoft_openhis-wt3414` — `dot-3414-baseweb-worktree-cleanup` (`04b47ff69`)
  - `lmsoft_openhis-wt3415` — `dot-3415-baseweb-safe-next-lint` (`f263e1583`)
  - `lmsoft_openhis-wt3416` — `dot-3416-baseweb-login-ocean-restore` (`c90a800f9`)
- Trong tám worktree trên không phát hiện liên kết tượng trưng
  `node_modules` nào cần gỡ trước.
- Sau khi dọn: còn 28 worktree. Dung lượng đĩa trống tăng từ khoảng
  52 GB lên khoảng 54 GB (số liệu `df -h` tại thời điểm đo, có thể
  dao động do các lát song song khác).

## 4. Kiểm thử (Testing)

- Chạy lại `git worktree list` sau khi xóa: 28 dòng, tám worktree và
  tám nhánh nêu trên không còn xuất hiện.
- Xác nhận sáu worktree vòng 12 `wt-baseweb-r12-s1` đến
  `wt-baseweb-r12-s6` vẫn còn nguyên, cùng các worktree bảo vệ
  `dot-1968`, `dot-1970`, `dot-1973`.
- Các worktree còn lại được giữ vì chưa hợp nhất hoặc còn thay đổi
  chưa lưu; không có worktree nào bị khóa trong lần kiểm kê này.
- Không xây dựng lại ứng dụng trong lát này vì chỉ thay đổi tài liệu
  và dọn worktree, không chạm mã nguồn chạy.

## 5. Rà soát lại (Review)

- Đối chiếu danh sách đã xóa với điều kiện hợp nhất và sạch: khớp
  hoàn toàn, không có mục nào thuộc danh sách bảo vệ.
- Giới hạn trung thực: dung lượng đĩa trống là số đo tại thời điểm,
  các lát song song có thể làm số này thay đổi sau đó; phần đĩa thu
  hồi được không tách riêng cho từng worktree.
- Việc còn tồn: các worktree chưa hợp nhất và còn thay đổi chưa lưu
  vẫn cần các vòng sau xử lý riêng, không tự ý xóa trong lát này.

## 6. Công bố (Publishing)

- Chỉ ghi một tệp tài liệu này trong worktree lát 5 và tạo một commit
  trên nhánh `dot-3421-baseweb-worktree-cleanup`.
- Không tự hợp nhất, không tự đẩy lên máy chủ; việc hợp nhất và đẩy
  do điều phối viên cấp trên thực hiện sau khi rà soát.

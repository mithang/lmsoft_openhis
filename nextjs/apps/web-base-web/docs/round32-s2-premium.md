# Vòng 32 slice S2 — premium ocean họ đầu trang tổ chức và ứng dụng

Quy trình bắt buộc: Planning → Review → Development → Testing → Review → Publishing (chỉ commit trên branch `dot-r32-baseweb-s2-premium`, không merge/push — parent duyệt).

## Planning — lựa chọn họ màn hình

- Nền: `1724b0198`, worktree riêng `~/workspace/wt-r32-s2`. Worker trước (lỗi restart drain) đã sửa dở 4 file đầu trang; respawn kiểm tra `git status`/diff trước, giữ và hoàn thiện phần dở vì đúng phạm vi, chỉ trình bày, không xóa mù.
- Họ được chọn: **đầu trang nhóm tổ chức và ứng dụng** — `/co-so`, `/co-so/chi-tiet`, `/co-so/ung-dung`, `/ung-dung`. Lý do: bốn trang cùng một họ quản trị nền tảng (cơ sở ↔ ứng dụng, cấp/thu quyền lẫn nhau) nhưng chưa có slice premium riêng thống nhất; hiện trạng trước slice còn phẳng và lệch chuẩn các họ đã nâng vòng 29–31: hero còn vòng tròn trang trí, eyebrow `text-xs` giãn hẹp, chip phạm vi cao 28px chữ `text-xs` không điểm nhấn, nhãn thẻ hướng dẫn `text-xs`, huy hiệu số mục ở `/ung-dung` 36px, thẻ CRUD quản trị ứng dụng chưa có vạch gradient đỉnh.
- Tránh đúng phân công: không chạm `Shell.tsx`, `BaseCrudClient.tsx`, trang từ điển, danh sách người dùng, hồ sơ người dùng, `ClientsDataPanel`, `DetailGroups`, biểu đồ, công cụ BHYT.
- Nghiên cứu mẫu sẵn có: `docs/ux-redesign-senior-approve.md` (trung thực dữ liệu, token ocean, thẻ trắng viền nhạt, nhãn phạm vi kèm chữ) và mẫu đã duyệt vòng 29–31 (hero xanh biển, vạch gradient, eyebrow chữ hoa, chip tối thiểu 44px, đỏ chỉ cho lỗi).

## Review — senior tự phê duyệt thiết kế

Senior tự approve (theo thẩm quyền đã giao), ghi rõ quyết định:

1. Bảng màu: xanh nước biển + trắng sạch qua token `--his-ocean-*`/`--his-gradient-*`/`--his-sidebar-*` sẵn có, nghiêm túc đúng HIS; không thêm màu mới, không amber/teal trang trí.
2. Hero bốn trang: bỏ vòng tròn trang trí, thêm vạch gradient đáy hero, eyebrow nâng `text-sm` giãn `0.14em` màu nhóm thanh bên, tiêu đề/mô tả giữ nguyên câu chữ.
3. Chip phạm vi (huy hiệu chữ) nâng tối thiểu 44px, chữ `text-sm`, thêm điểm nhấn gradient trang trí `aria-hidden`; nội dung chip giữ nguyên, phản ánh đúng phạm vi dữ liệu/thao tác thật của từng trang (dữ liệu thật qua API gốc, chỉ đọc/cấp/thu quyền) — không bịa số liệu, không hiện số giả.
4. Thẻ hướng dẫn trắng viền ocean giữ nguyên cấu trúc, nhãn nâng `text-sm` màu `--his-ocean-header` trên trắng.
5. Riêng `/ung-dung`: huy hiệu số mục 01/02 nâng 44px chữ `text-base`; thẻ CRUD quản trị ứng dụng thêm vạch gradient đỉnh và đệm trên tương ứng, cấu hình `BaseCrudClient` giữ nguyên.
6. Tiếp cận: chip/huy hiệu tối thiểu 44px, tương phản chữ/nền đạt AA ≥ 4,5:1 (kiểm bằng test, gồm đầu sáng của gradient hero và nền chip trắng 10% phủ lên xanh biển), tiếng Việt có dấu đầy đủ.
7. Không đổi API, nghiệp vụ, route, `data-testid`, payload hay nhãn truy cập; không POST mới. Chỉ trình bày phần đầu trang và khung thẻ.

## Development / Testing / Review / Publishing

- Development: hoàn thiện phần dở của worker trước trong 4 file `src/app/co-so/page.tsx`, `src/app/co-so/chi-tiet/page.tsx`, `src/app/co-so/ung-dung/page.tsx`, `src/app/ung-dung/page.tsx`; thêm test `tests/unit/dot-r32-s2-premium.test.ts` và tài liệu này. Không commit symlink/`node_modules`/`.env.local`, không đụng HO71.
- Testing: test targeted của slice + test cũ liên quan họ cơ sở/ứng dụng + `tsc --noEmit`. Không login, không `next build` (RAM gate thuộc controller/parent), không kiểm tra live trong slice này.
- Review: tự rà diff bảo đảm không đổi logic/payload/testid, không chuỗi tiếng Việt thiếu dấu mới, không màu ngoài token ocean.
- Publishing: commit trên branch riêng, không merge/push.

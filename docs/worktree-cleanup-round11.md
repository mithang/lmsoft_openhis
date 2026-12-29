# Dọn dẹp worktree vòng 11 — web-base-web (dot-3414)

- Ngày: 2026-12-30 (Asia/Saigon)
- Base: `V2.2` tại `2f127f4a2`
- Branch: `dot-3414-baseweb-worktree-cleanup`, worktree riêng `~/workspace/lmsoft_openhis-wt3414`
- Phạm vi: chỉ kiểm kê và gỡ worktree đã merge vào `V2.2` và sạch; không merge/push (parent xử lý), không đụng HO71.

## Quy trình 6 bước

1. **Planning**: Tiêu chí gỡ duy nhất: HEAD là tổ tiên của `V2.2` (`git merge-base --is-ancestor`) VÀ `git status --porcelain` rỗng. Giữ mọi worktree dirty, chưa merge, bị khóa, detached bẩn, HO71, các branch vòng 11 `dot-3409`–`dot-3413` đang chạy và worktree chính `V2.2`. Gỡ bằng `git worktree remove` (không `--force`), xóa branch bằng `git branch -d` (không `-D`), unlink symlink `node_modules` trước khi gỡ.
2. **Review (senior tự duyệt)**: Tiêu chí trên được duyệt vì không thể mất commit (đã nằm trong `V2.2`, `branch -d` tự kiểm chứng lần nữa) và không thể mất file chưa commit (status phải rỗng ngay trước khi gỡ). Trường hợp duy nhất được coi là sạch sau unlink: worktree mà phần bẩn duy nhất là symlink `node_modules` trỏ về cây chính — unlink chỉ gỡ liên kết, không chạm đích.
3. **Development**: Kiểm kê toàn bộ, lập danh sách ứng viên, kiểm lại từng worktree ngay trước khi gỡ (branch đúng tên, HEAD là tổ tiên của `V2.2`, status rỗng sau unlink), rồi gỡ tuần tự.
4. **Testing**: Sau khi gỡ, kiểm chứng lại: danh sách worktree còn lại, branch đã gỡ không còn tồn tại, thư mục đã gỡ không còn, `V2.2` vẫn tại `2f127f4a2`, các slice vòng 11 còn nguyên, thư mục HO71 còn nguyên, dung lượng đĩa trước/sau.
5. **Review**: Đối chiếu số lượng: trước gỡ − đã gỡ = còn lại; mọi worktree còn lại đều có lý do giữ ghi rõ dưới đây; không còn ứng viên merged+sạch nào ngoài cây chính và các slice đang chạy.
6. **Publishing**: Commit tài liệu này trên branch `dot-3414-baseweb-worktree-cleanup`; không merge, không push — parent verify/merge/push.

## Số lượng trước/sau

| Mốc | Số worktree |
|---|---|
| Lúc giao việc | 37 (gồm cây chính `V2.2`) |
| Sau kiểm kê, trước gỡ | 43 (37 + 5 slice vòng 11 `dot-3409`–`dot-3413` mới tạo trong lúc kiểm kê + 1 worktree của chính slice này `dot-3414`) |
| Đã gỡ | 15 |
| Còn lại sau gỡ | 28 |

## Đã gỡ (15) — đã merge vào V2.2 và sạch

| Branch | HEAD trước khi gỡ | Ghi chú |
|---|---|---|
| `dot-3394-baseweb-identitysig-live-ready` | `744abc071` | Phần bẩn duy nhất là 2 symlink `node_modules` (`nextjs/node_modules`, `nextjs/apps/web-base-web/node_modules`) trỏ về cây chính; đã unlink, status rỗng rồi mới gỡ |
| `dot-3395-baseweb-l1-session-guard` | `bce1bf21f` | Sạch |
| `dot-3396-baseweb-ocean-shell-home2` | `6497a9ae8` | Sạch |
| `dot-3397-baseweb-ocean-crud2` | `82ed13367` | Sạch |
| `dot-3398-baseweb-viet-dau-a11y` | `ba7b6df4d` | Sạch |
| `dot-3399-baseweb-matrix-round9` | `d9863c7e8` | Sạch |
| `dot-3400-baseweb-bff-login-live` | `961bc7406` | Sạch |
| `dot-3401-baseweb-metadatabase` | `d8f5f4257` | Sạch |
| `dot-3402-baseweb-display-name-dau` | `4370dbd90` | Sạch |
| `dot-3403-baseweb-ocean-f3` | `42ac9a571` | Sạch |
| `dot-3404-baseweb-round10-matrix` | `ab36726ac` | Sạch |
| `dot-3405-baseweb-safe-next-restore` | `6966b0f39` | Sạch |
| `dot-3406-baseweb-ocean-crud-restore` | `6596f506d` | Sạch |
| `dot-3407-baseweb-ocean-crud-restore2` | `915b6f600` | Sạch theo git (có thư mục `node_modules` thật nhưng bị ignore, gỡ cùng worktree) |
| `dot-3408-baseweb-css-comment-fix` | `7a6d6a6f0` | Sạch |

Cả 15 đều gỡ thành công bằng `git worktree remove` không `--force` và xóa branch bằng `git branch -d` không `-D` (rc=0 từng cái).

## Còn lại (28) và lý do giữ

### Cây chính và vòng 11 đang chạy (7)

- `lmsoft_openhis` — `V2.2` tại `2f127f4a2`: cây chính, không bao giờ gỡ.
- `dot-3409-baseweb-red-tests`, `dot-3410-baseweb-ocean-css`, `dot-3411-baseweb-viet-dau-pages`, `dot-3412-baseweb-ocean-components`, `dot-3413-baseweb-round11-matrix`: slice vòng 11 đang chạy (kể cả khi HEAD còn trùng base nên trông như đã merge). Lúc kiểm kê, `dot-3411` và `dot-3413` còn ở trạng thái khóa `initializing`.
- `dot-3414-baseweb-worktree-cleanup`: worktree của chính slice này, chứa tài liệu đang đọc.

### Chưa merge, sạch (7) — giữ vì còn commit chưa vào V2.2

- `dot-3015-basehosp-x34-api-proof` (`8e2e24102`)
- `dot-3016-basehosp-x34-freeze` (`9990a1fd4`)
- `dot-3017-basehosp-x34-evaluator` (`7e04a05e7`)
- `dot-3018-basehosp-x34-repoint` (`78f8ae8bb`)
- `dot-3019-basehosp-x34-matrix461` (`52db5e671`)
- `dot-3081-pilot-ledger-5175` (`bd0ac94a0`)
- `dot-3288-zzfake-verify` (`6f08aa51b`)

### Chưa merge và bẩn (3)

- `dot-3333-premium-integration2-check` (`1ec9927c9`): chưa merge, 8 mục bẩn (gồm `node_modules` chưa track).
- `dot-2999-basehosp-review172-integration` (`efb4551ba`): chưa merge, 2 mục bẩn (`node_modules` chưa track).
- `dot-3006-basehosp-review173-integration` (`9d3e06166`): chưa merge, 1 mục bẩn (`node_modules` chưa track).

### Đã merge nhưng bẩn (11) — giữ vì còn thay đổi chưa commit

- `dot-1968-herp-residual` (`8e71c2b03`): 5 file sửa chưa commit.
- `dot-1970-cis-residual` (`fb6acbc4b`): 2 file sửa chưa commit.
- `dot-1973-sett-residual` (`f53f6260c`): 3 file sửa chưa commit.
- `wt-2942` detached (`4144ac0a8`): 14 mục bẩn (file đã stage/sửa).
- `wt-2952` detached (`cb6fb5c79`): 18 mục bẩn (file đã stage/sửa).
- `dot-3026-basehosp-x34post-refs` (`3345d69db`): 14.741 mục bẩn (xóa hàng loạt trong index).
- `dot-3058-demo-script-6chang` (`7e9dc3e6d`): 3 file chưa track.
- `dot-3072-demo-script` (`c9fbb3b0c`): 2 file chưa track.
- `dot-3168-zzfake-verify` (`73ccf4323`): 1 file sửa + 1 file chưa track.
- `dot-3250-demo-gonogo` (`35175add7`): 15.053 mục bẩn (xóa hàng loạt trong index).
- `dot-3356-baseweb-matrix-r2` (`9388b1d5c`): 186 mục bẩn (xóa file).

### HO71

HO71 không nằm trong `git worktree list` của repo này; hai thư mục `~/workspace/d-sweep-thatbai-ho71-wt` và `~/workspace/d-sweep-thatbai-ho71-evidence` được kiểm chứng còn nguyên và tuyệt đối không bị đụng tới.

## Dung lượng đĩa

- Trước khi gỡ: 99G đã dùng / 50G trống (67%) trên phân vùng 150G.
- Sau khi gỡ: 95G đã dùng / 54G trống (64%) — giải phóng khoảng 4G (số đo tại thời điểm gỡ; các slice song song vẫn đang ghi đĩa nên là số gần đúng).
- Mỗi worktree đã gỡ có dung lượng danh nghĩa khoảng 469M (`du -sh`); tổng danh nghĩa khoảng 7G nhưng một phần là hardlink dùng chung nên dung lượng thực giải phóng nhỏ hơn.
- Thư mục `.git`: 757M lúc kiểm kê, 738M sau khi gỡ.

# X-34 API proof hậu-xóa — baseline dot-3015 (slice2)

> Chuẩn bị xóa Web MVC `Newtouch.HIS.Base.HOSP.Web` (X-34,
> ma trận 460/461 mục, chỉ X-34 PARTIAL): chứng minh HOSP.API
> build + chạy độc lập khỏi cây Web, chốt baseline để parent
> lặp nguyên lệnh hậu-xóa so từng dòng.
> Slice này không xóa MVC, không merge/push; xóa thật chỉ
> parent khi gate đủ.
> Base `2cd7ce9de` (V2.2), branch
> `dot-3015-basehosp-x34-api-proof`, worktree sparse
> `~/workspace/lmsoft_openhis-wt-3015` (full worktree lỗi
> `Disk quota exceeded` ở shots web-sett; sparse cone
> `Newtouch.HIS.Base` + `his-dll-common` +
> `nextjs/apps/web-base-hosp`, 57M).

## Quy trình 6 bước (senior tự approve)

1. **Planning** — API proof theo Pha 2
   `docs/x34-parent-verify-pack.md`: build csproj API (không
   build toàn sln, mismatch TFM Base.Web net6.0 →
   Infrastructure net8.0 có từ trước xóa), `sln list`, probe
   4 mã, launcher net8 check. Allowed path slice: chỉ
   `docs/x34-api-proof.md` + `tests/unit/dot3015*`.
2. **Review** — closure API = 2 project (API →
   Infrastructure), 0 ProjectReference tới cây Web; launcher
   là điểm S7 còn hở (mục dưới), không tự sửa ngoài allowed
   path, ghi blocker cho parent.
3. **Development** — doc này + test khóa
   `tests/unit/dot3015-basehosp-x34-api-proof.test.ts`.
4. **Testing** — build thật dưới flock heavy-gate (kết quả
   dưới), probe baseline sống 5333, targeted vitest dot3015.
5. **Review** — baseline 0 error nhưng launcher host còn sai
   runtime → G2/S7 CHƯA đóng trọn; không PASS giả, X-34 giữ
   PARTIAL 460/461.
6. **Publishing** — commit local branch slice chờ parent;
   không merge/push/deploy, không xóa MVC, HO71 không đụng.

## Build baseline (trước xóa, đo thật dot-3015)

```bash
# RAM available 1782MB >= gate 1400MB (S10) trước build.
flock -w 600 ~/workspace/heavy-gate.lock timeout 900 \
  ~/workspace/dotnet8/dotnet build \
  Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Newtouch.HIS.Base.HOSP.API.csproj \
  -c Release --nologo -m:1
# exit=0, 0 Error(s), 36 Warning(s), 39.41s
# SDK 8.0.428 (~/workspace/dotnet8); ~/.dotnet SDK 6.0.428
# build net8.0 đỏ NETSDK1045 (đo r167) — cấm dùng.
```

- 36 warning đều họ MSB3277 xung đột phiên bản Lib.Base
  truyền dẫn qua his-dll-common/Net6 — có từ trước, không
  phải lỗi xóa; hậu-xóa warning tăng/loại mới = FAIL điều tra.
- Closure: API `net8.0`, 1 ProjectReference duy nhất →
  `Newtouch.HIS.Base.Infrastructure` (`net8.0`), 18
  PackageReference, 11 HintPath API + 5 HintPath
  Infrastructure, tất cả dưới `his-dll-common/Net6`;
  csproj API + Infrastructure chạm cây Web 0 ref.
- `dotnet sln Newtouch.HIS.Base/Newtouch.HIS.Base.sln list`
  tại base = 4 project (HOSP.API, HOSP.Web, Infrastructure,
  Base.Web); hậu-xóa phải đúng 3 project (mất HOSP.Web).
- `Newtouch.HIS.Base.HOSP.API.runtimeconfig.json` sau build:
  `tfm net8.0`, frameworks Microsoft.NETCore.App 8.0.0 +
  Microsoft.AspNetCore.App 8.0.0.

## Launcher net8 check — BLOCKER S7 còn hở (host runtime)

`run-base-api.sh:14` tại base:

```bash
~/.dotnet/dotnet bin/Release/net8.0/Newtouch.HIS.Base.HOSP.API.dll
```

- DLL đã đúng `net8.0` (dot-3003 sửa từ net6.0 stale), cổng
  5333 + cd HOSP.API + env proxy-unset giữ nguyên.
- NHƯNG host `~/.dotnet/dotnet` chỉ có runtime 6.0.36
  (`--list-runtimes`: NETCore.App 6.0.36 + AspNetCore.App
  6.0.36), trong khi runtimeconfig đòi 8.0.0 → launcher chạy
  nguyên trạng sẽ fail framework-not-found. Tiến trình API
  sống 5333 hiện chạy bằng `~/workspace/dotnet8/dotnet`
  (runtime 8.0.34), không qua launcher này.
- Việc parent phải làm trước/hậu-xóa (ngoài allowed path
  slice2, không tự sửa): đổi host launcher sang
  `~/workspace/dotnet8/dotnet` (hoặc cài runtime 8 vào
  `~/.dotnet`), rồi restart API bằng chính launcher + probe
  lại 4 mã dưới. Chưa xong → S7/G2-api-baseline chưa đóng,
  DỪNG xóa theo Pha 0.
- Launcher Web `run-base-hosp.sh`/`run-hosp-stg.sh` vẫn
  net6.0 HOSP.Web.dll — thuộc DELETE 8 của pack, không sửa.

## Probe baseline (sống 5333, đo thật dot-3015, 0 login/ghi)

| Probe | Baseline |
|---|---|
| `GET http://127.0.0.1:5333/` | 404 |
| `GET http://127.0.0.1:5333/signalr` | 400 |
| `POST http://127.0.0.1:5333/signalr/negotiate?negotiateVersion=1` (không auth) | 401 |
| `GET http://127.0.0.1:5333/api/Auth/GetToken` | 405 |

Khớp hiệu chuẩn r167 trong pack Pha 2. Refused/500 = FAIL.

## Probe plan hậu-xóa (parent lặp nguyên lệnh, so baseline)

```bash
# 1) Build lại nguyên lệnh flock heavy-gate ở trên:
#    exit=0, 0 Error(s), warning không tăng loại mới.
# 2) sln list đúng 3 project.
~/workspace/dotnet8/dotnet sln Newtouch.HIS.Base/Newtouch.HIS.Base.sln list
# 3) Chạy API cổng tạm 15333 (không tranh 5333), env DB/Redis/
#    secret parent cấp như launcher, proxy env unset,
#    host BẮT BUỘC ~/workspace/dotnet8/dotnet:
ASPNETCORE_URLS=http://127.0.0.1:15333 ~/workspace/dotnet8/dotnet \
  Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/bin/Release/net8.0/Newtouch.HIS.Base.HOSP.API.dll &
# 4) Probe 4 mã phải khớp nguyên baseline 404/400/401/405:
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:15333/
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:15333/signalr
curl -s -o /dev/null -w '%{http_code}\n' -X POST 'http://127.0.0.1:15333/signalr/negotiate?negotiateVersion=1'
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:15333/api/Auth/GetToken
# 5) Dừng probe bằng đúng PID đã verify /proc/PID/cmdline.
# 6) Restart API 5333 bằng launcher đã sửa host net8, probe
#    lại 4 mã trên 5333 + health Next 3533 /api/health 200.
# 7) Live-check desktop+mobile sau login (menu dynamic,
#    notice, session idle, 0 POST ghi ngoài ZZFAKE đảo ngược)
#    qua web-checker; lệch baseline bất kỳ → rollback Pha 5.
```

Chỉ khi build 0 error + sln 3 + probe khớp + launcher net8
chạy thật + live-check PASS mới chốt X-34 → 461/461 mục.
Slice2 kết luận: **build/probe baseline PASS, launcher host
runtime là blocker S7 duy nhất phía API**; X-34 giữ PARTIAL.

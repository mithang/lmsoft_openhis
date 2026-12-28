# X-34 API proof hậu-xóa (dot-3022 slice2)

> Verify hậu-xóa Web MVC tại V2.2 `3345d69db` (parent đã merge
> xóa + launcher dotnet8). Branch
> `dot-3022-basehosp-x34post-api-build`, worktree sparse riêng
> (full worktree lỗi Disk quota exceeded như dot-3015; sparse
> cone `Newtouch.HIS.Base` + `his-dll-common` +
> `nextjs/apps/web-base-hosp`, 57M). KHÔNG merge/push/deploy/
> restart API, HO71 không đụng. Baseline tiền-xóa:
> `docs/x34-api-proof.md` (dot-3015, base `2cd7ce9de`).

Quy trình 6 bước senior tự approve: Planning (verify build/
graph/launcher hậu-xóa, allowed doc + test lock này) ->
Review (closure API không chạm cây Web đã xóa; launcher host
đã dotnet8 ở `3345d69db`, blocker S7 của dot-3015 đã gỡ ở
mức source) -> Development (doc + test dot3022) -> Testing
(build flock heavy-gate + RAM gate + targeted vitest) ->
Review (kết quả thật bên dưới, không PASS giả; comment cũ
còn nhắc cổng/cây Web là residual ghi rõ) -> Publishing
(commit local cho parent; parent tự quyết merge).

## Build Release hậu-xóa (đo thật)

```bash
flock -w 900 ~/workspace/heavy-gate.lock \
  ~/workspace/dotnet8/dotnet build \
  Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Newtouch.HIS.Base.HOSP.API.csproj \
  -c Release --nologo -m:1
# RAM available 2218MB >= gate 1400MB (kiểm trong flock)
# exit=0, 0 Error(s), 36 Warning(s), Time Elapsed 43.08s
# SDK 8.0.428, runtime 8.0.34 (~/workspace/dotnet8/dotnet)
```

- 36 Warning khớp baseline tiền-xóa dot-3015 (36): MSB3277
  truyền dẫn + NU1902 log4net + CS0108/CS0168/CS8981 có sẵn;
  xóa Web MVC không thêm warning/error mới.
- Output `bin/Release/net8.0/Newtouch.HIS.Base.HOSP.API.dll`
  (256000 bytes); runtimeconfig tfm net8.0, frameworks
  Microsoft.NETCore.App 8.0.0 + Microsoft.AspNetCore.App
  8.0.0 — host dotnet8 chạy được, host runtime 6 thì không
  (đúng blocker S7 cũ).

## Graph không ref cây Web đã xóa

- `Newtouch.HIS.Base.sln` đúng 3 project hậu-xóa:
  Infrastructure, Base.Web (portal khác, còn sống), HOSP.API.
  Project Web HOSP đã bị gỡ khỏi sln.
- Closure 2 project: HOSP.API net8.0 -> 1 ProjectReference
  duy nhất tới Infrastructure net8.0 (0 ProjectReference).
  API 18 PackageReference + 11 HintPath his-dll-common/Net6;
  Infrastructure 4 PackageReference + 4 HintPath
  his-dll-common/Net6 (đếm phần tử thật; doc dot-3015 ghi
  5 do grep đếm cả dòng comment chứa chữ HintPath).
- Tracked file mang tên cây Web đã xóa còn đúng 1: fixture
  snapshot csproj trong `fixtures/x34-web-snapshot/` (bằng
  chứng đóng băng, không build). Launcher Web cũ đã xóa
  khỏi repo (0 file tracked).
- Grep source API + Infrastructure (cs/csproj/json, trừ
  bin/obj): 0 ref build tới cây Web; còn 3 dòng comment lịch
  sử (NoticeHub nhắc cổng Web cũ, Infrastructure csproj
  nhắc tên cây Web trong ghi chú NX3/NX4) — comment, không
  phải reference; residual dọn comment để đợt riêng, không
  sửa source API trong slice verify này.
- DLL vendor `NewtouchHIS.Framework.Web.dll` trong
  his-dll-common là thư viện nền dùng chung, không phải cây
  Web MVC đã xóa.

## Launcher dotnet8

- `run-base-api.sh:14`:
  `~/workspace/dotnet8/dotnet bin/Release/net8.0/Newtouch.HIS.Base.HOSP.API.dll`,
  cổng API 5333 giữ nguyên; 0 net6.0, 0 host `~/.dotnet`,
  0 cổng Web cũ, 0 tên cây Web trong launcher.
- Blocker S7/G2 của dot-3015 (host runtime 6 + DLL net8.0)
  đã gỡ ở mức source tại `3345d69db`. Slice này KHÔNG
  restart API nên chưa chứng minh launcher chạy sống; đó
  là việc parent/live-checker, không tự nhận PASS sống.

## Kết luận slice2

Build/graph/launcher-source hậu-xóa PASS tại `3345d69db`.
Không merge/push/deploy/restart, HO71 không đụng.

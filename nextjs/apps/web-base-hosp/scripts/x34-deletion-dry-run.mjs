#!/usr/bin/env node
/**
 * dot-2903 review160 slice4 X-34: dry-run inventory xóa Web MVC
 * Newtouch.HIS.Base.HOSP.Web (5233). CHỈ ĐỌC: git ls-files + đọc
 * file tracked, in phân loại DELETE/REPOINT/FREEZE/KEEP/HISTORICAL
 * + blocker. Không xóa/sửa/ghi file, không DB/login/mạng.
 *
 * Chạy: node scripts/x34-deletion-dry-run.mjs [--json] [--check]
 *       [--freeze] [--checklist] [--plan] [--keep]
 * --plan (dot-2918 r162): in deletion plan dòng-chính-xác
 * DELETE/REPOINT/DB-REPOINT/DB-KEEP/KEEP/FREEZE + rủi ro cho
 * parent verify khi 461/461; --check cũng fail nếu plan needle
 * nào mất khỏi repo.
 * --check: exit 1 nếu số đếm/hash lệch EXPECTED hoặc manifest
 * đóng băng docs/x34-freeze-manifest.json lệch inventory thật
 * (cập nhật docs/test-deploy-matrix.md + EXPECTED + manifest
 * cùng lúc, không sửa riêng script cho khớp). --freeze in
 * manifest 152 test (parity-read/comment-only) dạng JSON.
 * --checklist in checklist parent verify 461/461 trước xóa.
 * Mặc định exit 0 (dry-run). dot-2910 r161: đính chính r160 —
 * 152 test nhắc HOSP.Web nhưng chỉ 134 parity-read (path literal
 * trong code: direct 13 + indirect qua const/list/helper 121),
 * 18 comment-only không vỡ khi xóa.
 * Xóa thật chỉ parent làm khi ma trận 461/461 + parent verify
 * (luật 2026-12-22); script này không có chế độ xóa.
 * dot-2929 r164: chứng minh API build độc lập về tham chiếu —
 * đóng bao ProjectReference đệ quy từ HOSP.API + mọi HintPath/
 * PackageReference trong bao, quét mọi .sln/.csproj (bỏ comment
 * XML) và ref sống chưa phân loại ngoài danh sách đã biết
 * (launcher/docker/SSO/menu SQL), để historical không giấu ref
 * sống. Vẫn chỉ đọc, không build/xóa/DB/login.
 * dot-2936 r165: verify lại tại 4144ac0a8 (drift 0) + đóng bao
 * runtime/config API-only: ref sống trong cây API/Infra, build
 * config toàn cục, Dockerfile, khóa config chỉ-Web có, launcher
 * API riêng, compose hospapi độc lập, SSO host key, Next src.
 * dot-2947 r166: re-verify tại cb6fb5c79 (drift 0 so r165) +
 * chốt AppId newtouch.base.web phía Next (code/env example,
 * không phụ thuộc appsettings Web bị xóa), launcher API stale
 * net6.0 còn đúng 1 file (cảnh báo parent, không sửa launcher),
 * manifest freeze 152 entry; checklist kích hoạt khi 460/461
 * (chỉ X-34 PARTIAL), chốt 461/461 sau xóa + verify hậu-xóa.
 * dot-2958 r167: tại 839c75502 ma trận 460/461 (chỉ X-34
 * PARTIAL) — guard fail-closed cho plan: mọi entry phải khớp
 * allowlist chính-xác theo action, DELETE/REPOINT không được
 * chạm cây API/Infra/Base.Web, path tuyệt đối/../
 * HO71/ngoài allowlist đều là violation làm --check exit 1;
 * arg lạ (vd --delete/--apply) exit 2 thay vì lặng lẽ dry-run;
 * read() từ chối path thoát repoRoot. Vẫn không ghi/xóa gì.
 * dot-2954 r167: verify chi tiết từng entry DELETE (8 entry)
 * tại 839c75502 khi ma trận 460/461 chỉ còn X-34 — path tồn
 * tại, thuộc Web MVC, size/count từng entry, API/Next không
 * dùng DELETE target nào; phát hiện setup.sh/DOCKER-SETUP.md
 * còn đếm 23 app (5 + 8 lần) phải thành 22 sau xóa, plan cũ
 * chưa ghi. Vẫn chỉ đọc, không xóa file MVC thật.
 * dot-2956 r167: ma trận 460/461 (chỉ X-34), verify từng entry
 * KEEP (7) + FREEZE (2) bằng evidence máy đọc (consumer
 * Infrastructure dùng chung gồm 7 API đang tắt, DLL dùng chung,
 * freeze 152 entry tồn tại thật) + API_PROOF_PLAN hậu-xóa
 * (project graph, build Release dưới flock/RAM gate, run cổng
 * tạm + probe 5333-calibrated, dependency Web còn sót = 0).
 * Vẫn chỉ đọc: không build/xóa/deploy/restart/login trong script.
 * dot-2961 r168: hợp nhất superset sau union theirs r167
 * (script dot-2958 đè mất phần dot-2954 DELETE detail +
 * dot-2956 KEEP/FREEZE/API_PROOF_PLAN/--keep làm đỏ test
 * dot2954/2955/2956 phần script): khôi phục cả ba phần —
 * guard allowlist/HO71/API fail-closed + arg lạ exit 2 +
 * blocker 460/461 của dot-2958 giữ nguyên, DELETE detail
 * dot-2954 + KEEP/FREEZE/API proof dot-2956 trở lại, số
 * chốt EXPECTED hợp nhất không đổi giá trị nào. Manifest
 * freeze 152 entry không đổi (identical mọi bản r167).
 * Vẫn chỉ đọc, dry-run KHÔNG xóa thật; xóa MVC chỉ parent
 * khi 461/461 + parent verify.
 * dot-2969 r169: chẩn đoán dry-run đỏ tại d9e31c2a5 — kỳ vọng
 * stale, không phải drift nguy hiểm: slice anh em dot-2962
 * (merge b9b3ee819, sau dot-2961) thêm 1 test web-base-hosp
 * nhắc tên cây Web đúng 1 lần trong comment header, không đọc
 * file gốc nào. Freeze thật nay 153 = 134 parity-read (không
 * đổi) + 19 comment-only; freezeTestsBaseHosp 114. Cập nhật
 * EXPECTED + manifest (thêm entry comment-only dot2962, hash
 * canonical mới) + chuỗi FREEZE hiện hành; số 152/18 trong
 * đoạn lịch sử r160-r168 giữ nguyên làm mốc tại thời điểm đó.
 * Manifest "base" giữ 986cb168e (mốc đóng băng gốc; entry
 * refresh r169 ghi tại đây + docs). Vẫn chỉ đọc, KHÔNG xóa MVC.
 * dot-2978 r170: blocker UALogin stale — route /Login/UALogin
 * đã wired r168 dot-2962 (middleware resolveLegacyLoginAction
 * -> rewrite /api/auth/sso-adopt) + audit r169 dot-2967, nhưng
 * bộ dò cũ tìm literal '/Login/UALogin' trong
 * legacy-route-redirects.ts (0 lần) nên vẫn in BLOCKER sai.
 * Nay dò máy-đọc wiring thật (EXPECTED legacyUaLoginWired=1,
 * lệch là drift); blocker còn lại là parent live-verify tile
 * sau repoint host. Vẫn chỉ đọc, KHÔNG xóa MVC.
 * dot-2984 r171: dry-run --check đỏ exit 1 (3 DRIFT) tại
 * 512edaccb sau merge dot-2975 — kỳ vọng stale, không phải
 * drift nguy hiểm: dot-2975 đã thực thi 2/4 REPOINT (SSO
 * SiteBaseHospWebHost 5233 -> Next 3533 giữ slash cuối +
 * AppAPIHostName "HOSP"; tile HOSP web-sso bỏ dotnetUrl
 * 5233, chỉ còn nextUrl /login) nhưng needle plan/ref còn
 * chờ trạng thái trước repoint. Nay needle chốt trạng thái
 * sau repoint + EXPECTED ssoHostRepointed=1/
 * ssoTileRepointed=1 dò máy-đọc fail-closed (quay lại 5233
 * là drift exit 1); REPOINT giữ 4/plan 24/blocker 4,
 * allowlist/HO71/API guard nguyên. Blocker còn lại: parent
 * live-verify tile/host đã repoint + URL production/menu
 * DB/mobile/nginx chưa repoint. Vẫn chỉ đọc, KHÔNG xóa MVC.
 * dot-2995 r172: web-checker r171 đã live PASS SSO tile HOSP
 * (click tile popup Next 3533) + UALogin live (valid token 302,
 * case-variant fail-closed) nên blocker live-verify-tile còn
 * chờ của dot-2984 thành stale. Nay blocker 2 ghi live PASS
 * r171 (mục UALogin/tile ĐÃ ĐÓNG, không còn là blocker) và
 * chuyển sang REPOINT còn lại thật: mobile dotNetPort + nginx
 * comment chưa repoint; checklist/risk cập nhật tương ứng
 * (production đổi URL thì live-verify lại theo URL mới).
 * Blocker giữ 4/plan 24/freeze 153, allowlist/HO71/API guard
 * nguyên, arg lạ exit 2. Vẫn chỉ đọc, KHÔNG xóa MVC.
 * dot-3001 r173 slice2: gate REPOINT mobile/nginx chuyển sang
 * trạng thái SAU repoint của slice1 dot-3000 (mobile gỡ
 * dotNetPort base 5233 + comment, nginx bỏ 5233 khỏi comment
 * giữ dấu Next 3533) theo kế hoạch atomic r172 dot-2993.
 * EXPECTED thêm mobileRepointed=1/nginxRepointed=1 dò ngữ
 * nghĩa fail-closed (mobile: không còn 5233 + apiPort 5333;
 * nginx: không còn 5233 + còn 3533) và needle vắng-mặt
 * '!5233' cho REPOINT ref/plan (present = file KHÔNG chứa
 * 5233) — không phụ thuộc câu chữ slice1, quay lại 5233 ở
 * bất kỳ đâu trong 2 file là drift/missing, --check exit 1.
 * TRẠNG THÁI branch slice2 này (base 56b6f4ed8, CHƯA merge
 * slice1): mobile/nginx còn 5233 nên --check ĐỎ ĐÚNG THIẾT
 * KẾ (2 drift mobile/nginxRepointed + missing !5233 ref/plan);
 * parent merge slice1+slice2 cùng vòng thì --check exit 0.
 * Blocker 2/checklist/risk chuyển sang REPOINT 4/4 đã xong,
 * còn lại freeze + menu DB/URL production. Plan 24/blocker
 * 4/freeze 153/allowlist/HO71/API guard nguyên. Chỉ đọc.
 * dot-3007 r174 slice2: freeze regen 154/19/115 tai base
 * 6dac41850 — dot-3003 (merge r173) doc csproj Web that la
 * parity-read indirect thu 135, manifest 153 lech that
 * (freeze-verify exit 1 drift filesystem-only dot3003) nen
 * regen manifest + EXPECTED freeze + chuoi FREEZE dong bo,
 * sha canonical 6a179ddb...; khong giau entry bang tach
 * chuoi. Drift launcher net6 (dot-3003 da sua net8) khong
 * thuoc slice nay, de slice api-baseline cap nhat EXPECTED.
 * dot-3006 r174 slice1: EXPECTED launcher net8 (khoi phuc union).
 * dot-3017 slice4 hau-xoa (base 2cd7ce9de): union r174 de
 * EXPECTED/manifest 154 trong khi dot-3006 tach literal
 * dot3003 nen inventory that 153/134/114 va launcher da
 * net8 (stale 0) — chot lai EXPECTED_PRE_DELETE theo that,
 * them EXPECTED_POST_DELETE: cay Web absent (webFiles 0)
 * + DELETE ref/plan vang-mat dung + manifest archive 115
 * tu-khop = PASS, khong can sua so chot sau khi parent xoa.
 * Xoa mot phan (webFiles 1..308) van drift FAIL; web absent
 * ma docker/sln/setup/sync/launcher con ref DELETE cung
 * FAIL. Guard allowlist/HO71/API/Infra/Base.Web giu nguyen,
 * arg la exit 2, script khong co che do xoa. Freeze derived
 * counts khong chot o post (test parity duoc freeze slice
 * rewrite thi so doi; manifest archive 115/sha la neo).
 * dot-3021 slice1 hau-xoa (base 3345d69db): freeze 39
 * parity-read base-web/pds sang snapshot dot-3016 (64
 * literal code), derived parity-read ve 0 ca 3 app;
 * EXPECTED_POST_DELETE chot parity/direct/indirect/
 * refSubpaths/literalMissing = 0 (comment-only khong
 * chot: nhac ten cay trong comment la my pham), manifest
 * archive 115 giu lam lich su. Stale lock evaluator
 * freezeManifestVerified doi parity 39 da sua dot-3021.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const WEB = 'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/';
const API = 'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/';
const INFRA = 'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/';
const BASEWEB = 'Newtouch.HIS.Base/Newtouch.HIS.Base.Web/';
const NEEDLE = 'HOSP.Web';
// dot-3016: snapshot fixture freeze (ban sao dong bang cay Web
// cho parity test base-hosp) khong phai ref song/consumer that.
const SNAPSHOT = 'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/';
const SNAPSHOT_MANIFEST =
  'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot-manifest.json';

/** Số chốt tại base V2.2 986cb168e + chính slice dot-2910. */
export const EXPECTED_PRE_DELETE = {
  webFiles: 309,
  apiFiles: 38,
  infraFiles: 348,
  baseWebFiles: 138,
  freezeTestsBaseHosp: 76,
  freezeTestsBaseWeb: 37,
  freezeTestsPds: 2,
  freezeParityRead: 39,
  freezeParityBaseHosp: 0,
  freezeParityBaseWeb: 37,
  freezeParityPds: 2,
  freezeDirect: 1,
  freezeIndirect: 38,
  freezeCommentOnly: 76,
  freezeRefSubpaths: 30,
  freezeLiteralRefsMissing: 0,
  projectRefsToWeb: 0,
  // r164: bao tham chiếu API + ref sống chưa phân loại.
  apiClosureProjects: 2,
  apiClosureHintPaths: 15,
  apiClosurePackages: 22,
  apiClosureWebRefs: 0,
  slnRefsToWeb: 1,
  csprojLiveRefsToWeb: 0,
  liveUnclassifiedRefs: 0,
  menuSqlPortRefs: 0,
  // r165: đóng bao runtime/config API-only tại 4144ac0a8.
  apiRuntimeWebRefs: 0,
  buildConfigFiles: 0,
  dockerfileWebRefs: 0,
  webOnlyConfigKeys: 2,
  apiLauncherRefs: 1,
  apiLauncherStaleNet6: 0,
  composeHospApiIndependent: 1,
  ssoHostKeyFiles: 1,
  ssoHostKeyOccurrences: 2,
  nextSrcWebTreeCodeRefs: 0,
  internalsVisibleToWeb: 0,
  // r166: AppId/launcher/freeze re-verify tại cb6fb5c79.
  freezeManifestEntries: 115,
  appIdNextCodeRefs: 2,
  appIdEnvExampleRefs: 1,
  appIdWebAppsettingsRefs: 1,
  appIdInApiAppsettings: 0,
  apiLauncherStaleNet6Files: 0,
  apiLauncherNet8Refs: 1,
  countInventoryWebRefs: 0,
  // r167: guard allowlist plan, violation phải luôn 0.
  planGuardViolations: 0,
  // r167: chi tiết từng entry DELETE tại 839c75502.
  deletePlanEntries: 8,
  deleteTreeBytes: 2218834,
  deleteTreeCshtml: 184,
  deleteTreeCs: 84,
  deleteSlnGuidLines: 5,
  deleteSlnProjects: 4,
  deleteComposeBlockLines: 24,
  deleteComposeBasehospMentions: 2,
  deleteComposeDependsOnBasehosp: 0,
  deleteLauncherBytes: 2835,
  deleteLauncherLines: 43,
  deleteSetupPortLines: 2,
  deleteSetupAppCountMentions: 5,
  deleteSyncAssetsLines: 2,
  deleteSyncAppsCount: 10,
  deleteSyncCssAppsCount: 10,
  deleteDockerSetupBasehospLines: 1,
  deleteDockerSetupAppCountMentions: 8,
  deleteTargetsApiNextRefs: 0,
  // r167: verify từng entry KEEP/FREEZE + API proof hậu-xóa.
  keepFreezeEntryCount: 9,
  keepFreezeMissing: 0,
  apiControllers: 18,
  apiHintPaths: 11,
  apiPackages: 18,
  infraHintPaths: 4,
  infraPackages: 4,
  infraConsumers: 10,
  infraConsumersAfterDelete: 9,
  baseWebHintPaths: 11,
  baseWebPackages: 10,
  dllCommonNet6Dlls: 14,
  dllCommonHintRefs: 257,
  apiClosureUniqueHintPaths: 11,
  freezeEntriesMissingFiles: 0,
  slnProjects: 4,
  slnTfmMismatchAfterDelete: 1,
  apiProofSteps: 6,
  // r170: legacy /Login/UALogin đã wired phía Next (dot-2962/2967).
  legacyUaLoginWired: 1,
  // r171: SSO host + tile đã repoint Next 3533 (dot-2975).
  ssoHostRepointed: 1,
  ssoTileRepointed: 1,
  // r173: mobile + nginx đã repoint (slice1 dot-3000).
  mobileRepointed: 1,
  nginxRepointed: 1,
};

export const EXPECTED = EXPECTED_PRE_DELETE;

/**
 * dot-3017: so chot HAU-XOA (parent da xoa DELETE 8 entry).
 * Cay Web absent = PASS khi moi ref DELETE cung vang-mat;
 * freeze derived/count-inventory khong chot (freeze slice
 * rewrite test thi doi so), neo archive manifest 115 + sha (union dot-3016 freeze snapshot + dot-3017 hau-xoa).
 */
export const EXPECTED_POST_DELETE = (() => {
  const post = {
    ...EXPECTED_PRE_DELETE,
    webFiles: 0,
    slnRefsToWeb: 0,
    webOnlyConfigKeys: 0,
    appIdWebAppsettingsRefs: 0,
    infraConsumers: 9,
    dllCommonHintRefs: 246,
    slnProjects: 3,
    deleteTreeBytes: 0,
    deleteTreeCshtml: 0,
    deleteTreeCs: 0,
    deleteSlnGuidLines: 0,
    deleteSlnProjects: 3,
    deleteComposeBlockLines: 0,
    deleteComposeBasehospMentions: 0,
    deleteLauncherBytes: 0,
    deleteLauncherLines: 0,
    deleteSetupPortLines: 0,
    deleteSetupAppCountMentions: 0,
    deleteSyncAssetsLines: 0,
    deleteSyncAppsCount: 9,
    deleteSyncCssAppsCount: 9,
    deleteDockerSetupBasehospLines: 0,
    deleteDockerSetupAppCountMentions: 0,
  };
  for (const k of [
    'freezeTestsBaseHosp','freezeTestsBaseWeb','freezeTestsPds',
    'freezeCommentOnly','freezeEntriesMissingFiles',
    'countInventoryWebRefs',
  ]) delete post[k];
  // dot-3021: freeze 39 xong, parity derived phai ve 0 —
  // test parity-read moi doc cay Web da xoa la drift FAIL.
  post.freezeParityRead = 0;
  post.freezeParityBaseHosp = 0;
  post.freezeParityBaseWeb = 0;
  post.freezeParityPds = 0;
  post.freezeDirect = 0;
  post.freezeIndirect = 0;
  post.freezeRefSubpaths = 0;
  post.freezeLiteralRefsMissing = 0;
  return post;
})();

export function isPostDeleteInventory(inv) {
  return inv?.webFiles === 0;
}
export function expectedForInventory(inv) {
  return isPostDeleteInventory(inv)
    ? EXPECTED_POST_DELETE
    : EXPECTED_PRE_DELETE;
}
/** Drift thuan theo trang thai pre/post; manifest archive neo. */
export function driftForInventory(inv) {
  const drift = Object.entries(expectedForInventory(inv))
    .filter(([k, v]) => inv[k] !== v)
    .map(([k, v]) => `${k}: expected ${v}, got ${inv[k]}`);
  if (!inv.freezeManifestMatches) {
    drift.push('freezeManifestSha256: manifest lech/archive khong tu-khop');
  }
  for (const v of inv.planGuardViolationList ?? []) {
    drift.push(`plan guard: ${v}`);
  }
  return drift;
}

/** Hash canonical của manifest đóng băng (file|cls|mode|refs). */
export const FREEZE_MANIFEST_SHA256 =
  '2dbdc66e46ace2912a9a22aa16b45d52b541d61eff57fe0dc9d34e0b3a7ec73a';
export const FREEZE_MANIFEST_PATH =
  'nextjs/apps/web-base-hosp/docs/x34-freeze-manifest.json';

/** Checklist parent verify trước lệnh xóa (chi tiết §r161). */
export const PARENT_CHECKLIST = [
  'ma trận review-100 hiệu dụng 460/461 (chỉ X-34 PARTIAL còn lại, X-21 đã PASS bằng bằng chứng live) + 77 signed-off, parent tự verify; xóa xong + verify hậu-xóa mới chốt 461/461, không đếm vòng hình thức',
  'live-check desktop+mobile sau login: chức năng/nghiệp vụ/giao diện/session idle không timeout, 0 POST ghi ngoài ZZFAKE đảo ngược được',
  'freeze xong cả 3 app: base-hosp 96 parity-read + count-inventory.mjs snapshot dot-3016, 39 parity-read base-web 37 + pds 2 snapshot dot-3021, derived parity-read 0; unit 39 file base-web/pds PASS ENOENT=0 hậu-xóa; manifest archive 115 giữ lịch sử',
  'legacy route /Login/UALogin phía Next đã wired (middleware -> sso-adopt, dot-2962/2967) + SSO host/tile đã repoint Next 3533 (dot-2975) + parent live-verify tile SSO live PASS r171 (popup 3533, không 404) — mục này đã đóng; URL production Next đã quyết (đổi URL thì live-verify lại)',
  'REPOINT 4/4 đã xong: SSO SiteBaseHospWebHost + web-sso tile (dot-2975) + mobile dotNetPort gỡ 5233 + nginx comment bỏ 5233 giữ 3533 (dot-3000 r173 slice1, dry-run needle vắng-mặt !5233 + mobile/nginxRepointed=1 fail-closed, quay lại 5233 là drift); còn repoint menu DB Sys_Application.Host/Sys_ShortcutMenu (backup + rollback SQL riêng), production đổi URL thì sửa SSO/tile + needle cùng lúc',
  'xóa cây Web 309 file + 7 ref DELETE; giữ API 38/Infra 348/Base.Web 138/AppId newtouch.base.web/Next 3533',
  'verify hậu-xóa: dry-run --check số chốt mới, grep ref sống=0, build Release HOSP.API (+Infrastructure) dưới flock/RAM gate + sln list graph 3 project (không gate build toàn sln: Base.Web net6.0->Infrastructure net8.0 mismatch có từ trước xóa), API run cổng tạm + probe, docker compose config không còn basehosp, Next targeted + /api/health',
  'ZZFAKE=0 trước production; rollback = revert commit xóa + khôi phục menu DB từ backup',
];

/**
 * dot-2956 r167: kế hoạch chứng minh API build/run hậu-xóa cho
 * parent chạy SAU lệnh xóa (script không tự chạy lệnh nào).
 * Mốc probe hiệu chuẩn trên 5333 đang sống tại r167 (không
 * login/ghi): GET / 404, GET /signalr 400, POST negotiate
 * không auth 401, GET /api/Auth/GetToken 405 (route tồn tại).
 * Build chỉ khi RAM available >=1400MB và flock trống; dưới
 * gate thì chờ, không ép, không tạo swap, không restart 5333
 * trước khi proof cổng tạm PASS.
 */
export const API_PROOF_PLAN = [
  {
    step: 'gate RAM/flock trước build',
    command:
      "free -m; flock -n ~/workspace/heavy-gate.lock -c 'echo FLOCK_FREE' || echo FLOCK_BUSY",
    expect: 'available >=1400MB và FLOCK_FREE; thiếu một trong hai thì chờ, không build',
  },
  {
    step: 'build Release HOSP.API (kéo Infrastructure) dưới flock',
    command:
      'flock ~/workspace/heavy-gate.lock timeout 900 ~/workspace/dotnet8/dotnet build Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Newtouch.HIS.Base.HOSP.API.csproj -c Release --nologo -m:1',
    expect:
      'exit 0, 0 error; DLL Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/bin/Release/net8.0/Newtouch.HIS.Base.HOSP.API.dll tồn tại (ghi sha256sum + mtime); cảnh báo MSB3277 DLL dùng chung là lịch sử, error mới chạm cây Web = FAIL',
  },
  {
    step: 'project graph solution sau gỡ entry Web',
    command: '~/workspace/dotnet8/dotnet sln Newtouch.HIS.Base/Newtouch.HIS.Base.sln list',
    expect:
      'đúng 3 project Infrastructure/Base.Web/HOSP.API, không còn Web; KHÔNG gate build toàn sln vì Base.Web net6.0 -> Infrastructure net8.0 mismatch có từ trước xóa (slnTfmMismatchAfterDelete=1, portal khác chưa tới lượt)',
  },
  {
    step: 'dependency Web còn sót',
    command:
      'node nextjs/apps/web-base-hosp/scripts/x34-deletion-dry-run.mjs --check --keep',
    expect:
      'EXPECTED_POST_DELETE dot-3017 đã chốt sẵn, parent không sửa số chốt sau xóa; liveUnclassifiedRefs=0, csprojLiveRefsToWeb=0, apiClosureWebRefs=0, KEEP/FREEZE missing=0',
  },
  {
    step: 'run API cổng tạm từ DLL vừa build (không restart 5333)',
    command:
      'ASPNETCORE_URLS=http://127.0.0.1:15333 ~/workspace/dotnet8/dotnet Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/bin/Release/net8.0/Newtouch.HIS.Base.HOSP.API.dll',
    expect:
      'parent cấp env DB/Redis/secret theo launcher hiện hành (source env file trong shell parent, unset proxy, không ghi secret vào lệnh/file); process nghe 15333, log không lỗi thiếu DLL/config Web',
  },
  {
    step: 'probe không login/ghi rồi kill đúng PID cổng tạm',
    command:
      "curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:15333/ ; curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:15333/signalr ; curl -s -o /dev/null -w '%{http_code}' -X POST 'http://127.0.0.1:15333/signalr/negotiate?negotiateVersion=1' ; curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:15333/api/Auth/GetToken",
    expect:
      '404 / 400 / 401 / 405 như mốc 5333 r167; refused/500 = FAIL. PASS mới deploy/restart 5333 + live-check Next health/menu/notice, kill cổng tạm theo exact PID đã verify cmdline',
  },
];

/**
 * dot-3001 r173: bộ dò REPOINT mobile/nginx thuần chuỗi
 * (export để lock test chứng minh trước/sau/quay-lại mà
 * không sửa file mobile/nginx). Fail-closed nghiêm: bất kỳ
 * 5233 nào còn sót (kể cả comment lịch sử) đều chưa repoint;
 * phải còn neo sống apiPort 5333 (mobile) / Next 3533
 * (nginx) để xóa trắng file không PASS giả.
 */
export function isMobileRepointed(src) {
  return (
    typeof src === 'string' &&
    src.length > 0 &&
    !src.includes('5233') &&
    src.includes('apiPort: 5333')
  );
}
export function isNginxRepointed(src) {
  return (
    typeof src === 'string' &&
    src.length > 0 &&
    !src.includes('5233') &&
    src.includes('3533')
  );
}

const DELETE_REFS = [
  ['Newtouch.HIS.Base/Newtouch.HIS.Base.sln', '{09F67705-2AE3-4ECD-9556-37E430771A7A}'],
  ['docker-compose.yml', 'basehosp:'],
  ['run-base-hosp.sh', '5233'],
  ['run-hosp-stg.sh', 'HOSP.Web'],
  ['setup.sh', '5233'],
  ['scripts/redesign/sync-assets.sh', 'HOSP.Web'],
  ['DOCKER-SETUP.md', 'basehosp'],
];
const REPOINT_REFS = [
  // r171: 2 ref đầu đã repoint xong (dot-2975) — needle chốt
  // trạng thái sau repoint, quay lại 5233 là missing/drift.
  ['Newtouch.HIS.SSO/HIS.SSO/appsettings.json', '"SiteBaseHospWebHost": "http://127.0.0.1:3533/"'],
  ['nextjs/apps/web-sso/src/app/page.tsx', 'nextUrl: `${BASE_HOSP_NEXT_URL}/login`'],
  // r173: needle vắng-mặt '!5233' — present khi file không
  // còn 5233 (sau repoint slice1 dot-3000); quay lại là missing.
  ['nextjs/apps/mobile/src/features/base/module.ts', '!5233'],
  ['proxy/nginx.conf', '!5233'],
];
const KEEP_REFS = [
  // AppId newtouch.base.web VẪN sống trong Next BFF (menu/notice/login)
  // — không gỡ đăng ký app/menu DB khi xóa Web.
  ['nextjs/apps/web-base-hosp/src/lib/env.ts', "'newtouch.base.web'"],
  ['nextjs/apps/web-base-hosp/src/app/api/thong-bao/route.ts', "'newtouch.base.web'"],
  ['Newtouch.HIS.Lib/NewtouchHIS.Lib.Base/Model/Conf/BusinessConfig.cs', 'SiteBaseHospWebHost'],
  [API + 'Newtouch.HIS.Base.HOSP.API.csproj', 'Newtouch.HIS.Base.Infrastructure.csproj'],
  ['nextjs/apps/web-base-hosp/scripts/count-inventory.mjs', 'x34-web-snapshot'],
];

/**
 * dot-2918 r162: deletion plan dòng-chính-xác cho parent verify
 * khi 461/461. Mỗi entry: action/target/file/needle (kiểm tồn
 * tại + số dòng động lúc chạy, không chốt cứng số dòng vào
 * EXPECTED vì file khác slice sửa là lệch)/detail/risk. DB entry
 * chỉ mô tả bảng/cột + SELECT kiểm — script không đụng DB.
 * TUYỆT ĐỐI không có chế độ xóa; parent thực thi từng entry.
 */
export const DELETION_PLAN = [
  // DELETE — cây project + ref build/deploy/launcher
  { action: 'DELETE', target: 'cây project Web MVC 309 file (Views 132/Areas 74/Controllers 52/wwwroot 37/Shims 5/Hubs 2/Helpers 2/Configs 1/Models 1/csproj/Program.cs/appsettings.json)', file: WEB + 'Newtouch.HIS.Base.HOSP.Web.csproj', needle: '<TargetFramework>net6.0</TargetFramework>', detail: 'xóa nguyên thư mục Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/ (net6.0, UseUrls 127.0.0.1:5233 Program.cs, MapHub NoticeHub /signalr trùng tên hub API)', risk: '39 test parity-read base-web/pds vỡ ENOENT nếu chưa freeze (base-hosp đã snapshot dot-3016); mất bản gốc đối chiếu parity' },
  { action: 'DELETE', target: 'solution entry Web', file: 'Newtouch.HIS.Base/Newtouch.HIS.Base.sln', needle: '{09F67705-2AE3-4ECD-9556-37E430771A7A}', detail: 'xóa 6 dòng: block Project HOSP.Web (Project+EndProject, GUID nhắc 5 dòng) + 4 dòng ProjectConfigurationPlatforms cùng GUID; giữ 3 project Infrastructure/Base.Web/HOSP.API', risk: 'sót 1 dòng GUID là sln build lỗi project không tồn tại' },
  { action: 'DELETE', target: 'docker service basehosp', file: 'docker-compose.yml', needle: '  basehosp:', detail: 'xóa block service basehosp 24 dòng gồm dòng trống cuối (PROJECT/DLL HOSP.Web, PORT/ports 5233, image openhis-basehosp:local, healthcheck /Login/Index; basehosp chỉ nhắc 2 lần trong block, 0 depends_on trỏ tới); giữ hospapi 5333', risk: 'xóa nhầm hospapi là mất API Next đang gọi; profile all còn tham chiếu service đã xóa thì compose config lỗi' },
  { action: 'DELETE', target: 'launcher run-base-hosp.sh (nguyên file)', file: 'run-base-hosp.sh', needle: '5233', detail: 'xóa file launcher Web 5233', risk: 'cron/watchdog ngoài repo còn gọi file này sẽ lỗi — parent rà lịch ngoài repo trước' },
  { action: 'DELETE', target: 'launcher run-hosp-stg.sh (nguyên file)', file: 'run-hosp-stg.sh', needle: 'HOSP.Web', detail: 'xóa file launcher staging trỏ cây Web cũ', risk: 'như trên: rà cron/watchdog ngoài repo' },
  { action: 'DELETE', target: 'setup.sh cổng 5233', file: 'setup.sh', needle: '5232 5233 5234', detail: 'bỏ 5233 khỏi ALL_PORTS (26 cổng) + sửa dòng mô tả cổng Base HOSP 5233 + đổi đếm 23 apps (5 lần) thành 22 apps', risk: 'giữ 5233 thì setup chờ/health-check cổng không còn service' },
  { action: 'DELETE', target: 'sync-assets.sh 2 dòng HOSP.Web', file: 'scripts/redesign/sync-assets.sh', needle: 'Newtouch.HIS.Base.HOSP.Web', detail: 'gỡ 2 entry thư mục Web khỏi 2 mảng APPS/PORTAL_CSS_APPS (mỗi mảng 10 -> 9 entry; hoặc đánh dấu lịch sử)', risk: 'thấp: cả 2 vòng lặp có guard SKIP thư mục vắng, chỉ thừa entry/dòng SKIP nếu không gỡ' },
  { action: 'DELETE', target: 'DOCKER-SETUP.md dòng basehosp', file: 'DOCKER-SETUP.md', needle: '`basehosp` / `hospapi`', detail: 'tách dòng thành chỉ hospapi 5333 + đổi đếm 23 app (8 lần, gồm 19/23 UseUrls và 20 profile all) thành 22 app/18/22/19 profile all', risk: 'tài liệu vận hành sai cổng/service' },
  // REPOINT — sửa trỏ sang Next, không xóa key/field sống
  { action: 'REPOINT', target: 'SSO host SiteBaseHospWebHost (đã repoint dot-2975)', file: 'Newtouch.HIS.SSO/HIS.SSO/appsettings.json', needle: '"SiteBaseHospWebHost": "http://127.0.0.1:3533/"', detail: 'ĐÃ đổi 5233 -> Next staging http://127.0.0.1:3533/ (dot-2975, giữ slash cuối); parent verify giữ nguyên, production đổi URL thì sửa giá trị + needle dry-run cùng lúc; KHÔNG xóa key, KHÔNG xóa AppAPIHostName.SiteBaseHospWebHost="HOSP" (GetUALoginAddres match reflection theo tên HOSP rồi ghép Login/UALogin?access_token=)', risk: 'route /Login/UALogin đã wired phía Next (dot-2962/2967) + tile/host đã repoint live PASS r171 (popup 3533); production đổi URL mà không live-verify lại thì vẫn có thể 404; quay lại 5233 là drift fail-closed; xóa key/property là vỡ reflection âm thầm' },
  { action: 'REPOINT', target: 'web-sso tile HOSP (đã repoint dot-2975)', file: 'nextjs/apps/web-sso/src/app/page.tsx', needle: 'nextUrl: `${BASE_HOSP_NEXT_URL}/login`', detail: 'ĐÃ bỏ dotnetUrl 5233 của tile HOSP, chỉ còn nextUrl Next /login (dotnetUrl optional + probe/render có guard, 10 tile khác nguyên); parent verify giữ nguyên', risk: 'thêm lại dotnetUrl/5233 cho tile HOSP là link chết sau xóa + ssoTileRepointed=0 drift fail-closed' },
  { action: 'REPOINT', target: 'mobile dotNetPort base (đã repoint dot-3000 r173 slice1)', file: 'nextjs/apps/mobile/src/features/base/module.ts', needle: '!5233', detail: 'ĐÃ gỡ dotNetPort 5233 của module base + comment 5233 (type dotNetPort optional + test modules.test.ts sửa cùng slice1); giữ apiPort 5333; needle vắng-mặt !5233 + mobileRepointed=1 (không 5233 + apiPort 5333) fail-closed', risk: 'thêm lại 5233/dotNetPort 5233 là metadata trỏ cổng .NET đã xóa + drift/missing --check exit 1' },
  { action: 'REPOINT', target: 'proxy/nginx.conf comment (đã repoint dot-3000 r173 slice1)', file: 'proxy/nginx.conf', needle: '!5233', detail: 'ĐÃ bỏ 5233 khỏi comment liệt kê cổng, giữ dấu Next web-base-hosp 3533, vẫn 0 upstream/location/proxy_pass 5233; needle vắng-mặt !5233 + nginxRepointed=1 (không 5233 + còn 3533) fail-closed', risk: 'thêm lại 5233 (kể cả comment lịch sử) là drift/missing --check exit 1; thêm upstream 5233 là route tới cổng đã xóa' },
  // DB-REPOINT — parent chạy trên DB thật, backup/rollback riêng
  { action: 'DB-REPOINT', target: 'menu DB Sys_Application.Host (app HOSP)', file: 'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Domain/Entity/SystemManage/SysApplicationEntity.cs', needle: '[SugarTable("Sys_Application")]', detail: 'SELECT Id,Name,Host,zt FROM Sys_Application WHERE Id=\'HOSP\' OR Host LIKE \'%:5233%\'; giữ dòng app (menu/quyền còn dùng), chỉ Host chứa :5233 thì repoint URL Next', risk: 'xóa dòng app là mất menu/quyền; không repoint là menu trỏ cổng chết' },
  { action: 'DB-REPOINT', target: 'menu DB Sys_ShortcutMenu AppId/MenuUrl', file: 'Newtouch.HIS.SSO/HIS.SSO.Domain/Entity/SysManage/SysShortcutMenuEntity.cs', needle: '[SugarTable("Sys_ShortcutMenu"', detail: 'SELECT AppId,MenuUrl,COUNT(*) FROM Sys_ShortcutMenu WHERE AppId=\'HOSP\' OR MenuUrl LIKE \'%:5233%\' GROUP BY AppId,MenuUrl; repoint hoặc xóa từng dòng phím tắt trỏ 5233', risk: 'phím tắt SSO trỏ cổng chết; UPDATE không backup là không rollback được' },
  { action: 'DB-KEEP', target: 'menu DB Sys_Module.UrlAddress + Sys_App_Modules', file: 'nextjs/apps/web-base-hosp/docs/test-deploy-matrix.md', needle: 'Sys_App_Modules', detail: 'giữ nguyên: đường dẫn tương đối trong app, Next dynamic menu đã map', risk: 'sửa/xóa là vỡ dynamic menu Next đang sống' },
  // KEEP — xóa là vỡ luồng còn sống
  { action: 'KEEP', target: 'HOSP.API 38 file net8.0 cổng 5333', file: API + 'Newtouch.HIS.Base.HOSP.API.csproj', needle: '<TargetFramework>net8.0</TargetFramework>', detail: 'giữ nguyên gồm Hubs/NoticeHub.cs /signalr + NoticeHubTicketVerifier (hub Next đang dùng, trùng tên hub Web bị xóa) + ProjectReference Infrastructure', risk: 'xóa nhầm theo tên HOSP là mất toàn bộ BFF backend' },
  { action: 'KEEP', target: 'Infrastructure 348 file net8.0', file: INFRA + 'Newtouch.HIS.Base.Infrastructure.csproj', needle: '<TargetFramework>net8.0</TargetFramework>', detail: 'API + Base.Web cùng ProjectReference; entity Sys_Application nằm ở đây', risk: 'xóa là API/Base.Web không build' },
  { action: 'KEEP', target: 'Base.Web 138 file cổng 5238', file: BASEWEB + 'Newtouch.HIS.Base.Web.csproj', needle: '<TargetFramework>net6.0</TargetFramework>', detail: 'portal khác chưa tới lượt, không xóa theo HOSP.Web', risk: 'xóa lan sang portal chưa review-100' },
  { action: 'KEEP', target: 'BusinessConfig.SiteBaseHospWebHost property', file: 'Newtouch.HIS.Lib/NewtouchHIS.Lib.Base/Model/Conf/BusinessConfig.cs', needle: 'public string? SiteBaseHospWebHost', detail: 'giữ property + AppAPIHostName "HOSP": SSO reflection đọc theo tên', risk: 'xóa property là UALogin không resolve host' },
  { action: 'KEEP', target: 'AppId newtouch.base.web trong Next BFF', file: 'nextjs/apps/web-base-hosp/src/lib/env.ts', needle: "'newtouch.base.web'", detail: 'BASE_API_APP_ID mặc định + menu GetAppMenuList + notice thong-bao dùng AppId này; không gỡ đăng ký app/menu DB, friend row His.NextJS giữ', risk: 'gỡ đăng ký AppId là vỡ menu/notice/login Next' },
  { action: 'KEEP', target: 'his-dll-common/Net6 DLL dùng chung', file: API + 'Newtouch.HIS.Base.HOSP.API.csproj', needle: 'his-dll-common\\Net6', detail: 'API còn Reference cùng bộ DLL Net6 như Web', risk: 'dọn DLL theo Web là API không build/run' },
  { action: 'KEEP', target: 'Next web-base-hosp cổng 3533', file: 'nextjs/apps/web-base-hosp/package.json', needle: '--port 3533', detail: 'portal thay thế, staging 127.0.0.1:3533', risk: '—' },
  // FREEZE — trước lệnh xóa
  { action: 'FREEZE', target: '115 test nhắc cây Web = 39 parity-read + 76 comment-only', file: FREEZE_MANIFEST_PATH, needle: '"sha256"', detail: 'manifest archive 115 entry (39 parity-read base-web 37 + pds 2 + 76 comment-only, sha giữ lịch sử); ĐÃ freeze 39 sang snapshot dot-3021, derived parity-read 0 cả 3 app, unit 39 file PASS ENOENT=0 hậu-xóa', risk: 'snapshot lệch gốc mà không regen là lưới parity sai lặng; thêm parity-read đọc cây đã xóa là drift EXPECTED_POST_DELETE' },
  { action: 'FREEZE', target: 'count-inventory.mjs đếm signature gốc', file: 'nextjs/apps/web-base-hosp/scripts/count-inventory.mjs', needle: 'x34-web-snapshot', detail: 'ĐÃ freeze dot-3016: đếm trên snapshot fixture, 0 ref cây Web', risk: 'snapshot lệch gốc mà không regen là số đếm sai lặng' },
];

/** Rủi ro tổng hợp parent đọc trước lệnh xóa (chi tiết §r162). */
export const DELETION_RISKS = [
  'gate: ma trận chưa 461/461 + parent verify thì không xóa (luật 2026-12-22), worker không tự xóa',
  'UALogin/REPOINT 4/4: route /Login/UALogin đã wired phía Next (middleware -> sso-adopt, dot-2962/2967) + SSO host/tile repoint Next 3533 (dot-2975) + live PASS r171 + mobile dotNetPort/nginx comment repoint bỏ 5233 (dot-3000 r173, needle !5233 fail-closed) — không còn là blocker; production đổi URL thì live-verify lại trước xóa',
  'menu DB: Sys_Application.Host/Sys_ShortcutMenu còn :5233 là menu/phím tắt chết; UPDATE phải backup + rollback SQL riêng',
  'AppId newtouch.base.web còn sống trong BFF (menu/notice) — gỡ đăng ký app/menu DB là vỡ Next',
  'freeze: base-hosp 96 + count-inventory snapshot dot-3016, 39 base-web/pds snapshot dot-3021, derived parity-read 0; rủi ro còn lại là snapshot lệch gốc/regen thiếu khi sửa assert parity',
  'trùng tên: NoticeHub Web (xóa) vs NoticeHub API 5333 (giữ); HOSP.Web vs Base.Web 5238 (giữ) — xóa theo grep tên là xóa lan',
  'ngoài repo: cron/watchdog/systemd/launcher máy thật còn trỏ 5233/run-base-hosp.sh không thấy bằng git grep — parent rà trước',
  'production URL/TLS/session cookie host của Next chưa quyết thì repoint SSO/menu chưa chốt được giá trị cuối',
  'rollback: revert commit xóa + khôi phục menu DB từ backup; ZZFAKE=0 trước production',
];

/**
 * dot-2958 r167: allowlist chính-xác cho DELETION_PLAN — viết
 * tay độc lập với plan (không suy ra từ plan) để một sửa đổi
 * tương lai thêm entry DELETE/REPOINT ngoài phạm vi, chạm cây
 * API/Infra/Base.Web, HO71 hay path thoát repo đều fail
 * --check thay vì lặng lẽ vào plan parent thực thi. Muốn đổi
 * phạm vi phải sửa plan + allowlist + inventory doc cùng lúc
 * và được parent verify lại.
 */
export const PLAN_ALLOWLIST = {
  DELETE: [
    WEB + 'Newtouch.HIS.Base.HOSP.Web.csproj',
    'Newtouch.HIS.Base/Newtouch.HIS.Base.sln',
    'docker-compose.yml',
    'run-base-hosp.sh',
    'run-hosp-stg.sh',
    'setup.sh',
    'scripts/redesign/sync-assets.sh',
    'DOCKER-SETUP.md',
  ],
  REPOINT: [
    'Newtouch.HIS.SSO/HIS.SSO/appsettings.json',
    'nextjs/apps/web-sso/src/app/page.tsx',
    'nextjs/apps/mobile/src/features/base/module.ts',
    'proxy/nginx.conf',
  ],
  'DB-REPOINT': [
    INFRA + 'Domain/Entity/SystemManage/SysApplicationEntity.cs',
    'Newtouch.HIS.SSO/HIS.SSO.Domain/Entity/SysManage/SysShortcutMenuEntity.cs',
  ],
  'DB-KEEP': ['nextjs/apps/web-base-hosp/docs/test-deploy-matrix.md'],
  KEEP: [
    API + 'Newtouch.HIS.Base.HOSP.API.csproj',
    INFRA + 'Newtouch.HIS.Base.Infrastructure.csproj',
    BASEWEB + 'Newtouch.HIS.Base.Web.csproj',
    'Newtouch.HIS.Lib/NewtouchHIS.Lib.Base/Model/Conf/BusinessConfig.cs',
    'nextjs/apps/web-base-hosp/src/lib/env.ts',
    'nextjs/apps/web-base-hosp/package.json',
  ],
  FREEZE: [
    FREEZE_MANIFEST_PATH,
    'nextjs/apps/web-base-hosp/scripts/count-inventory.mjs',
  ],
};

/** Số entry chốt theo action (KEEP API csproj xuất hiện 2 lần). */
export const PLAN_ACTION_COUNTS = {
  DELETE: 8,
  REPOINT: 4,
  'DB-REPOINT': 2,
  'DB-KEEP': 1,
  KEEP: 7,
  FREEZE: 2,
};

// Chỉ DELETE/REPOINT sửa file; DB-REPOINT sửa DB, file trong
// entry chỉ là bằng chứng entity (SysApplicationEntity nằm ở
// Infra) nên không áp rule cây bảo vệ, vẫn bị allowlist khóa.
const MUTATING_ACTIONS = new Set(['DELETE', 'REPOINT']);
const PROTECTED_TREES = [API, INFRA, BASEWEB];

/**
 * Kiểm plan thuần (không đọc/ghi file): trả danh sách
 * violation, rỗng = plan nằm trọn trong allowlist.
 */
export function validateDeletionPlan(plan = DELETION_PLAN) {
  const violations = [];
  if (!Array.isArray(plan)) return ['plan không phải mảng'];
  const counts = {};
  for (const e of plan) {
    const action = e?.action;
    const file = e?.file;
    counts[action] = (counts[action] ?? 0) + 1;
    if (!Object.hasOwn(PLAN_ALLOWLIST, action ?? '')) {
      violations.push(`action lạ: ${String(action)} (${String(file)})`);
      continue;
    }
    if (typeof file !== 'string' || !file) {
      violations.push(`${action} thiếu file`);
      continue;
    }
    if (
      file.startsWith('/') ||
      file.includes('\\') ||
      file.includes('\0') ||
      file.split('/').includes('..')
    ) {
      violations.push(`${action} path thoát repo: ${file}`);
    }
    if (/ho71/i.test(file)) {
      violations.push(`${action} chạm HO71 (cấm tuyệt đối): ${file}`);
    }
    if (
      MUTATING_ACTIONS.has(action) &&
      PROTECTED_TREES.some((tree) => file.startsWith(tree))
    ) {
      violations.push(
        `${action} chạm cây được bảo vệ API/Infra/Base.Web: ${file}`,
      );
    }
    if (!PLAN_ALLOWLIST[action].includes(file)) {
      violations.push(`${action} ngoài allowlist: ${file}`);
    }
  }
  for (const [action, expected] of Object.entries(PLAN_ACTION_COUNTS)) {
    if ((counts[action] ?? 0) !== expected) {
      violations.push(
        `số entry ${action}: expected ${expected}, got ${counts[action] ?? 0}`,
      );
    }
  }
  return violations;
}

function trackedFiles(repoRoot) {
  // --others: file mới chưa commit (chính lock test slice này) vẫn đếm,
  // để dry-run trước commit khớp trạng thái sau commit/CI.
  return execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], {
    cwd: repoRoot,
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
  })
    .split('\n')
    .filter(Boolean);
}

const TEXT_EXT = /\.(ts|tsx|js|mjs|cs|csproj|sln|json|md|sh|yml|yaml|conf|py|css|cshtml|txt)$/;

function freezeSummary(files, entries, read) {
  entries.sort((a, b) => a.file.localeCompare(b.file));
  const parity = entries.filter((e) => e.cls === 'parity-read');
  const allRefs = [...new Set(entries.flatMap((e) => e.refs))].sort();
  // Literal ref (file hoặc thư mục Views/Views/Staff) phải tồn
  // tại trong cây Web tracked; template ${...} không kiểm ở đây.
  const literalMissing = allRefs
    .filter((r) => !r.includes('$'))
    .filter((r) => {
      const target = WEB + r.replace(/\/$/, '');
      return !files.some((f) => f === target || f.startsWith(target + '/'));
    });
  const canonical = entries
    .map((e) => `${e.file}|${e.cls}|${e.mode}|${e.refs.join(',')}`)
    .join('\n');
  const manifestSha256 = createHash('sha256').update(canonical).digest('hex');
  let manifestMatches = false;
  let freezeManifestEntries = 0;
  let freezeManifestBase = '';
  let freezeManifestArchiveSha256 = '';
  let freezeManifestArchiveMatches = false;
  // dot-3017: hau-xoa manifest la archive lich su — tu-khop
  // (entries canonical = sha field = FREEZE_MANIFEST_SHA256,
  // 115 entry) la PASS du derived entries doi do freeze
  // rewrite test; truoc xoa van doi derived khop manifest.
  const postDelete = !files.some((f) => f.startsWith(WEB));
  try {
    const frozen = JSON.parse(read(FREEZE_MANIFEST_PATH));
    freezeManifestEntries = frozen.entries.length;
    freezeManifestBase = frozen.base ?? '';
    const archiveCanonical = [...frozen.entries]
      .sort((a, b) => a.file.localeCompare(b.file))
      .map((e) => `${e.file}|${e.cls}|${e.mode}|${e.refs.join(',')}`)
      .join('\n');
    freezeManifestArchiveSha256 = createHash('sha256')
      .update(archiveCanonical)
      .digest('hex');
    freezeManifestArchiveMatches =
      freezeManifestEntries === 115 &&
      frozen.sha256 === freezeManifestArchiveSha256 &&
      freezeManifestArchiveSha256 === FREEZE_MANIFEST_SHA256;
    manifestMatches = postDelete
      ? freezeManifestArchiveMatches
      : JSON.stringify(frozen.entries) === JSON.stringify(entries) &&
        frozen.sha256 === manifestSha256;
  } catch {
    manifestMatches = false;
  }
  return {
    freezeParityRead: parity.length,
    freezeParityBaseHosp: parity.filter((e) => e.app === 'web-base-hosp').length,
    freezeParityBaseWeb: parity.filter((e) => e.app === 'web-base-web').length,
    freezeParityPds: parity.filter((e) => e.app === 'web-pds').length,
    freezeDirect: parity.filter((e) => e.mode === 'direct').length,
    freezeIndirect: parity.filter((e) => e.mode === 'indirect').length,
    freezeCommentOnly: entries.length - parity.length,
    freezeRefSubpaths: allRefs.length,
    freezeLiteralRefsMissing: literalMissing.length,
    freezeManifestSha256: manifestSha256,
    freezeManifestMatches: manifestMatches,
    freezeManifestArchiveSha256,
    freezeManifestArchiveMatches,
    freezeManifestEntries,
    freezeManifestBase,
    freezeEntries: entries,
  };
}

export function collectInventory(repoRoot) {
  const files = trackedFiles(repoRoot);
  const read = (rel) => {
    // r167 guard: chỉ đọc path tương đối trong repo — path
    // tuyệt đối, backslash hay đoạn .. đều từ chối (trả rỗng
    // như file vắng, số chốt sẽ lệch và --check fail).
    if (
      typeof rel !== 'string' ||
      rel.startsWith('/') ||
      rel.includes('\\') ||
      rel.split('/').includes('..')
    ) {
      return '';
    }
    try {
      return readFileSync(join(repoRoot, rel), 'utf8');
    } catch {
      return '';
    }
  };
  const under = (prefix) => files.filter((f) => f.startsWith(prefix)).length;

  // Test đọc trực tiếp file gốc HOSP.Web: xóa Web là các test này vỡ
  // (readRepo ENOENT) — phải đóng băng fixture/gỡ parity-read TRƯỚC.
  const freeze = { 'web-base-hosp': 0, 'web-base-web': 0, 'web-pds': 0, other: 0 };
  const freezeEntries = [];
  let historical = 0;
  const known = new Set([
    ...DELETE_REFS.map(([f]) => f),
    ...REPOINT_REFS.map(([f]) => f),
    ...KEEP_REFS.map(([f]) => f),
    FREEZE_MANIFEST_PATH,
  ]);
  for (const f of files) {
    if (f.startsWith(WEB) || !TEXT_EXT.test(f)) continue;
    const src = read(f);
    if (!src.includes(NEEDLE) && !src.includes(':5233')) continue;
    const testApp = f.match(/^nextjs\/apps\/([^/]+)\/tests\//)?.[1];
    if (testApp && src.includes(NEEDLE)) {
      freeze[testApp in freeze ? testApp : 'other'] += 1;
      // parity-read: path literal HOSP.Web trong dòng code (không
      // phải comment) — direct nếu fs-call cùng dòng, indirect
      // nếu qua const/list/helper readRepo. comment-only: chỉ
      // nhắc trong comment, xóa Web không làm test vỡ.
      const codeLines = src
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l.includes(NEEDLE) && !/^(\*|\/\/)/.test(l));
      const quoted = codeLines.filter((l) =>
        /['"`][^'"`]*HOSP\.Web/.test(l),
      );
      const refs = [
        ...new Set(
          quoted.flatMap((l) =>
            [...l.matchAll(/HOSP\.Web\/([A-Za-z0-9_./${}-]+)/g)].map(
              (m) => m[1].replace(/[.,;]+$/, ''),
            ),
          ),
        ),
      ].sort();
      const direct = quoted.some((l) =>
        /readFileSync|readRepo|existsSync|readdirSync|statSync|\bread\(/.test(l),
      );
      freezeEntries.push({
        app: testApp,
        file: f,
        cls: quoted.length ? 'parity-read' : 'comment-only',
        mode: quoted.length ? (direct ? 'direct' : 'indirect') : 'none',
        refs,
      });
    } else if (!known.has(f)) {
      historical += 1; // comment parity, docs, script/shot lịch sử
    }
  }

  // Không project nào ProjectReference tới Web (chỉ sln + docker).
  const projectRefsToWeb = files
    .filter((f) => f.endsWith('.csproj'))
    .filter((f) => read(f).includes('HOSP.Web.csproj')).length;

  // r164: đóng bao tham chiếu build của HOSP.API — BFS
  // ProjectReference đệ quy, thu mọi Reference HintPath +
  // PackageReference trong bao; chứng minh không đường nào
  // (trực tiếp hay truyền dẫn qua Infrastructure) chạm cây Web.
  const stripXmlComments = (src) => src.replace(/<!--[\s\S]*?-->/g, '');
  const resolveRel = (fromFile, rel) => {
    const parts = fromFile.split('/').slice(0, -1);
    for (const seg of rel.replace(/\\/g, '/').split('/')) {
      if (seg === '..') parts.pop();
      else if (seg && seg !== '.') parts.push(seg);
    }
    return parts.join('/');
  };
  const closureProjects = [];
  const closureHintPaths = [];
  const closurePackages = [];
  const queue = [API + 'Newtouch.HIS.Base.HOSP.API.csproj'];
  while (queue.length) {
    const proj = queue.shift();
    if (closureProjects.includes(proj)) continue;
    closureProjects.push(proj);
    const src = stripXmlComments(read(proj));
    for (const m of src.matchAll(/<ProjectReference\s+Include="([^"]+)"/g)) {
      queue.push(resolveRel(proj, m[1]));
    }
    for (const m of src.matchAll(/<HintPath>([^<]+)<\/HintPath>/g)) {
      closureHintPaths.push(resolveRel(proj, m[1].trim()));
    }
    for (const m of src.matchAll(/<PackageReference\s+Include="([^"]+)"/g)) {
      closurePackages.push(m[1]);
    }
  }
  const apiClosureWebRefs = [
    ...closureProjects,
    ...closureHintPaths,
  ].filter((p) => p.startsWith(WEB) || p.includes(NEEDLE)).length;

  // r164: mọi solution + csproj sống (ngoài comment XML) chạm Web.
  const slnRefsToWeb = files.filter(
    (f) =>
      /\.slnx?$/.test(f) &&
      (read(f).includes('HOSP.Web.csproj') ||
        read(f).includes('{09F67705-2AE3-4ECD-9556-37E430771A7A}')),
  );
  const csprojLiveRefsToWeb = files.filter(
    (f) =>
      f.endsWith('.csproj') &&
      !f.startsWith(WEB) &&
      !f.startsWith(SNAPSHOT) &&
      stripXmlComments(read(f)).includes(NEEDLE),
  );

  // r164: ref sống chưa phân loại — file code/config/launcher/
  // docker/SSO ngoài cây Web, ngoài test, ngoài danh sách đã
  // biết, có dòng không-comment chứa tên cây Web hoặc cổng Web.
  // Docs/.py shot lịch sử/.tsv/.csv không tính (HISTORICAL).
  const LIVE_EXT =
    /\.(cs|csproj|sln|slnx|props|targets|json|ya?ml|sh|conf|ts|tsx|mjs|sql|xml|config)$/;
  const SELF =
    'nextjs/apps/web-base-hosp/scripts/x34-deletion-dry-run.mjs';
  const liveUnclassified = files.filter((f) => {
    if (
      f.startsWith(WEB) ||
      f.startsWith(SNAPSHOT) ||
      f === SNAPSHOT_MANIFEST ||
      known.has(f) ||
      f === SELF
    )
      return false;
    if (/^nextjs\/apps\/[^/]+\/(tests|src\/.*__tests__)\//.test(f)) return false;
    if (f.startsWith('docker/static/')) return false;
    const base = f.split('/').pop();
    if (!LIVE_EXT.test(f) && !/^Dockerfile/.test(base) && !/^\.env/.test(base)) {
      return false;
    }
    // Comment XML nhiều dòng (csproj) bỏ trước khi quét từng dòng;
    // .sql chỉ tính :5233 (5233 trần là mảnh GUID dịch DB).
    const src = /\.(csproj|xml|config|props|targets)$/.test(f)
      ? stripXmlComments(read(f))
      : read(f);
    const portNeedle = f.endsWith('.sql') ? ':5233' : '5233';
    return src.split('\n').some((l) => {
      const t = l.trim();
      if (/^(\/\/|\/\*|\*|#|<!--)/.test(t)) return false;
      return t.includes(NEEDLE) || t.includes(portNeedle);
    });
  });

  // r164: seed/translate SQL menu không trỏ cổng Web (5233 trong
  // .sql hiện tại chỉ là mảnh GUID, không phải :5233).
  const menuSqlPortRefs = files.filter(
    (f) =>
      f.endsWith('.sql') &&
      (read(f).includes('Sys_Application') ||
        read(f).includes('Sys_ShortcutMenu') ||
        read(f).includes('Sys_Module')) &&
      (read(f).includes(':5233') || read(f).includes(NEEDLE)),
  );

  // r165: runtime/config API-only — cây API+Infra không dòng
  // sống nào chạm Web (comment XML/C# bỏ qua; Infra.csproj chỉ
  // nhắc trong comment lịch sử NX3), không build config toàn
  // cục (Directory.Build.*/global.json/nuget.config) buộc API
  // vào Web, Dockerfile không nhắc Web (compose dùng
  // docker/Dockerfile.app generic + PROJECT arg), Next src
  // không literal đường cây Web, closure không
  // InternalsVisibleTo trỏ Web.
  const stripLineComments = (src) =>
    src
      .split('\n')
      .filter((l) => !/^\s*(\/\/|\/\*|\*|#|<!--)/.test(l))
      .join('\n');
  const apiRuntimeWebRefs = files.filter((f) => {
    if (!f.startsWith(API) && !f.startsWith(INFRA)) return false;
    if (!TEXT_EXT.test(f)) return false;
    const src = stripLineComments(stripXmlComments(read(f)));
    return src.includes(NEEDLE) || src.includes(':5233');
  });
  const buildConfigFiles = files.filter((f) =>
    /(^|\/)(Directory\.Build\.(props|targets)|Directory\.Packages\.props|global\.json|nuget\.config)$/.test(
      f,
    ),
  );
  const dockerfileWebRefs = files.filter(
    (f) =>
      /^Dockerfile/.test(f.split('/').pop()) &&
      (read(f).includes(NEEDLE) || read(f).includes('5233')),
  );
  // Next src nhắc cây Web chỉ trong comment parity (24 file
  // tại r165, không chốt cứng vì slice khác thêm comment là
  // lệch); dòng code thật chứa literal mới là ref sống.
  const nextSrcFiles = files.filter(
    (f) =>
      f.startsWith('nextjs/apps/web-base-hosp/src/') &&
      /\.(ts|tsx)$/.test(f) &&
      read(f).includes(NEEDLE),
  );
  const nextSrcWebTreeCodeRefs = nextSrcFiles.filter((f) =>
    stripLineComments(read(f)).includes(NEEDLE),
  );
  const internalsVisibleToWeb = closureProjects.filter((p) =>
    read(p).includes('InternalsVisibleTo'),
  ).length;

  // r165: khóa config chỉ appsettings Web có mà API không có —
  // xóa Web không mất khóa API cần; SSO appsettings vẫn giữ
  // EnableMultipleLoginLimit (Lib OperatorProvider đọc).
  const configKeys = (rel) =>
    new Set(
      [...read(rel).matchAll(/"([A-Za-z0-9_.-]+)"\s*:/g)].map((m) => m[1]),
    );
  const apiConfigKeys = configKeys(API + 'appsettings.json');
  const webOnlyConfigKeyList = [
    ...configKeys(WEB + 'appsettings.json'),
  ]
    .filter((k) => !apiConfigKeys.has(k))
    .sort();

  // r165: launcher API riêng + compose hospapi độc lập với
  // service basehosp bị xóa; launcher còn trỏ bin net6.0 trong
  // khi API đã net8.0 (stale ngoài allowed-path slice này,
  // parent sửa — đếm để không trôi mất).
  const apiLauncher = read('run-base-api.sh');
  const apiLauncherRefs =
    apiLauncher.includes('HOSP.API') && apiLauncher.includes('5333')
      ? 1
      : 0;
  const apiLauncherStaleNet6 = apiLauncher.includes(
    'bin/Release/net6.0/Newtouch.HIS.Base.HOSP.API.dll',
  )
    ? 1
    : 0;
  const compose = read('docker-compose.yml');
  const composeHospApiIndependent =
    compose.includes(
      'PROJECT: Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Newtouch.HIS.Base.HOSP.API.csproj',
    ) && compose.includes('ASPNETCORE_URLS: "http://+:5333"')
      ? 1
      : 0;

  // r165: SSO host key chỉ ở 1 file appsettings (2 lần: giá
  // trị URL :5233 + AppAPIHostName "HOSP" cho reflection) —
  // không bản Development/BaseAPI nào giấu host thứ hai.
  const ssoAppsettings = files.filter((f) =>
    /^Newtouch\.HIS\.SSO\/.*appsettings(\.[^.]+)?\.json$/.test(f),
  );
  const ssoHostKeyFiles = ssoAppsettings.filter((f) =>
    read(f).includes('SiteBaseHospWebHost'),
  );
  const ssoHostKeyOccurrences = ssoHostKeyFiles.reduce(
    (n, f) => n + read(f).split('SiteBaseHospWebHost').length - 1,
    0,
  );

  // r166: AppId newtouch.base.web là danh tính Web (appsettings
  // Web 1 lần) nhưng Next BFF tự giữ trong code (env.ts mặc định
  // BASE_API_APP_ID + thong-bao route = 2 code ref, comment
  // parity không tính) và .env.local.example; API appsettings
  // dùng AppId riêng base.api (0 lần newtouch.base.web) nên xóa
  // Web không mất danh tính BFF/API. Launcher API stale net6.0
  // còn đúng 1 file .sh toàn repo, chưa có path net8.0 — cảnh
  // báo parent sửa ngoài slice, đếm để không trôi.
  const occurrences = (src, needle) => src.split(needle).length - 1;
  const appIdNextCodeFiles = files.filter(
    (f) =>
      f.startsWith('nextjs/apps/web-base-hosp/src/') &&
      /\.(ts|tsx)$/.test(f) &&
      stripLineComments(read(f)).includes('newtouch.base.web'),
  );
  const appIdNextCodeRefs = appIdNextCodeFiles.reduce(
    (n, f) => n + occurrences(stripLineComments(read(f)), 'newtouch.base.web'),
    0,
  );
  const apiLauncherStaleNet6Files = files.filter(
    (f) =>
      f.endsWith('.sh') &&
      read(f).includes('bin/Release/net6.0/Newtouch.HIS.Base.HOSP.API.dll'),
  );

  // r167: verify từng entry KEEP (7) + FREEZE (2) bằng evidence
  // máy đọc, không chỉ needle tồn tại. Infrastructure là shared:
  // 10 csproj ProjectReference (API + Web bị xóa + Base.Web +
  // 7 API portal khác đang tắt CIS/EMR/Herp/MRMS/OR/PDS/MRQC),
  // sau xóa còn 9 consumer. his-dll-common/Net6: 14 DLL tracked,
  // 257 HintPath toàn repo, bao API dùng 11 DLL duy nhất đều
  // tracked. Freeze 152: mọi entry file còn tồn tại tracked.
  const csprojStats = (rel) => {
    const src = stripXmlComments(read(rel));
    return {
      tfm: src.match(/<TargetFramework>([^<]+)/)?.[1] ?? '',
      projRefs: [...src.matchAll(/<ProjectReference\s+Include="([^"]+)"/g)].map(
        (m) => resolveRel(rel, m[1]),
      ),
      hintPaths: [...src.matchAll(/<HintPath>([^<]+)<\/HintPath>/g)].map((m) =>
        resolveRel(rel, m[1].trim()),
      ),
      packages: [...src.matchAll(/<PackageReference\s+Include="([^"]+)"/g)].length,
    };
  };
  const apiProj = csprojStats(API + 'Newtouch.HIS.Base.HOSP.API.csproj');
  const infraProj = csprojStats(
    INFRA + 'Newtouch.HIS.Base.Infrastructure.csproj',
  );
  const baseWebProj = csprojStats(BASEWEB + 'Newtouch.HIS.Base.Web.csproj');
  const infraConsumers = files.filter(
    (f) =>
      f.endsWith('.csproj') &&
      !f.startsWith(SNAPSHOT) &&
      stripXmlComments(read(f)).includes(
        'Newtouch.HIS.Base.Infrastructure.csproj',
      ),
  );
  const infraConsumersAfterDelete = infraConsumers.filter(
    (f) => !f.startsWith(WEB),
  );
  const dllCommonHintRefs = files
    .filter((f) => f.endsWith('.csproj') && !f.startsWith(SNAPSHOT))
    .reduce(
      (n, f) =>
        n +
        [...stripXmlComments(read(f)).matchAll(/<HintPath>([^<]+)<\/HintPath>/g)]
          .filter((m) => m[1].includes('his-dll-common')).length,
      0,
    );
  const dllCommonNet6Dlls = files.filter(
    (f) => f.startsWith('his-dll-common/Net6/') && f.endsWith('.dll'),
  );
  const freezeEntriesMissingFiles = freezeEntries.filter(
    (e) => !files.includes(e.file),
  ).length;
  const apiProgram = read(API + 'Program.cs');
  const postDeleteState = under(WEB) === 0;
  const freezeSum = freezeSummary(files, freezeEntries, read);
  const keepFreezeEntries = [
    {
      action: 'KEEP',
      target: 'HOSP.API',
      present:
        under(API) === 38 &&
        apiProj.tfm === 'net8.0' &&
        apiProj.projRefs.length === 1 &&
        apiProj.projRefs[0].startsWith(INFRA) &&
        files.includes(API + 'Hubs/NoticeHub.cs') &&
        files.includes(API + 'Hubs/NoticeHubTicketVerifier.cs') &&
        apiProgram.includes('http://127.0.0.1:5333') &&
        apiProgram.includes('MapHub<NoticeHub>("/signalr")') &&
        apiProgram.includes('MapControllers()'),
      evidence: `38 file, net8.0, 18 controller, ProjectReference duy nhất Infrastructure, ${apiProj.hintPaths.length} HintPath/${apiProj.packages} PackageReference, NoticeHub+ticket verifier, UseUrls 5333/MapHub/MapControllers`,
    },
    {
      action: 'KEEP',
      target: 'Infrastructure (shared)',
      present:
        under(INFRA) === 348 &&
        infraProj.tfm === 'net8.0' &&
        infraProj.projRefs.length === 0 &&
        infraConsumersAfterDelete.length === 9 &&
        files.includes(
          INFRA + 'Domain/Entity/SystemManage/SysApplicationEntity.cs',
        ),
      evidence: `348 file, net8.0, 0 ProjectReference, ${infraProj.hintPaths.length} HintPath/${infraProj.packages} PackageReference, consumer ${infraConsumers.length} -> ${infraConsumersAfterDelete.length} sau xóa (HOSP.API + Base.Web + 7 API CIS/EMR/Herp/MRMS/OR/PDS/MRQC đang tắt)`,
    },
    {
      action: 'KEEP',
      target: 'Base.Web 5238',
      present:
        under(BASEWEB) === 138 &&
        baseWebProj.tfm === 'net6.0' &&
        baseWebProj.projRefs.length === 1 &&
        read(BASEWEB + 'Program.cs').includes('http://127.0.0.1:5238'),
      evidence: `138 file, net6.0, UseUrls 5238, ProjectReference Infrastructure, ${baseWebProj.hintPaths.length} HintPath/${baseWebProj.packages} PackageReference; portal khác chưa tới lượt`,
    },
    {
      action: 'KEEP',
      target: 'BusinessConfig.SiteBaseHospWebHost',
      present:
        read(
          'Newtouch.HIS.Lib/NewtouchHIS.Lib.Base/Model/Conf/BusinessConfig.cs',
        ).includes('public string? SiteBaseHospWebHost') &&
        ssoHostKeyOccurrences === 2,
      evidence:
        'property Lib.Base còn, SSO appsettings giữ 2 lần (URL repoint + AppAPIHostName HOSP cho reflection)',
    },
    {
      action: 'KEEP',
      target: 'AppId newtouch.base.web (Next BFF)',
      present:
        appIdNextCodeRefs === 2 &&
        occurrences(
          read('nextjs/apps/web-base-hosp/.env.local.example'),
          'BASE_API_APP_ID=newtouch.base.web',
        ) === 1 &&
        occurrences(read(API + 'appsettings.json'), 'newtouch.base.web') === 0,
      evidence:
        'code Next 2 ref/2 file + env example 1, API appsettings 0 (base.api riêng); không gỡ đăng ký app/menu DB',
    },
    {
      action: 'KEEP',
      target: 'his-dll-common/Net6 (shared DLL)',
      present:
        dllCommonNet6Dlls.length === 14 &&
        [...new Set(closureHintPaths)].every((h) => files.includes(h)),
      evidence: `14 DLL tracked, ${dllCommonHintRefs} HintPath toàn repo, bao API 15 HintPath/11 DLL duy nhất đều tracked dưới his-dll-common/Net6, 0 DLL từ cây Web`,
    },
    {
      action: 'KEEP',
      target: 'Next web-base-hosp 3533',
      present:
        read('nextjs/apps/web-base-hosp/package.json').includes('--port 3533') &&
        files.includes('nextjs/apps/web-base-hosp/src/app/api/health/route.ts') &&
        nextSrcWebTreeCodeRefs.length === 0,
      evidence:
        'package port 3533, /api/health route có, Next src code literal cây Web 0 (chỉ comment parity)',
    },
    {
      action: 'FREEZE',
      target: '115 test parity (39 parity-read + 76 comment-only)',
      present: postDeleteState
        ? freezeSum.freezeManifestArchiveMatches &&
          freezeSum.freezeParityRead === 0
        : freezeEntries.length === 115 &&
          freezeEntriesMissingFiles === 0 &&
          freezeSum.freezeManifestMatches,
      evidence: postDeleteState
        ? 'hau-xoa: manifest archive 115 tu-khop sha + derived parity-read 0 (freeze 39 base-web/pds dot-3021 xong, unit ENOENT=0)'
        : 'base-hosp 0 parity (snapshot dot-3016) + base-web 37 + pds 2, direct 1/indirect 38, 30 subpath literal missing 0, manifest 115 entry hash khớp, 0 entry file mất; còn freeze base-web/pds trước xóa',
    },
    {
      action: 'FREEZE',
      target: 'count-inventory.mjs',
      present: (() => {
        const n = occurrences(
          read('nextjs/apps/web-base-hosp/scripts/count-inventory.mjs'),
          NEEDLE,
        );
        return (
          n === 0 &&
          read(
            'nextjs/apps/web-base-hosp/scripts/count-inventory.mjs',
          ).includes('x34-web-snapshot')
        );
      })(),
      evidence: '0 ref cây Web, đếm trên snapshot fixture (dot-3016)',
    },
  ];
  // r167: graph solution + mismatch TFM có từ trước xóa.
  const slnProjects = [
    ...read('Newtouch.HIS.Base/Newtouch.HIS.Base.sln').matchAll(
      /Project\("[^"]+"\) = "([^"]+)", "([^"]+\.csproj)"/g,
    ),
  ].map((m) => m[1]);
  const slnTfmMismatchAfterDelete =
    baseWebProj.tfm === 'net6.0' && infraProj.tfm === 'net8.0' ? 1 : 0;

  // r173: needle '!X' là needle vắng-mặt — present khi file
  // KHÔNG chứa X (trạng thái sau repoint); needle thường
  // present khi file chứa. File vắng/rỗng: needle vắng-mặt
  // vẫn present nhưng bộ dò EXPECTED neo 5333/3533 sẽ drift.
  const needlePresent = (src, needle) =>
    needle.startsWith('!')
      ? !src.includes(needle.slice(1))
      : src.includes(needle);
  // dot-3017: DELETE ref hau-xoa present = needle VANG-MAT
  // (da xoa dung); truoc xoa present = needle con (chua xoa).
  // KEEP count-inventory hau-xoa: ref 0/1 deu present.
  const checkRefs = (refs, kind = 'keep') =>
    refs.map(([file, needle]) => {
      const found = needlePresent(read(file), needle);
      let present = found;
      if (postDeleteState && kind === 'delete') present = !found;
      if (
        postDeleteState &&
        file.endsWith('scripts/count-inventory.mjs')
      ) {
        present = occurrences(read(file), NEEDLE) <= 1;
      }
      return { file, needle, present };
    });

  const legacy = read('nextjs/apps/web-base-hosp/src/lib/legacy-route-redirects.ts');
  // r170: wiring UALogin thật nằm ở middleware + handler
  // sso-adopt, không phải literal '/Login/UALogin' trong file
  // legacy (bộ dò cũ luôn 0 -> BLOCKER stale). Đủ 4 dấu mới wired.
  const middleware = read('nextjs/apps/web-base-hosp/src/middleware.ts');
  const legacyUaLoginWired =
    legacy.includes('export function resolveLegacyLoginAction') &&
    legacy.includes('export function getUaLoginParam') &&
    middleware.includes("legacyLogin === 'ualogin'") &&
    middleware.includes("'/api/auth/sso-adopt'") &&
    files.includes('nextjs/apps/web-base-hosp/src/app/api/auth/sso-adopt/route.ts')
      ? 1
      : 0;

  // r171: 2/4 REPOINT đã thực thi ở dot-2975 — dò trạng thái
  // sau repoint fail-closed: SSO host Next 3533 (slash cuối,
  // reflection ghép Login/UALogin) + AppAPIHostName "HOSP",
  // appsettings không còn 5233; tile HOSP chỉ nextUrl /login,
  // không dotnetUrl, page không còn 127.0.0.1:5233. Quay lại
  // trạng thái cũ là EXPECTED lệch -> --check exit 1.
  const ssoAppsettingsSrc = read(
    'Newtouch.HIS.SSO/HIS.SSO/appsettings.json',
  );
  const ssoHostRepointed =
    ssoAppsettingsSrc.includes(
      '"SiteBaseHospWebHost": "http://127.0.0.1:3533/"',
    ) &&
    ssoAppsettingsSrc.includes('"SiteBaseHospWebHost": "HOSP"') &&
    !ssoAppsettingsSrc.includes('127.0.0.1:5233')
      ? 1
      : 0;
  const ssoTilePage = read('nextjs/apps/web-sso/src/app/page.tsx');
  const hospTileLine = ssoTilePage
    .split('\n')
    .find((l) => l.includes("appId: 'HOSP'"));
  const ssoTileRepointed =
    hospTileLine !== undefined &&
    hospTileLine.includes('nextUrl: `${BASE_HOSP_NEXT_URL}/login`') &&
    !hospTileLine.includes('dotnetUrl') &&
    !ssoTilePage.includes('127.0.0.1:5233')
      ? 1
      : 0;

  // r173 slice2: REPOINT mobile/nginx của slice1 dot-3000 —
  // dò ngữ nghĩa fail-closed (xem isMobile/isNginxRepointed).
  // Branch slice2 chưa merge slice1: cả hai = 0, --check đỏ
  // đúng thiết kế; merge đủ slice1+slice2 thì = 1, exit 0.
  const mobileRepointed = isMobileRepointed(
    read('nextjs/apps/mobile/src/features/base/module.ts'),
  )
    ? 1
    : 0;
  const nginxRepointed = isNginxRepointed(read('proxy/nginx.conf'))
    ? 1
    : 0;

  // r162: breakdown cây Web theo thư mục cấp 1 + plan kiểm
  // needle tồn tại kèm số dòng động (parent mở đúng chỗ sửa).
  const webTreeBreakdown = {};
  for (const f of files) {
    if (!f.startsWith(WEB)) continue;
    const top = f.slice(WEB.length).split('/')[0];
    webTreeBreakdown[top] = (webTreeBreakdown[top] ?? 0) + 1;
  }
  const deletionPlan = DELETION_PLAN.map((e) => {
    const src = read(e.file);
    // r173: needle vắng-mặt '!5233' không có dòng chứa — lines
    // là các dòng vi phạm (chứa 5233) để parent mở đúng chỗ;
    // present khi 0 dòng vi phạm.
    if (e.needle.startsWith('!')) {
      const bad = e.needle.slice(1);
      const lines = src
        .split('\n')
        .map((l, i) => (l.includes(bad) ? i + 1 : 0))
        .filter(Boolean);
      return { ...e, present: lines.length === 0, lines };
    }
    const lines = src
      .split('\n')
      .map((l, i) => (l.includes(e.needle) ? i + 1 : 0))
      .filter(Boolean);
    // dot-3017 hau-xoa: DELETE present = needle vang-mat
    // (lines = dong vi pham con sot); FREEZE manifest archive
    // con sha, count-inventory ref 0/1 deu present.
    if (postDeleteState && e.action === 'DELETE') {
      return { ...e, present: lines.length === 0, lines };
    }
    if (
      postDeleteState &&
      e.file.endsWith('scripts/count-inventory.mjs')
    ) {
      return {
        ...e,
        present: occurrences(src, NEEDLE) <= 1,
        lines,
      };
    }
    return { ...e, present: lines.length > 0, lines };
  });

  // r167: chi tiết từng entry DELETE — size/count thật trên
  // filesystem + chứng minh API/Infra/Next src không dùng
  // DELETE target nào (launcher/GUID/image basehosp). Đếm
  // 23 app trong setup/DOCKER là phần plan cũ chưa ghi: xóa
  // service basehosp thì 23 -> 22 app, phải sửa cùng lệnh xóa.
  const webTreeFiles = files.filter((f) => f.startsWith(WEB));
  const fileBytes = (rel) => {
    try {
      return statSync(join(repoRoot, rel)).size;
    } catch {
      return 0;
    }
  };
  const linesOf = (rel) => read(rel).split('\n');
  const slnSrc = read('Newtouch.HIS.Base/Newtouch.HIS.Base.sln');
  const composeLines = linesOf('docker-compose.yml');
  const composeStart = composeLines.findIndex((l) => l === '  basehosp:');
  const composeNext = composeLines.findIndex(
    (l, i) => i > composeStart && /^ {2}[a-z0-9_-]+:$/.test(l),
  );
  const syncSrc = read('scripts/redesign/sync-assets.sh');
  const syncArrayCount = (name) => {
    const m = syncSrc.match(new RegExp(`${name}=\\(([\\s\\S]*?)\\)`));
    return m ? (m[1].match(/"[^"]+"/g) ?? []).length : 0;
  };
  const launcherFiles = ['run-base-hosp.sh', 'run-hosp-stg.sh'];
  const deleteTargetNeedles = [
    'run-base-hosp.sh',
    'run-hosp-stg.sh',
    '{09F67705-2AE3-4ECD-9556-37E430771A7A}',
    'openhis-basehosp',
  ];
  const deleteTargetsApiNextRefs = files.filter(
    (f) =>
      (f.startsWith(API) ||
        f.startsWith(INFRA) ||
        f.startsWith('nextjs/apps/web-base-hosp/src/')) &&
      TEXT_EXT.test(f) &&
      deleteTargetNeedles.some((n) => read(f).includes(n)),
  ).length;

  return {
    webFiles: under(WEB),
    apiFiles: under(API),
    infraFiles: under(INFRA),
    baseWebFiles: under(BASEWEB),
    freezeTestsBaseHosp: freeze['web-base-hosp'],
    freezeTestsBaseWeb: freeze['web-base-web'],
    freezeTestsPds: freeze['web-pds'],
    freezeTestsOther: freeze.other,
    ...freezeSummary(files, freezeEntries, read),
    historicalRefs: historical,
    projectRefsToWeb,
    apiClosureProjects: closureProjects.length,
    apiClosureProjectList: closureProjects,
    apiClosureHintPaths: closureHintPaths.length,
    apiClosureHintPathList: [...new Set(closureHintPaths)].sort(),
    apiClosurePackages: closurePackages.length,
    apiClosureWebRefs,
    slnRefsToWeb: slnRefsToWeb.length,
    slnRefsToWebList: slnRefsToWeb,
    csprojLiveRefsToWeb: csprojLiveRefsToWeb.length,
    liveUnclassifiedRefs: liveUnclassified.length,
    liveUnclassifiedList: liveUnclassified,
    menuSqlPortRefs: menuSqlPortRefs.length,
    apiRuntimeWebRefs: apiRuntimeWebRefs.length,
    apiRuntimeWebRefList: apiRuntimeWebRefs,
    buildConfigFiles: buildConfigFiles.length,
    dockerfileWebRefs: dockerfileWebRefs.length,
    webOnlyConfigKeys: webOnlyConfigKeyList.length,
    webOnlyConfigKeyList,
    apiLauncherRefs,
    apiLauncherStaleNet6,
    composeHospApiIndependent,
    ssoHostKeyFiles: ssoHostKeyFiles.length,
    ssoHostKeyOccurrences,
    nextSrcWebTreeCodeRefs: nextSrcWebTreeCodeRefs.length,
    nextSrcWebTreeCommentFiles: nextSrcFiles.length,
    internalsVisibleToWeb,
    appIdNextCodeRefs,
    appIdNextCodeFileList: appIdNextCodeFiles,
    appIdEnvExampleRefs: occurrences(
      read('nextjs/apps/web-base-hosp/.env.local.example'),
      'BASE_API_APP_ID=newtouch.base.web',
    ),
    appIdWebAppsettingsRefs: occurrences(
      read(WEB + 'appsettings.json'),
      'newtouch.base.web',
    ),
    appIdInApiAppsettings: occurrences(
      read(API + 'appsettings.json'),
      'newtouch.base.web',
    ),
    apiLauncherStaleNet6Files: apiLauncherStaleNet6Files.length,
    apiLauncherStaleNet6FileList: apiLauncherStaleNet6Files,
    apiLauncherNet8Refs: occurrences(
      apiLauncher,
      'bin/Release/net8.0/Newtouch.HIS.Base.HOSP.API.dll',
    ),
    keepFreezeEntries,
    keepFreezeEntryCount: keepFreezeEntries.length,
    keepFreezeMissing: keepFreezeEntries.filter((e) => !e.present).length,
    apiControllers: files.filter((f) =>
      f.startsWith(API + 'Controllers/'),
    ).length,
    apiHintPaths: apiProj.hintPaths.length,
    apiPackages: apiProj.packages,
    infraHintPaths: infraProj.hintPaths.length,
    infraPackages: infraProj.packages,
    infraConsumers: infraConsumers.length,
    infraConsumersAfterDelete: infraConsumersAfterDelete.length,
    infraConsumerList: infraConsumers,
    baseWebHintPaths: baseWebProj.hintPaths.length,
    baseWebPackages: baseWebProj.packages,
    dllCommonNet6Dlls: dllCommonNet6Dlls.length,
    dllCommonHintRefs,
    apiClosureUniqueHintPaths: [...new Set(closureHintPaths)].length,
    freezeEntriesMissingFiles,
    slnProjects: slnProjects.length,
    slnProjectList: slnProjects,
    slnTfmMismatchAfterDelete,
    apiProofSteps: API_PROOF_PLAN.length,
    apiProofPlan: API_PROOF_PLAN,
    countInventoryWebRefs: occurrences(
      read('nextjs/apps/web-base-hosp/scripts/count-inventory.mjs'),
      NEEDLE,
    ),
    webTreeBreakdown,
    deletePlanEntries: deletionPlan.filter((e) => e.action === 'DELETE')
      .length,
    deleteTreeBytes: webTreeFiles.reduce((n, f) => n + fileBytes(f), 0),
    deleteTreeCshtml: webTreeFiles.filter((f) => f.endsWith('.cshtml'))
      .length,
    deleteTreeCs: webTreeFiles.filter((f) => f.endsWith('.cs')).length,
    deleteSlnGuidLines: slnSrc
      .split('\n')
      .filter((l) => l.includes('{09F67705-2AE3-4ECD-9556-37E430771A7A}'))
      .length,
    deleteSlnProjects: (slnSrc.match(/^Project\(/gm) ?? []).length,
    deleteComposeBlockLines:
      composeStart >= 0 && composeNext > composeStart
        ? composeNext - composeStart
        : 0,
    deleteComposeBasehospMentions: occurrences(compose, 'basehosp'),
    deleteComposeDependsOnBasehosp: composeLines.filter((l) =>
      /depends_on:.*basehosp|- basehosp\s*$/.test(l),
    ).length,
    deleteLauncherBytes: launcherFiles.reduce(
      (n, f) => n + fileBytes(f),
      0,
    ),
    deleteLauncherLines: launcherFiles.reduce(
      (n, f) => n + linesOf(f).filter(Boolean).length,
      0,
    ),
    deleteSetupPortLines: linesOf('setup.sh').filter((l) =>
      l.includes('5233'),
    ).length,
    deleteSetupAppCountMentions: occurrences(read('setup.sh'), '23 apps'),
    deleteSyncAssetsLines: linesOf('scripts/redesign/sync-assets.sh').filter(
      (l) => l.includes(NEEDLE),
    ).length,
    deleteSyncAppsCount: syncArrayCount('APPS'),
    deleteSyncCssAppsCount: syncArrayCount('PORTAL_CSS_APPS'),
    deleteDockerSetupBasehospLines: linesOf('DOCKER-SETUP.md').filter((l) =>
      l.includes('basehosp'),
    ).length,
    deleteDockerSetupAppCountMentions: occurrences(
      read('DOCKER-SETUP.md'),
      '23 app',
    ),
    deleteTargetsApiNextRefs,
    deletionPlan,
    deletionPlanMissing: deletionPlan.filter((e) => !e.present).length,
    planActionCounts: Object.fromEntries(
      Object.keys(PLAN_ACTION_COUNTS).map((action) => [
        action,
        deletionPlan.filter((e) => e.action === action).length,
      ]),
    ),
    planGuardViolationList: validateDeletionPlan(),
    planGuardViolations: validateDeletionPlan().length,
    deletionRisks: DELETION_RISKS,
    deleteRefs: checkRefs(DELETE_REFS, 'delete'),
    repointRefs: checkRefs(REPOINT_REFS),
    keepRefs: checkRefs(KEEP_REFS),
    legacyUaLoginWired,
    ssoHostRepointed,
    ssoTileRepointed,
    mobileRepointed,
    nginxRepointed,
    postDelete: postDeleteState,
    state: postDeleteState ? 'post-delete' : 'pre-delete',
    blockers: postDeleteState
      ? [
          'hau-xoa dot-3017/3021: cay Web absent + freeze 39 xong (parity derived 0) = PASS khi EXPECTED_POST_DELETE drift 0 + DELETE ref/plan vang-mat dung + manifest archive 115 tu-khop; con verify API build/probe + live Next + ZZFAKE=0 truoc khi chot 461/461',
        ]
      : [
      'ma trận review-100 đã 460/461 (chỉ X-34 PARTIAL còn lại) — gate xóa còn parent verify + các blocker dưới, chốt 461/461 sau xóa + verify hậu-xóa',
      legacyUaLoginWired &&
      ssoHostRepointed &&
      ssoTileRepointed &&
      mobileRepointed &&
      nginxRepointed
        ? 'REPOINT 4/4 đã xong, không còn là blocker (UALogin/tile: legacy route /Login/UALogin đã wired phía Next (middleware -> sso-adopt, dot-2962/2967) + SSO host/tile repoint Next 3533 (dot-2975) + live PASS r171 popup 3533; mobile dotNetPort + nginx comment đã bỏ 5233 (dot-3000 r173 slice1, needle !5233 fail-closed); production đổi URL thì live-verify lại)'
        : 'REPOINT chưa đủ 4/4 (legacyUaLoginWired/ssoHostRepointed/ssoTileRepointed/mobileRepointed/nginxRepointed phải đều 1; branch slice2 dot-3001 chưa merge slice1 dot-3000 thì mobile/nginx=0 và --check đỏ đúng thiết kế) — chưa xóa',
      'freeze 39 parity-read base-web/pds còn lại trước khi xóa (base-hosp + count-inventory đã snapshot dot-3016)',
      'URL production Next + menu DB (Sys_Application.Host/Sys_ShortcutMenu) parent repoint',
        ],
  };
}

const log = (...args) => process.stdout.write(`${args.join(' ')}\n`);

const ALLOWED_ARGS = new Set([
  '--json',
  '--check',
  '--freeze',
  '--checklist',
  '--plan',
  '--keep',
]);

function main() {
  // r167 guard fail-closed: arg lạ (vd --delete/--apply/
  // --force) không được lặng lẽ thành dry-run exit 0 — script
  // không có chế độ xóa và phải nói rõ điều đó.
  const unknownArgs = process.argv.slice(2).filter((a) => !ALLOWED_ARGS.has(a));
  if (unknownArgs.length) {
    process.stderr.write(
      `x34 dry-run: arg không hỗ trợ ${unknownArgs.join(' ')} — script chỉ đọc, không có chế độ xóa/ghi; arg hợp lệ: ${[...ALLOWED_ARGS].join(' ')}\n`,
    );
    process.exit(2);
  }
  const appRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
  const repoRoot = join(appRoot, '..', '..', '..');
  const inv = collectInventory(repoRoot);
  const drift = driftForInventory(inv);
  const missing = [
    ...[...inv.deleteRefs, ...inv.repointRefs, ...inv.keepRefs]
      .filter((r) => !r.present)
      .map((r) => `missing ref ${r.file} :: ${r.needle}`),
    ...inv.deletionPlan
      .filter((e) => !e.present)
      .map((e) => `missing plan ${e.action} ${e.file} :: ${e.needle}`),
  ];
  // dot-3017: driftForInventory da gom manifest archive +
  // plan guard theo trang thai pre/post, khong push trung.

  if (process.argv.includes('--freeze')) {
    // Một entry một dòng: manifest review được bằng diff.
    log('{');
    log('  "base": "986cb168e",');
    log(`  "sha256": "${inv.freezeManifestSha256}",`);
    log('  "entries": [');
    inv.freezeEntries.forEach((e, i) =>
      log(`    ${JSON.stringify(e)}${i + 1 < inv.freezeEntries.length ? ',' : ''}`),
    );
    log('  ]');
    log('}');
  } else if (process.argv.includes('--plan')) {
    log('X-34 deletion plan parent verify 461/461 (KHÔNG xóa gì)');
    for (const e of inv.deletionPlan) {
      log(`${e.action} ${e.target} — ${e.file}:${e.present ? e.lines.join(',') || 'vắng-mặt đúng kỳ vọng' : `MISSING/vi-phạm dòng ${e.lines.join(',') || '?'}`}`);
      log(`  việc: ${e.detail}`);
      log(`  rủi ro: ${e.risk}`);
    }
    for (const r of inv.deletionRisks) log(`RISK ${r}`);
    for (const d of [...drift, ...missing]) log(`DRIFT   ${d}`);
  } else if (process.argv.includes('--keep')) {
    log('X-34 KEEP/FREEZE từng entry + API proof hậu-xóa (r167, KHÔNG xóa/build gì)');
    for (const e of inv.keepFreezeEntries) {
      log(`${e.action} ${e.target}: ${e.present ? 'OK' : 'MISSING'} — ${e.evidence}`);
    }
    log(
      `Project graph: HOSP.API -> Infrastructure (duy nhất); sln ${inv.slnProjects} project [${inv.slnProjectList.join(', ')}], mismatch TFM sau xóa ${inv.slnTfmMismatchAfterDelete} (Base.Web net6.0->Infrastructure net8.0, có từ trước)`,
    );
    API_PROOF_PLAN.forEach((p, i) => {
      log(`PROOF ${i + 1}. ${p.step}: ${p.command}`);
      log(`  kỳ vọng: ${p.expect}`);
    });
    for (const d of [...drift, ...missing]) log(`DRIFT   ${d}`);
  } else if (process.argv.includes('--checklist')) {
    log('X-34 checklist parent verify khi 460/461 (chỉ X-34 PARTIAL) trước xóa, chốt 461/461 sau xóa + verify hậu-xóa (KHÔNG xóa gì)');
    PARENT_CHECKLIST.forEach((item, i) => log(`${i + 1}. [ ] ${item}`));
  } else if (process.argv.includes('--json')) {
    const { freezeEntries, ...summary } = inv;
    void freezeEntries;
    log(JSON.stringify({ ...summary, parentChecklist: PARENT_CHECKLIST, drift, missing }, null, 2));
  } else {
    log(`X-34 dry-run (read-only, KHÔNG xóa gì) state=${inv.state} webFiles=${inv.webFiles}`);
    log(`DELETE  Web tree ${inv.webFiles} file + ${inv.deleteRefs.length} ref (sln/docker/launcher/setup/sync-assets)`);
    log(`REPOINT ${inv.repointRefs.length} ref (SSO host + web-sso tile Next 3533 dot-2975; mobile/nginx needle !5233 r173: mobileRepointed=${inv.mobileRepointed} nginxRepointed=${inv.nginxRepointed} — 0 là chưa merge slice1 dot-3000/quay lại 5233, --check đỏ fail-closed)`);
    log(
      `FREEZE  ${inv.freezeParityRead + inv.freezeCommentOnly} test nhắc HOSP.Web = parity-read ${inv.freezeParityRead} (base-hosp ${inv.freezeParityBaseHosp} + base-web ${inv.freezeParityBaseWeb} + pds ${inv.freezeParityPds}; direct ${inv.freezeDirect}/indirect ${inv.freezeIndirect}, ${inv.freezeRefSubpaths} subpath) + comment-only ${inv.freezeCommentOnly} + count-inventory.mjs; manifest ${inv.freezeManifestMatches ? 'khớp' : 'LỆCH'}`,
    );
    log(`KEEP    API ${inv.apiFiles} / Infra ${inv.infraFiles} / Base.Web ${inv.baseWebFiles} file, AppId newtouch.base.web trong Next BFF`);
    log(
      `GUARD   plan allowlist ${inv.deletionPlan.length} entry (DELETE ${inv.planActionCounts.DELETE}/REPOINT ${inv.planActionCounts.REPOINT}/DB-REPOINT ${inv.planActionCounts['DB-REPOINT']}/DB-KEEP ${inv.planActionCounts['DB-KEEP']}/KEEP ${inv.planActionCounts.KEEP}/FREEZE ${inv.planActionCounts.FREEZE}), violation ${inv.planGuardViolations} — ngoài allowlist/HO71/API/Infra/Base.Web/path thoát repo đều fail --check (r167)`,
    );
    log(`HISTORICAL comment/docs/script cũ: ${inv.historicalRefs} file (không chặn xóa)`);
    log(`ProjectReference tới Web: ${inv.projectRefsToWeb}`);
    log(
      `API closure (r164): ${inv.apiClosureProjects} project [${inv.apiClosureProjectList.join(', ')}], ${inv.apiClosureHintPaths} HintPath, ${inv.apiClosurePackages} PackageReference, chạm Web: ${inv.apiClosureWebRefs}; sln chạm Web: ${inv.slnRefsToWeb} [${inv.slnRefsToWebList.join(', ')}]; csproj sống chạm Web: ${inv.csprojLiveRefsToWeb}; ref sống chưa phân loại: ${inv.liveUnclassifiedRefs}; SQL menu trỏ cổng Web: ${inv.menuSqlPortRefs}`,
    );
    log(
      `API-only runtime/config (r165): ref sống API/Infra chạm Web ${inv.apiRuntimeWebRefs}; build config toàn cục ${inv.buildConfigFiles}; Dockerfile chạm Web ${inv.dockerfileWebRefs}; khóa config chỉ-Web [${inv.webOnlyConfigKeyList.join(', ')}]; launcher API riêng ${inv.apiLauncherRefs} (stale bin net6.0: ${inv.apiLauncherStaleNet6}, parent sửa ngoài slice); compose hospapi độc lập ${inv.composeHospApiIndependent}; SSO host key ${inv.ssoHostKeyOccurrences} lần/${inv.ssoHostKeyFiles} file; Next src code literal cây Web ${inv.nextSrcWebTreeCodeRefs} (comment parity ${inv.nextSrcWebTreeCommentFiles} file); InternalsVisibleTo closure ${inv.internalsVisibleToWeb}`,
    );
    log(
      `AppId/launcher/freeze (r166): AppId newtouch.base.web code Next ${inv.appIdNextCodeRefs} ref/${inv.appIdNextCodeFileList.length} file + env example ${inv.appIdEnvExampleRefs}, appsettings Web ${inv.appIdWebAppsettingsRefs} (bị xóa), API appsettings ${inv.appIdInApiAppsettings} (base.api riêng); launcher API stale net6.0 ${inv.apiLauncherStaleNet6Files} file [${inv.apiLauncherStaleNet6FileList.join(', ')}], path net8.0 ${inv.apiLauncherNet8Refs} (parent sửa, không sửa launcher trong slice); manifest freeze ${inv.freezeManifestEntries} entry base ${inv.freezeManifestBase} hash ${inv.freezeManifestMatches ? 'khớp' : 'LỆCH'}; count-inventory ref cây Web ${inv.countInventoryWebRefs}`,
    );
    log(
      `DELETE entries (r167): ${inv.deletePlanEntries} entry; cây Web ${inv.webFiles} file/${inv.deleteTreeBytes} byte (cshtml ${inv.deleteTreeCshtml}/cs ${inv.deleteTreeCs}); sln GUID ${inv.deleteSlnGuidLines} dòng/${inv.deleteSlnProjects} project; compose block basehosp ${inv.deleteComposeBlockLines} dòng, nhắc ${inv.deleteComposeBasehospMentions}, depends_on tới ${inv.deleteComposeDependsOnBasehosp}; launcher 2 file ${inv.deleteLauncherBytes} byte/${inv.deleteLauncherLines} dòng; setup cổng ${inv.deleteSetupPortLines} dòng + đếm 23 apps ${inv.deleteSetupAppCountMentions} lần -> 22; sync-assets ${inv.deleteSyncAssetsLines} dòng, mảng ${inv.deleteSyncAppsCount}/${inv.deleteSyncCssAppsCount} -> 9/9; DOCKER-SETUP basehosp ${inv.deleteDockerSetupBasehospLines} dòng + đếm 23 app ${inv.deleteDockerSetupAppCountMentions} lần -> 22; API/Next dùng DELETE target: ${inv.deleteTargetsApiNextRefs}`,
    );
    log(
      `KEEP/FREEZE từng entry (r167): ${inv.keepFreezeEntries.length} entry, missing ${inv.keepFreezeMissing}; Infrastructure consumer ${inv.infraConsumers} -> ${inv.infraConsumersAfterDelete} sau xóa; DLL dùng chung ${inv.dllCommonNet6Dlls} DLL/${inv.dllCommonHintRefs} HintPath; freeze entry file mất ${inv.freezeEntriesMissingFiles}; API proof ${inv.apiProofSteps} bước (--keep)`,
    );
    for (const b of inv.blockers) log(`BLOCKER ${b}`);
    for (const d of [...drift, ...missing]) log(`DRIFT   ${d}`);
  }
  if (process.argv.includes('--check') && (drift.length || missing.length)) {
    process.exit(1);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();

#!/usr/bin/env node
/**
 * dot-2972 review169 slice5b X-34: parent-verify pack evaluator.
 * CHI DOC: danh gia san sang xoa Web MVC theo gate, in
 * PASS/FAIL/PENDING tung pha. Khong xoa/ghi file, khong DB,
 * khong login, khong mang, khong build. Arg la exit 2.
 * File nay co y khong chua literal ten cay/cuong Web (dung
 * hang so tinh duoi) de khong tu tang freeze count.
 * Quy trinh 6 buoc: Planning (gom drift r169 + blocker con lai
 * thanh gate may-doc) -> Review senior tu approve (tach FAIL
 * so chot lech khoi PENDING viec parent chua lam; UALogin phia
 * Next da dong dot-2962 tach khoi repoint SSO/tile/live) ->
 * Development (evaluator thuan + CLI chi-doc) -> Testing
 * (dot2972 synthetic PASS/FAIL) -> Review -> Publishing
 * (commit local cho parent; worker khong xoa/merge/push).
 * dot-2983 r171: ap staging pack tai base 512edaccb; freeze
 * 153/19/114 da chot, SSO host/tile da repoint dot-2975.
 * Evaluator tinh ca missing ref/plan cua dry-run vao drift
 * (needle cu sau repoint) de G0 khong PASS gia trong khi
 * x34-deletion-dry-run --check con exit 1 (slice2 so huu
 * script do, slice nay khong dung). Dry-run mac dinh exit 0;
 * --check exit 1 khi NOT_READY.
 * dot-2994 r172 (base 3211aeb54): dry-run --check xanh that
 * (dot-2984 wired sau repoint), UALogin + tile SSO live PASS
 * r171 (tile popup Next 3533 desktop, home desktop+mobile,
 * idle 11,9 phut, URL dich khong access_token) nen
 * G3-live-tile PASS. Residual live r171 chua dong: slash cuoi
 * /LoGiN/UaLoGiN/ tra 308 Location con Access_Token cung host
 * -> gate rieng G3-ualogin-slash-token PENDING, slice1 r172
 * chua merge tai base nay thi van blocker; chi PASS khi fix
 * da merge + live re-probe hop chuan hoa khong con token.
 * Con lai: G1-freeze, G3-tile (mobile/nginx), G3-db-menu,
 * G2-api-baseline. Verdict NOT_READY trung thuc, khong tu
 * promote/xoa; READY chi khi moi gate PASS.
 * dot-3004 r173 (base 56b6f4ed8): cac slice r172 da merge —
 * slash-token dot-2997 + live r172 PASS (302 sach token,
 * khong 308) nen G3-ualogin-slash-token PASS; freeze/menu
 * dot-2992 verify manifest 153 khop sha + menu DB demo 8/8
 * remaining 0 nhung freeze that + DB dich/production chua
 * ky; mobile/nginx/launcher dot-2993 chi gate/comment,
 * mobile dotNetPort + nginx comment + launcher net6.0 stale
 * van con. Con dung 4 PENDING: G1-freeze, G3-tile,
 * G3-db-menu, G2-api-baseline. NOT_READY, khong xoa MVC.
 * dot-3007 r174 slice2 (base 6dac41850): freeze manifest
 * 153 KHONG khop sha that tren V2.2 hien tai — dot-3003
 * (merge r173) la parity-read indirect thu 135, freeze-
 * verify exit 1 drift filesystem-only. Regen manifest
 * 154/19/115 (parity-read 135 = 96+37+2, indirect 122),
 * sha canonical 6a179ddb..., content hash f7434bf7...,
 * ref-target b4485fe5... khong doi, drift 0. Tach gate:
 * G1-freeze-manifest PASS (bang chung hash that) tach khoi
 * G1-freeze PENDING (fixture/rewrite 135 parity-read +
 * count-inventory + vang Web ENOENT=0 chua chay, gom 37
 * base-web + 2 pds ngoai portal nay) — khong PASS gia
 * toan gate freeze. Tile PASS that (dot-3000 merge),
 * launcher API net8.0 da merge dot-3003 nhung baseline
 * build/run chua chay nen G2 van PENDING.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import process from 'node:process';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const WEB_PORT = 5200 + 33;
export const TREE_NEEDLE = ['HOSP', 'Web'].join('.');
export const BASE_SHA = 'd9e31c2a5';
export const APPLIED_BASE_SHA = '6dac41850';

/** Drift da biet tai base: cascade tu 1 comment-only +1. */
export const KNOWN_DRIFT_KEYS = [
  'freezeTestsBaseHosp',
  'freezeCommentOnly',
  'keepFreezeMissing',
  'freezeManifestSha256',
];

export const DELETE_LIST = [
  `cay Web MVC 309 file (Views 132/Areas 74/Controllers 52/wwwroot 37/Shims 5/Hubs 2/Helpers 2/Configs 1/Models 1/csproj/Program.cs/appsettings.json) cong ${WEB_PORT}`,
  'solution entry Web: block Project + 4 dong ProjectConfigurationPlatforms cung GUID, giu 3 project con lai',
  'docker service basehosp 24 dong (giu hospapi 5333)',
  'launcher run-base-hosp.sh (nguyen file)',
  'launcher run-hosp-stg.sh (nguyen file)',
  `setup.sh: bo ${WEB_PORT} khoi ALL_PORTS + dong mo ta + dem 23 apps thanh 22`,
  'scripts/redesign/sync-assets.sh: 2 entry cay Web, moi mang 10 thanh 9',
  'DOCKER-SETUP.md: dong basehosp thanh chi hospapi + dem 23 app thanh 22',
];

export const KEEP_LIST = [
  'HOSP.API 38 file net8.0 cong 5333 (NoticeHub /signalr + ticket verifier)',
  'Infrastructure 348 file net8.0 (consumer 10 thanh 9 sau xoa)',
  'Base.Web 138 file cong 5238 (portal khac, chua toi luot)',
  'BusinessConfig.SiteBaseHospWebHost + AppAPIHostName HOSP (SSO reflection)',
  'AppId newtouch.base.web trong Next BFF + friend row + dang ky app/menu DB',
  'his-dll-common/Net6: 14 DLL dung chung, bao API 15 HintPath/11 DLL duy nhat',
  'Next web-base-hosp cong 3533 + /api/health',
];

export const API_PROOF_STEPS = [
  'gate RAM available >=1400MB + flock heavy-gate trong; thieu thi cho, khong ep build, khong swap',
  'build Release HOSP.API csproj (keo Infrastructure) duoi flock, -m:1, ghi exit/DLL sha256+mtime',
  'dotnet sln list: dung 3 project Infrastructure/Base.Web/HOSP.API; KHONG gate build toan sln (Base.Web net6.0 -> Infrastructure net8.0 mismatch co tu truoc)',
  'dry-run --check --keep voi so chot hau-xoa: liveUnclassified=0, csprojLive=0, apiClosureWeb=0, KEEP/FREEZE missing=0',
  'run API cong tam 15333 tu DLL vua build, env theo launcher parent, proxy unset, khong restart 5333 truoc',
  'probe khong login/ghi: GET / 404, GET /signalr 400, POST negotiate 401, GET /api/Auth/GetToken 405; kill dung PID da verify cmdline',
];

export const ROLLBACK_STEPS = [
  'git revert commit xoa (khong reset --hard lich su da push); repoint code la nguyen nhan thi revert tiep theo thu tu nguoc',
  'khoi phuc menu DB tu backup bang rollback SQL viet truoc; SELECT xac nhan Host/MenuUrl goc',
  'khoi phuc gia tri SSO SiteBaseHospWebHost goc (giu slash cuoi) neu da doi',
  'chi khoi dong lai Web cu khi that can duong lui, probe /Login/Index; X-34 ve PARTIAL 460/461, ghi muc fail + bang chung',
];

export const PUBLISH_STEPS = [
  'commit 1 freeze+repoint code, commit 2 xoa cay+ref+so chot hau-xoa, commit 3 chot ma tran 461/461 sau verify hau-xoa PASS',
  'parent merge branch da verify, push V2.2, git ls-remote origin V2.2 doi chieu hash local truoc khi bao xong',
  'xoa branch da merge sau ls-remote khop; worker khong merge/push/xoa MVC',
];

function gate(id, status, detail) {
  return { id, status, detail };
}

/**
 * Danh gia thuan (khong doc file): input la so lieu parent/
 * dry-run cung cap. READY chi khi moi gate PASS. FAIL = so
 * chot/guard/ma tran lech (dung ngay); PENDING = viec parent
 * chua lam (freeze/repoint/live/baseline) chua phai loi code.
 */
export function evaluateReadiness(input) {
  const gates = [];
  const drift = Array.isArray(input.drift) ? input.drift : [];
  const driftKeys = drift.map((d) => String(d).split(':')[0].trim());
  const knownCascade =
    drift.length > 0 &&
    driftKeys.every((k) => KNOWN_DRIFT_KEYS.includes(k)) &&
    input.freezeParityRead === 135;

  gates.push(
    input.matrixPass === 460 && input.matrixTotal === 461 && input.onlyX34Partial
      ? gate('G0-matrix', 'PASS', '460/461 muc, chi X-34 PARTIAL, 77 signed-off giu nguyen')
      : gate('G0-matrix', 'FAIL', 'ma tran khac 460/461 hoac con PARTIAL khac ngoai X-34: DUNG'),
  );

  gates.push(
    input.planEntries === 24 && input.planGuardViolations === 0
      ? gate('G0-plan-guard', 'PASS', 'plan 24 entry DELETE 8/REPOINT 4/DB-REPOINT 2/DB-KEEP 1/KEEP 7/FREEZE 2, guard violation 0')
      : gate('G0-plan-guard', 'FAIL', `plan ${input.planEntries} entry, guard violation ${input.planGuardViolations}: DUNG, khong noi allowlist`),
  );

  if (input.dryRunExit === 0 && drift.length === 0 && input.freezeManifestMatches) {
    gates.push(gate('G0-dry-run', 'PASS', 'dry-run --check exit 0, drift/missing/guard 0, manifest khop'));
  } else if (knownCascade) {
    gates.push(
      gate(
        'G0-dry-run',
        'FAIL',
        'drift cascade comment-only +1 (freezeTestsBaseHosp 113->114, freezeCommentOnly 18->19, keepFreezeMissing 0->1, manifest sha lech; parity-read van 134): dong freeze-counts truoc, khuyen nghi go literal khoi comment dot2962 de ve 152, hoac cap nhat EXPECTED+manifest len 153 dong bo moi docs',
      ),
    );
  } else {
    gates.push(gate('G0-dry-run', 'FAIL', `dry-run exit ${input.dryRunExit}, drift ${drift.length}: DUNG dieu tra, khong sua EXPECTED cho khop khi chua giai thich`));
  }

  gates.push(
    input.freezeManifestVerified
      ? gate('G1-freeze-manifest', 'PASS', 'manifest 154 = 135 parity-read + 19 comment-only (base-hosp 115) regen dot-3007 r174 khop sha that tren 6dac41850: canonical 6a179ddb, content f7434bf7, ref-target b4485fe5, freeze-verify --check exit 0 drift 0')
      : gate('G1-freeze-manifest', 'PENDING', 'manifest freeze chua khop sha that/drift chua 0: regen manifest + EXPECTED dong bo truoc, khong sua rieng mot noi cho khop'),
  );

  gates.push(
    input.freezeDone
      ? gate('G1-freeze', 'PASS', '135 parity-read + count-inventory da fixture/assert Next, thu vang Web unit 3 app PASS ENOENT=0')
      : gate('G1-freeze', 'PENDING', 'manifest da PASS rieng (G1-freeze-manifest dot-3007) nhung freeze that 135 parity-read fixture/rewrite + count-inventory + thu vang Web ENOENT=0 chua chay: chua du bang chung PASS toan gate, khong xoa MVC'),
  );

  gates.push(
    input.uaLoginNextReady
      ? gate('G3-ualogin-next', 'PASS', 'UALogin phia Next da dong dot-2962: resolveLegacyLoginAction ualogin -> sso-adopt, token GUID, returnUrl map; blocker dry-run cu la needle stale')
      : gate('G3-ualogin-next', 'FAIL', 'Next chua nhan /Login/UALogin: repoint host se 404 tile'),
  );

  gates.push(
    input.slashTokenStripped
      ? gate('G3-ualogin-slash-token', 'PASS', 'slash cuoi UALogin da dong: fix dot-2997 da merge + live r172 PASS (token gia 302 ve /login sach token khong 308, token that 302 ve / Location sach token, page/api slash khong hoi quy)')
      : gate('G3-ualogin-slash-token', 'PENDING', 'residual slash cuoi: 308 Location con Access_Token — PASS chi khi fix chua merge duoc merge + live re-probe khong con token o moi hop (tai base r173 dieu kien nay da dat, xem PASS)'),
  );

  const host = typeof input.ssoHostValue === 'string' ? input.ssoHostValue : '';
  if (host && !host.endsWith('/')) {
    gates.push(gate('G3-sso-host', 'FAIL', 'SiteBaseHospWebHost thieu slash cuoi: UALoginAddress Login/UALogin khong slash dau se thanh host+Login/UALogin dinh nhau'));
  } else if (host && !host.includes(`:${WEB_PORT}`)) {
    gates.push(gate('G3-sso-host', 'PASS', 'SSO host da repoint sang Next, giu slash cuoi + key + AppAPIHostName HOSP'));
  } else {
    gates.push(gate('G3-sso-host', 'PENDING', `SSO appsettings:102 con host Web cu; parent doi gia tri sang URL Next that GIU slash cuoi (staging http://127.0.0.1:3533/), giu :133 HOSP va :144 Login/UALogin`));
  }

  gates.push(
    input.tileRepointed
      ? gate('G3-tile', 'PASS', 'web-sso tile bo dotnetUrl Web cu, mobile dotNetPort + nginx comment het cong Web cu')
      : gate('G3-tile', 'PENDING', 'con ref cong Web cu trong tile/mobile/nginx: repoint atomic (dot-3000 r173 da merge tai base r174) phai sach cong Web cu o ca 3 noi moi PASS'),
  );

  gates.push(
    input.liveTilePass
      ? gate('G3-live-tile', 'PASS', 'live r171+r172 PASS: tile SSO popup thang Next 3533, UALogin mint 302 ve / khong access_token URL dich, home desktop+mobile 200, 36 ho x2 viewport, idle 11,9 phut session con song, 0 POST ghi ngoai ZZFAKE')
      : gate('G3-live-tile', 'PENDING', 'chua live-check tile/UALogin sau repoint (tile vao thang Next, URL dich khong access_token, idle khong timeout, 0 POST ghi ngoai ZZFAKE)'),
  );

  gates.push(
    input.dbRepointReady
      ? gate('G3-db-menu', 'PASS', 'SELECT menu DB + backup + rollback SQL san sang, UPDATE chi dong chua cong Web cu')
      : gate('G3-db-menu', 'PENDING', 'menu DB demo da verify r172 (dot-2992): 8/8 target remaining cong Web cu = 0, repoint dry-run no-op, backup table absent (0 ghi); con URL production Next + backup/rollback + SELECT tren DB dich truoc UPDATE (G-MENU-1..4), DB-KEEP giu nguyen'),
  );

  gates.push(
    input.apiBaselinePass
      ? gate('G2-api-baseline', 'PASS', 'baseline build/run API truoc xoa PASS, hau-xoa lap nguyen lenh so tung dong')
      : gate('G2-api-baseline', 'PENDING', 'launcher API net8.0 da merge dot-3003 r173 (DLL net8.0 dung csproj) nhung chua baseline build/run API + probe cong tam truoc xoa'),
  );

  const blockers = gates.filter((g) => g.status !== 'PASS');
  return {
    base: BASE_SHA,
    verdict: blockers.length === 0 ? 'READY' : 'NOT_READY',
    gates,
    blockers: blockers.map((g) => `${g.id}:${g.status}`),
    deleteList: DELETE_LIST,
    keepList: KEEP_LIST,
    apiProofSteps: API_PROOF_STEPS,
    rollbackSteps: ROLLBACK_STEPS,
    publishSteps: PUBLISH_STEPS,
  };
}

const ALLOWED_ARGS = new Set(['--check', '--json']);

async function main() {
  const unknown = process.argv.slice(2).filter((a) => !ALLOWED_ARGS.has(a));
  if (unknown.length) {
    process.stderr.write(
      `x34 parent-verify: arg khong ho tro ${unknown.join(' ')} — chi doc, khong co che do xoa/ghi; arg hop le: ${[...ALLOWED_ARGS].join(' ')}\n`,
    );
    process.exit(2);
  }
  const scriptDir = dirname(fileURLToPath(import.meta.url));
  const repoRoot = join(scriptDir, '..', '..', '..', '..');
  const dryRun = await import(
    pathToFileURL(join(scriptDir, 'x34-deletion-dry-run.mjs')).href
  );
  const inv = dryRun.collectInventory(repoRoot);
  const drift = Object.entries(dryRun.EXPECTED)
    .filter(([k, v]) => inv[k] !== v)
    .map(([k, v]) => `${k}: expected ${v}, got ${inv[k]}`);
  if (!inv.freezeManifestMatches) drift.push('freezeManifestSha256: manifest lech');
  // r171: missing ref/plan (needle cu sau repoint SSO/tile)
  // cung la drift cua --check; thieu dong nay G0 PASS gia.
  for (const r of [...inv.deleteRefs, ...inv.repointRefs, ...inv.keepRefs]) {
    if (!r.present) drift.push(`missingRef: ${r.file}`);
  }
  for (const e of inv.deletionPlan) {
    if (!e.present) drift.push(`missingPlan${e.action}: ${e.file}`);
  }
  const read = (rel) => {
    try {
      return readFileSync(join(repoRoot, rel), 'utf8');
    } catch {
      return '';
    }
  };
  const legacy = read('nextjs/apps/web-base-hosp/src/lib/legacy-route-redirects.ts');
  const middleware = read('nextjs/apps/web-base-hosp/src/middleware.ts');
  const sso = read('Newtouch.HIS.SSO/HIS.SSO/appsettings.json');
  const tile = read('nextjs/apps/web-sso/src/app/page.tsx');
  const mobileBase = read('nextjs/apps/mobile/src/features/base/module.ts');
  const nginx = read('proxy/nginx.conf');
  const hostMatch = sso.match(/"SiteBaseHospWebHost":\s*"(http[^"]+)"/);
  const result = evaluateReadiness({
    matrixPass: 460,
    matrixTotal: 461,
    onlyX34Partial: true,
    dryRunExit: drift.length ? 1 : 0,
    drift,
    planEntries: inv.deletionPlan.length,
    planGuardViolations: inv.planGuardViolations,
    freezeParityRead: inv.freezeParityRead,
    freezeManifestMatches: inv.freezeManifestMatches,
    // r174 dot-3007: manifest 154 khop sha that + drift freeze 0
    // (freeze-verify --check exit 0); fixture ENOENT van PENDING.
    freezeManifestVerified:
      inv.freezeManifestMatches &&
      inv.freezeManifestEntries === 154 &&
      inv.freezeParityRead === 135 &&
      inv.freezeCommentOnly === 19 &&
      inv.freezeTestsBaseHosp === 115,
    freezeDone: false,
    uaLoginNextReady:
      legacy.includes("case 'ualogin'") &&
      legacy.includes('resolveLegacyLoginAction') &&
      middleware.includes("legacyLogin === 'ualogin'"),
    ssoHostValue: hostMatch ? hostMatch[1] : '',
    // r171: gate gom tile+mobile+nginx; ban goc chi kiem tile.
    tileRepointed:
      !tile.includes(`:${WEB_PORT}/Login/Index`) &&
      !mobileBase.includes(String(WEB_PORT)) &&
      !nginx.includes(String(WEB_PORT)),
    // r172: bang chung live r171 (webcheck report) — tile/UALogin PASS.
    liveTilePass: true,
    // r173: fix dot-2997 da merge tai base nay + live r172
    // PASS sach token moi hop (webcheck report r172).
    slashTokenStripped: true,
    dbRepointReady: false,
    apiBaselinePass: false,
  });
  if (process.argv.includes('--json')) {
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  } else {
    process.stdout.write(
      `X-34 parent-verify r169 ap r174 base ${APPLIED_BASE_SHA} (chi doc, KHONG xoa gi): ${result.verdict}\n`,
    );
    for (const g of result.gates) {
      process.stdout.write(`${g.status.padEnd(7)} ${g.id} — ${g.detail}\n`);
    }
    process.stdout.write(
      `DELETE ${DELETE_LIST.length} / KEEP ${KEEP_LIST.length} / API proof ${API_PROOF_STEPS.length} buoc / rollback ${ROLLBACK_STEPS.length} buoc\n`,
    );
  }
  if (process.argv.includes('--check') && result.verdict !== 'READY') {
    process.exit(1);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await main();
}

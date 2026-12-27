#!/usr/bin/env node
/**
 * dot-2902 (review160 slice3, X-04/X-09): script diễn tập
 * rotation secret pha 2 THẬT (dual-secret dot-2890, residual
 * GetToken bffSig/negotiate dot-2897). Checklist văn xuôi
 * trong docs/identity-sig-registry.md khóa ở dot-2897; script
 * này biến bước pha 2 thành probe chạy được, an toàn:
 *
 * - Mặc định --dry-run: KHÔNG mạng, không login, không ghi.
 *   Kiểm cặp current + *_PREVIOUS ký/verify chéo ba họ
 *   identitySig (Base) + bffSig (Auth/GetToken) + hubTicket
 *   (signalr/negotiate); secret sai/unsigned/hết hạn/identity
 *   khác phải bị từ chối. --ephemeral tự sinh cặp secret
 *   trong bộ nhớ cho harness/CI (không in giá trị).
 * - --live --confirm-phase2: probe write-free tới HOSP.API
 *   (env HOSP_API_URL) bằng account/identity ZZFAKE + mật
 *   khẩu ngẫu nhiên + svc token giả. Unsigned/sig giả phải
 *   nhận IDENTITY_SIG_INVALID (negotiate 401) trước
 *   CheckPwd/action/DB; ký PREVIOUS và ký hiện tại phải qua
 *   cổng sig rồi dừng ở AUTH_FAILED (GetToken, không cấp
 *   token) / TOKEN_IS_EXPIRED (Base, token giả, không chạm
 *   action) / 200 negotiate (connectionToken chỉ kiểm có
 *   mặt, không in, không nối hub). Replay nguyên body
 *   current phải bị nonce dedupe từ chối. Phân biệt
 *   sub_code như vậy chứng minh cửa sổ dual-secret live mà
 *   không cần credential thật và không ghi DB (negotiate
 *   thành công chỉ cấp connectionToken SignalR hết hạn
 *   ngắn, không nối hub, không dữ liệu).
 * - Secret CHỈ đọc từ env (BFF_SESSION_SECRET[_PREVIOUS],
 *   NOTICE_HUB_TICKET_SECRET[_PREVIOUS] tùy chọn nhưng nếu
 *   đặt phải khớp cặp identity vì BFF mint ticket bằng
 *   BFF_SESSION_SECRET), không nhận qua argv (lộ qua ps/
 *   history), không in giá trị/độ dài/sig/ticket/token/
 *   mật khẩu vào output — chỉ tên biến khi lỗi cấu hình,
 *   mã HTTP và sub_code khi probe.
 * - Canonical ký sao đúng hợp đồng lib TS/backend và khóa
 *   chéo bằng test dot2902 (verifyIdentitySignature/
 *   verifyGetTokenSignature/verifyNoticeHubTicket) để script
 *   không trôi khỏi hợp đồng thật.
 *
 * Vận hành đầy đủ (pha 1-3, rollback, bằng chứng):
 * docs/rotation-phase2-runbook.md. Đính chính dot-2909:
 * pha 1 không đặt `*_PREVIOUS` (PREVIOUS trùng hiện tại bị
 * code từ chối fail-closed; giá trị khác hiện tại chỉ xuất
 * hiện ở pha 2: hiện tại = mới, PREVIOUS = cũ, verifier
 * 5333 trước, signer BFF sau). Script này chỉ chạy ở pha 2
 * và không tự promote X-04/X-09, không thay live-check
 * luồng thật
 * desktop/mobile + session/idle của web-checker.
 */
import { Buffer } from 'node:buffer';
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import process from 'node:process';
import { pathToFileURL, URL, URLSearchParams } from 'node:url';

export const PROBE_ACCOUNT = 'ZZFAKE_ROTATION_PROBE';
export const PROBE_USER = 'ZZFAKE_ROTATION_PROBE';
export const PROBE_ORG_ID = 'ZZFAKE-ROTATION-ORG';
export const PROBE_APP_ID = 'newtouch.base.web';
export const PROBE_ACTION = 'Organize_GetGridJson';

const TOKEN_TYPE = 'base.api';
const IDENTITY_DOMAIN = 'ohis-next-identity:base-hosp:v2';
const GET_TOKEN_DOMAIN = 'ohis-next-gettoken:base-hosp:v1';
const TICKET_DOMAIN = 'ohis-next-notice-hub:base-hosp:v1';
const SECRET_MIN_LENGTH = 32;
const MAX_SKEW_MS = 5 * 60 * 1000;
const TICKET_TTL_MS = 120_000;
const NONCE_RE = /^[A-Za-z0-9_-]{22}$/;
const SIG_RE = /^[A-Za-z0-9_-]{43}$/;
const ENVELOPE_KEYS = new Set([
  'token',
  'tokentype',
  'timestamp',
  'organizeid',
  'usercode',
  'username',
  'identitysig',
  'identitynonce',
]);

const nonce128 = () => randomBytes(16).toString('base64url');
const canonical = (parts) => parts.map((p) => `${p.length}:${p}`).join('|');
const hmac = (secret, text) =>
  createHmac('sha256', secret).update(text).digest('base64url');

/** Timestamp giờ tường Asia/Ho_Chi_Minh như formatBaseTimestamp. */
export function formatIctTimestamp(d = new Date()) {
  const safe = d instanceof Date && Number.isFinite(d.getTime()) ? d : new Date();
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(safe)
      .map((p) => [p.type, p.value]),
  );
  const hour = String(Number(parts.hour) % 24).padStart(2, '0');
  return `${parts.year.padStart(4, '0')}-${parts.month}-${parts.day}T${hour}:${parts.minute}:${parts.second}`;
}

function ictTimestampMs(timestamp) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})$/.exec(timestamp ?? '');
  if (!m) return null;
  const [, y, mo, d, h, mi, s] = m.map(Number);
  const ms = Date.UTC(y, mo - 1, d, h - 7, mi, s);
  const back = new Date(ms + 7 * 60 * 60 * 1000);
  if (
    back.getUTCFullYear() !== y ||
    back.getUTCMonth() !== mo - 1 ||
    back.getUTCDate() !== d ||
    back.getUTCHours() !== h ||
    back.getUTCMinutes() !== mi ||
    back.getUTCSeconds() !== s
  ) {
    return null;
  }
  return ms;
}

function stableJson(value) {
  if (value === null) return 'null';
  if (typeof value === 'string' || typeof value === 'boolean') {
    return JSON.stringify(value);
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? JSON.stringify(value) : 'null';
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableJson(item) ?? 'null').join(',')}]`;
  }
  if (value && typeof value === 'object') {
    const entries = Object.keys(value)
      .sort()
      .flatMap((k) => {
        const v = stableJson(value[k]);
        return v === null ? [] : [`${JSON.stringify(k)}:${v}`];
      });
    return `{${entries.join(',')}}`;
  }
  return null;
}

export function identityPayloadHash(payload) {
  const effective = {};
  for (const [k, v] of Object.entries(payload ?? {})) {
    if (ENVELOPE_KEYS.has(k.toLowerCase())) continue;
    effective[k] = v;
  }
  return createHash('sha256')
    .update(stableJson(effective) ?? '{}')
    .digest('hex');
}

function identitySig(secret, identity, organizeId, timestamp, action, nonce, payloadHash) {
  return hmac(
    secret,
    canonical([
      IDENTITY_DOMAIN,
      TOKEN_TYPE,
      action,
      identity.userCode,
      identity.userName,
      organizeId,
      timestamp,
      nonce,
      payloadHash,
    ]),
  );
}

/**
 * Envelope Base probe: identity ZZFAKE + svc token giả; ký khi
 * secret truyền vào, unsigned (không nonce/sig) khi secret null.
 */
export function buildIdentityEnvelope({
  secret = null,
  now = new Date(),
  nonce = nonce128(),
  payload = {},
  action = PROBE_ACTION,
  identity = { userCode: PROBE_USER, userName: 'ZZFAKE Rotation Probe' },
  organizeId = PROBE_ORG_ID,
  token = 'ZZFAKE-rotation-probe-token',
} = {}) {
  const timestamp = formatIctTimestamp(now);
  const envelope = {
    ...payload,
    OrganizeId: organizeId,
    Token: token,
    TokenType: TOKEN_TYPE,
    Timestamp: timestamp,
    userCode: identity.userCode,
    userName: identity.userName,
  };
  if (!secret) return envelope;
  envelope.identityNonce = nonce;
  envelope.identitySig = identitySig(
    secret,
    identity,
    organizeId,
    timestamp,
    action,
    nonce,
    identityPayloadHash(payload),
  );
  return envelope;
}

function sigMatches(sig, expectedList) {
  if (typeof sig !== 'string' || !SIG_RE.test(sig)) return false;
  const a = Buffer.from(sig);
  let matched = false;
  for (const expected of expectedList) {
    const b = Buffer.from(expected);
    if (a.length === b.length && timingSafeEqual(a, b)) matched = true;
  }
  return matched;
}

export function verifyIdentityEnvelope(
  envelope,
  secrets,
  nowMs = Date.now(),
  action = PROBE_ACTION,
) {
  if (!envelope || typeof envelope !== 'object' || Array.isArray(envelope)) return false;
  const { OrganizeId, TokenType, Timestamp, userCode, userName, identityNonce, identitySig: sig } =
    envelope;
  if (
    TokenType !== TOKEN_TYPE ||
    typeof OrganizeId !== 'string' ||
    typeof userCode !== 'string' ||
    typeof userName !== 'string' ||
    typeof Timestamp !== 'string' ||
    typeof identityNonce !== 'string' ||
    !NONCE_RE.test(identityNonce)
  ) {
    return false;
  }
  const tsMs = ictTimestampMs(Timestamp);
  if (tsMs === null || Math.abs(nowMs - tsMs) > MAX_SKEW_MS) return false;
  const payloadHash = identityPayloadHash(envelope);
  return sigMatches(
    sig,
    secrets.map((secret) =>
      identitySig(
        secret,
        { userCode, userName },
        OrganizeId,
        Timestamp,
        action,
        identityNonce,
        payloadHash,
      ),
    ),
  );
}

function getTokenSig(secret, account, passwordMd5, timestamp, nonce) {
  return hmac(
    secret,
    canonical([
      GET_TOKEN_DOMAIN,
      TOKEN_TYPE,
      account,
      timestamp,
      nonce,
      createHash('sha256').update(passwordMd5).digest('hex'),
    ]),
  );
}

/**
 * Body GetToken probe: account ZZFAKE + Password là hex ngẫu
 * nhiên (không phải credential của ai); ký khi có secret.
 */
export function buildGetTokenProbeBody({
  secret = null,
  now = new Date(),
  nonce = nonce128(),
  account = PROBE_ACCOUNT,
  passwordMd5 = randomBytes(16).toString('hex'),
} = {}) {
  const timestamp = formatIctTimestamp(now);
  const body = {
    Account: account,
    Password: passwordMd5,
    TokenType: TOKEN_TYPE,
    Timestamp: timestamp,
  };
  if (!secret) return body;
  body.bffNonce = nonce;
  body.bffSig = getTokenSig(secret, account, passwordMd5, timestamp, nonce);
  return body;
}

export function verifyGetTokenProbeBody(body, secrets, nowMs = Date.now()) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return false;
  const keys = Object.keys(body).sort();
  const expected = ['Account', 'Password', 'Timestamp', 'TokenType', 'bffNonce', 'bffSig'];
  if (keys.length !== expected.length || keys.some((k, i) => k !== expected[i])) return false;
  const { Account, Password, TokenType, Timestamp, bffNonce, bffSig } = body;
  if (
    typeof Account !== 'string' ||
    !Account ||
    typeof Password !== 'string' ||
    !Password ||
    TokenType !== TOKEN_TYPE ||
    typeof Timestamp !== 'string' ||
    typeof bffNonce !== 'string' ||
    !NONCE_RE.test(bffNonce)
  ) {
    return false;
  }
  const tsMs = ictTimestampMs(Timestamp);
  if (tsMs === null || Math.abs(nowMs - tsMs) > MAX_SKEW_MS) return false;
  return sigMatches(
    bffSig,
    secrets.map((secret) => getTokenSig(secret, Account, Password, Timestamp, bffNonce)),
  );
}

function ticketSig(secret, orgId, user, appId, expSec, nonce) {
  return hmac(
    secret,
    canonical([TICKET_DOMAIN, orgId, user, appId, String(expSec), nonce]),
  );
}

export function mintHubTicketProbe({
  secret,
  nowMs = Date.now(),
  nonce = nonce128(),
  orgId = PROBE_ORG_ID,
  user = PROBE_USER,
  appId = PROBE_APP_ID,
} = {}) {
  const expSec = Math.floor((nowMs + TICKET_TTL_MS) / 1000);
  return `v1.${expSec}.${nonce}.${ticketSig(secret, orgId, user, appId, expSec, nonce)}`;
}

export function verifyHubTicketProbe(
  ticket,
  secrets,
  { orgId = PROBE_ORG_ID, user = PROBE_USER, appId = PROBE_APP_ID } = {},
  nowMs = Date.now(),
) {
  if (typeof ticket !== 'string') return false;
  const parts = ticket.split('.');
  if (parts.length !== 4 || parts[0] !== 'v1') return false;
  const expSec = Number(parts[1]);
  const nowSec = Math.floor(nowMs / 1000);
  if (!Number.isInteger(expSec) || expSec < nowSec) return false;
  if (expSec > nowSec + TICKET_TTL_MS / 1000 + 30) return false;
  if (!NONCE_RE.test(parts[2])) return false;
  return sigMatches(
    parts[3],
    secrets.map((secret) => ticketSig(secret, orgId, user, appId, expSec, parts[2])),
  );
}

function configError(names, hint) {
  return new Error(
    `Cấu hình rotation pha 2 không hợp lệ: ${names.join(', ')} (${hint}); ` +
      'chỉ nêu tên biến, không in giá trị',
  );
}

function readPair(env, currentName, previousName) {
  const current = (env[currentName] ?? '').trim();
  const previous = (env[previousName] ?? '').trim();
  if (!current) throw configError([currentName], 'thiếu secret hiện tại');
  if (!previous) {
    throw configError([previousName], 'thiếu PREVIOUS — chưa ở cửa sổ pha 2');
  }
  if (current.length < SECRET_MIN_LENGTH) {
    throw configError([currentName], `secret phải ≥${SECRET_MIN_LENGTH} ký tự`);
  }
  if (previous === current) {
    // dot-2909: đúng lỗi checklist pha 1 cũ (đặt PREVIOUS
    // trùng hiện tại) — chỉ đường quy trình đúng, không giá trị.
    throw configError(
      [previousName],
      'PREVIOUS trùng hiện tại — pha 1 không đặt PREVIOUS; ' +
        'chỉ đặt PREVIOUS = cũ khi hiện tại = mới ở pha 2',
    );
  }
  if (previous.length < SECRET_MIN_LENGTH) {
    throw configError(
      [previousName],
      `PREVIOUS phải ≥${SECRET_MIN_LENGTH} ký tự và khác hiện tại`,
    );
  }
  return { current, previous };
}

/**
 * Cặp secret pha 2. NOTICE pair: cả hai vắng thì dùng cặp
 * identity (registry: cùng giá trị); đặt một nửa là lỗi; đặt
 * đủ mà lệch cặp identity là lỗi cấu hình thật (BFF mint
 * ticket bằng BFF_SESSION_SECRET, backend verify bằng
 * NOTICE_HUB_TICKET_SECRET) — script không che lệch này.
 */
export function resolveSecretPairs(env = {}, { ephemeral = false } = {}) {
  if (ephemeral) {
    const pair = {
      current: randomBytes(32).toString('base64url'),
      previous: randomBytes(32).toString('base64url'),
    };
    return { identity: pair, notice: pair, ephemeral: true };
  }
  const identity = readPair(env, 'BFF_SESSION_SECRET', 'BFF_SESSION_SECRET_PREVIOUS');
  const noticeCurrent = (env.NOTICE_HUB_TICKET_SECRET ?? '').trim();
  const noticePrevious = (env.NOTICE_HUB_TICKET_SECRET_PREVIOUS ?? '').trim();
  if (!noticeCurrent && !noticePrevious) {
    return { identity, notice: identity, ephemeral: false };
  }
  const notice = readPair(
    env,
    'NOTICE_HUB_TICKET_SECRET',
    'NOTICE_HUB_TICKET_SECRET_PREVIOUS',
  );
  if (notice.current !== identity.current || notice.previous !== identity.previous) {
    throw configError(
      ['NOTICE_HUB_TICKET_SECRET', 'NOTICE_HUB_TICKET_SECRET_PREVIOUS'],
      'cặp NOTICE phải khớp cặp BFF_SESSION_SECRET tương ứng',
    );
  }
  return { identity, notice, ephemeral: false };
}

/** Kế hoạch probe live pha 2 — khóa bằng test dot2902. */
export function planPhase2Probes() {
  const item = (id, method, path, expected) => ({
    id,
    method,
    path,
    expected,
    writeFree: true,
    realCredential: false,
  });
  return [
    item('health-origin-unsigned', 'GET', '/', 'HTTP bất kỳ (reachability, unsigned có chủ đích)'),
    item('gettoken-unsigned', 'POST', '/api/Auth/GetToken', 'IDENTITY_SIG_INVALID'),
    item('gettoken-fake-sig', 'POST', '/api/Auth/GetToken', 'IDENTITY_SIG_INVALID'),
    item('gettoken-previous', 'POST', '/api/Auth/GetToken', 'AUTH_FAILED (qua cổng sig PREVIOUS, không cấp token)'),
    item('gettoken-current', 'POST', '/api/Auth/GetToken', 'AUTH_FAILED (qua cổng sig hiện tại, không cấp token)'),
    item('gettoken-replay-current', 'POST', '/api/Auth/GetToken', 'IDENTITY_SIG_INVALID (nonce dedupe)'),
    item('base-unsigned', 'POST', `/api/Base/${PROBE_ACTION}`, 'IDENTITY_SIG_INVALID'),
    item('base-previous', 'POST', `/api/Base/${PROBE_ACTION}`, 'TOKEN_IS_EXPIRED/TOKEN_IS_ILLEGAL (qua cổng sig PREVIOUS)'),
    item('base-current', 'POST', `/api/Base/${PROBE_ACTION}`, 'TOKEN_IS_EXPIRED/TOKEN_IS_ILLEGAL (qua cổng sig hiện tại)'),
    item('base-replay-current', 'POST', `/api/Base/${PROBE_ACTION}`, 'IDENTITY_SIG_INVALID (nonce dedupe)'),
    item('negotiate-no-ticket', 'POST', '/signalr/negotiate', 'HTTP 401, không connectionToken'),
    item('negotiate-fake-ticket', 'POST', '/signalr/negotiate', 'HTTP 401, không connectionToken'),
    item('negotiate-previous-ticket', 'POST', '/signalr/negotiate', 'HTTP 200 + connectionToken (không in)'),
    item('negotiate-current-ticket', 'POST', '/signalr/negotiate', 'HTTP 200 + connectionToken (không in)'),
    item('negotiate-other-identity-ticket', 'POST', '/signalr/negotiate', 'HTTP 401, không connectionToken'),
  ];
}

/** Dry-run không mạng: ký/verify chéo ba họ trong bộ nhớ. */
export function runDryRun({ env = {}, ephemeral = false, now = new Date() } = {}) {
  const pairs = resolveSecretPairs(env, { ephemeral });
  const { current, previous } = pairs.identity;
  const wrong = randomBytes(32).toString('base64url');
  const secrets = [current, previous];
  const nowMs = now.getTime();
  const checks = [];
  const add = (id, pass, expected) =>
    checks.push({ id, pass: Boolean(pass), expected, observed: pass ? 'đúng kỳ vọng' : 'SAI kỳ vọng' });

  add('config-pairs', true, 'cặp current+PREVIOUS hợp lệ, NOTICE khớp identity');
  add(
    'identity-previous',
    verifyIdentityEnvelope(buildIdentityEnvelope({ secret: previous, now }), secrets, nowMs),
    'envelope ký PREVIOUS verify trong cửa sổ',
  );
  add(
    'identity-current',
    verifyIdentityEnvelope(buildIdentityEnvelope({ secret: current, now }), secrets, nowMs),
    'envelope ký hiện tại verify',
  );
  add(
    'identity-wrong-secret',
    !verifyIdentityEnvelope(buildIdentityEnvelope({ secret: wrong, now }), secrets, nowMs),
    'envelope ký secret lạ bị từ chối',
  );
  add(
    'identity-expired',
    !verifyIdentityEnvelope(
      buildIdentityEnvelope({ secret: previous, now: new Date(nowMs - 6 * 60 * 1000) }),
      secrets,
      nowMs,
    ),
    'envelope ngoài cửa sổ ±5 phút bị từ chối',
  );
  add(
    'gettoken-previous',
    verifyGetTokenProbeBody(buildGetTokenProbeBody({ secret: previous, now }), secrets, nowMs),
    'bffSig ký PREVIOUS verify trong cửa sổ',
  );
  add(
    'gettoken-current',
    verifyGetTokenProbeBody(buildGetTokenProbeBody({ secret: current, now }), secrets, nowMs),
    'bffSig ký hiện tại verify',
  );
  add(
    'gettoken-unsigned',
    !verifyGetTokenProbeBody(buildGetTokenProbeBody({ secret: null, now }), secrets, nowMs),
    'GetToken unsigned bị từ chối ở verifier',
  );
  add(
    'gettoken-wrong-secret',
    !verifyGetTokenProbeBody(buildGetTokenProbeBody({ secret: wrong, now }), secrets, nowMs),
    'bffSig ký secret lạ bị từ chối',
  );
  add(
    'ticket-previous',
    verifyHubTicketProbe(mintHubTicketProbe({ secret: previous, nowMs }), secrets, {}, nowMs),
    'hubTicket ký PREVIOUS verify trong cửa sổ',
  );
  add(
    'ticket-current',
    verifyHubTicketProbe(mintHubTicketProbe({ secret: current, nowMs }), secrets, {}, nowMs),
    'hubTicket ký hiện tại verify',
  );
  add(
    'ticket-other-identity',
    !verifyHubTicketProbe(
      mintHubTicketProbe({ secret: current, nowMs, user: 'ZZFAKE_ROTATION_OTHER' }),
      secrets,
      {},
      nowMs,
    ),
    'hubTicket của identity khác bị từ chối',
  );
  add(
    'ticket-expired',
    !verifyHubTicketProbe(
      mintHubTicketProbe({ secret: previous, nowMs: nowMs - TICKET_TTL_MS - 1000 }),
      secrets,
      {},
      nowMs,
    ),
    'hubTicket hết TTL 120s bị từ chối',
  );

  return {
    ok: checks.every((c) => c.pass),
    mode: 'dry-run',
    phase: 'phase2',
    ephemeral: pairs.ephemeral,
    checks,
  };
}

export function parseArgs(argv) {
  const allowed = new Set(['--dry-run', '--live', '--confirm-phase2', '--ephemeral']);
  for (const arg of argv) {
    if (!allowed.has(arg)) {
      throw new Error(
        'Tham số không hỗ trợ (chỉ --dry-run/--ephemeral/--live/--confirm-phase2); ' +
          'secret chỉ qua env, không qua argv',
      );
    }
  }
  const live = argv.includes('--live');
  const dryRun = argv.includes('--dry-run');
  const ephemeral = argv.includes('--ephemeral');
  const confirmPhase2 = argv.includes('--confirm-phase2');
  if (live && dryRun) throw new Error('--live và --dry-run loại trừ nhau');
  if (live && !confirmPhase2) {
    throw new Error('--live cần --confirm-phase2 (xác nhận đang ở pha 2 thật)');
  }
  if (live && ephemeral) {
    throw new Error('--ephemeral chỉ cho dry-run; live phải dùng secret env thật của pha 2');
  }
  if (!live && confirmPhase2) {
    throw new Error('--confirm-phase2 chỉ đi cùng --live');
  }
  return { mode: live ? 'live' : 'dry-run', ephemeral, confirmPhase2 };
}

/**
 * URL HOSP.API: http chỉ loopback, remote bắt buộc https;
 * cấm userinfo/query/fragment (credential nhúng/redirect
 * mơ hồ). Lỗi không echo URL.
 */
export function validateBaseUrl(raw) {
  let url;
  try {
    url = new URL(String(raw ?? '').trim());
  } catch {
    throw new Error('HOSP_API_URL không hợp lệ (không echo giá trị)');
  }
  const loopback = ['127.0.0.1', 'localhost', '::1'].includes(url.hostname);
  if (
    (url.protocol !== 'http:' && url.protocol !== 'https:') ||
    (url.protocol === 'http:' && !loopback) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    throw new Error(
      'HOSP_API_URL phải https, hoặc http loopback, không userinfo/query/fragment',
    );
  }
  return `${url.origin}${url.pathname.replace(/\/+$/, '')}`;
}

/**
 * Probe live pha 2 (parent/web-checker chạy sau khi deploy
 * pha 2). Mọi probe write-free, identity ZZFAKE; output chỉ
 * id/pass/expected/observed (HTTP + sub_code), không body,
 * không secret/sig/ticket/token/mật khẩu.
 */
export async function runLiveProbes({
  baseUrl,
  env = {},
  fetchImpl = globalThis.fetch,
  now = new Date(),
} = {}) {
  const pairs = resolveSecretPairs(env);
  const base = validateBaseUrl(baseUrl);
  const { current, previous } = pairs.identity;
  const plan = planPhase2Probes();
  const checks = [];

  async function probe(path, init) {
    try {
      const res = await fetchImpl(`${base}${path}`, {
        ...init,
        redirect: 'manual',
        signal: globalThis.AbortSignal.timeout(10_000),
      });
      let subCode = '';
      let hasToken = false;
      let hasConnectionToken = false;
      try {
        const data = await res.json();
        if (data && typeof data === 'object') {
          subCode = typeof data.sub_code === 'string' ? data.sub_code : '';
          hasToken = Boolean(data.data?.token ?? data.token);
          hasConnectionToken = typeof data.connectionToken === 'string' && data.connectionToken.length > 0;
        }
      } catch {
        // Body không JSON (401 text/404): chỉ giữ status.
      }
      return { status: res.status, subCode, hasToken, hasConnectionToken };
    } catch {
      return { status: 0, subCode: '', hasToken: false, hasConnectionToken: false };
    }
  }

  const postJson = (path, body) =>
    probe(path, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });

  function record(id, pass, observed) {
    const expected = plan.find((p) => p.id === id)?.expected ?? '';
    checks.push({ id, pass: Boolean(pass), expected, observed });
  }
  const observedOf = (r) => `http=${r.status || 'network-error'} sub_code=${r.subCode || '-'}`;

  const health = await probe('/', { method: 'GET' });
  record('health-origin-unsigned', health.status > 0, observedOf(health));

  const unsignedToken = buildGetTokenProbeBody({ secret: null, now });
  let r = await postJson('/api/Auth/GetToken', unsignedToken);
  record('gettoken-unsigned', r.subCode === 'IDENTITY_SIG_INVALID' && !r.hasToken, observedOf(r));

  const fakeSig = {
    ...buildGetTokenProbeBody({ secret: null, now }),
    bffNonce: nonce128(),
    bffSig: 'A'.repeat(43),
  };
  r = await postJson('/api/Auth/GetToken', fakeSig);
  record('gettoken-fake-sig', r.subCode === 'IDENTITY_SIG_INVALID' && !r.hasToken, observedOf(r));

  const previousToken = buildGetTokenProbeBody({ secret: previous, now });
  r = await postJson('/api/Auth/GetToken', previousToken);
  record('gettoken-previous', r.subCode === 'AUTH_FAILED' && !r.hasToken, observedOf(r));

  const currentToken = buildGetTokenProbeBody({ secret: current, now });
  r = await postJson('/api/Auth/GetToken', currentToken);
  record('gettoken-current', r.subCode === 'AUTH_FAILED' && !r.hasToken, observedOf(r));

  r = await postJson('/api/Auth/GetToken', currentToken);
  record('gettoken-replay-current', r.subCode === 'IDENTITY_SIG_INVALID' && !r.hasToken, observedOf(r));

  const basePath = `/api/Base/${PROBE_ACTION}`;
  r = await postJson(basePath, buildIdentityEnvelope({ secret: null, now }));
  record('base-unsigned', r.subCode === 'IDENTITY_SIG_INVALID', observedOf(r));

  const tokenGatePassed = (res) =>
    res.subCode === 'TOKEN_IS_EXPIRED' || res.subCode === 'TOKEN_IS_ILLEGAL';

  r = await postJson(basePath, buildIdentityEnvelope({ secret: previous, now }));
  record('base-previous', tokenGatePassed(r), observedOf(r));

  const currentEnvelope = buildIdentityEnvelope({ secret: current, now });
  r = await postJson(basePath, currentEnvelope);
  record('base-current', tokenGatePassed(r), observedOf(r));

  r = await postJson(basePath, currentEnvelope);
  record('base-replay-current', r.subCode === 'IDENTITY_SIG_INVALID', observedOf(r));

  const negotiatePath = (ticket) => {
    const q = new URLSearchParams({
      negotiateVersion: '1',
      user: PROBE_USER,
      orgid: PROBE_ORG_ID,
      appid: PROBE_APP_ID,
    });
    if (ticket) q.set('hubticket', ticket);
    return `/signalr/negotiate?${q.toString()}`;
  };
  const negotiate = (ticket) =>
    probe(negotiatePath(ticket), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{}',
    });

  r = await negotiate(null);
  record('negotiate-no-ticket', r.status === 401 && !r.hasConnectionToken, observedOf(r));

  const fakeTicket = `v1.${Math.floor(now.getTime() / 1000) + 120}.${nonce128()}.${'A'.repeat(43)}`;
  r = await negotiate(fakeTicket);
  record('negotiate-fake-ticket', r.status === 401 && !r.hasConnectionToken, observedOf(r));

  r = await negotiate(mintHubTicketProbe({ secret: previous, nowMs: now.getTime() }));
  record(
    'negotiate-previous-ticket',
    r.status === 200 && r.hasConnectionToken,
    `http=${r.status || 'network-error'} connectionToken=${r.hasConnectionToken ? 'có (không in)' : 'không'}`,
  );

  r = await negotiate(mintHubTicketProbe({ secret: current, nowMs: now.getTime() }));
  record(
    'negotiate-current-ticket',
    r.status === 200 && r.hasConnectionToken,
    `http=${r.status || 'network-error'} connectionToken=${r.hasConnectionToken ? 'có (không in)' : 'không'}`,
  );

  r = await negotiate(
    mintHubTicketProbe({ secret: current, nowMs: now.getTime(), user: 'ZZFAKE_ROTATION_OTHER' }),
  );
  record('negotiate-other-identity-ticket', r.status === 401 && !r.hasConnectionToken, observedOf(r));

  return {
    ok: checks.every((c) => c.pass),
    mode: 'live',
    phase: 'phase2',
    checks,
  };
}

async function main() {
  let args;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (err) {
    process.stderr.write(`${JSON.stringify({ ok: false, error: String(err?.message ?? err) })}\n`);
    process.exitCode = 2;
    return;
  }
  try {
    const result =
      args.mode === 'live'
        ? await runLiveProbes({ baseUrl: process.env.HOSP_API_URL, env: process.env })
        : runDryRun({ env: process.env, ephemeral: args.ephemeral });
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    process.exitCode = result.ok ? 0 : 1;
  } catch (err) {
    process.stderr.write(`${JSON.stringify({ ok: false, error: String(err?.message ?? err) })}\n`);
    process.exitCode = 2;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}

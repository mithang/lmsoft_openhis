'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ContentLink } from '@/components/ContentLink';
import { LoadingState } from '@his-next/ui-web';
import { lockText, type UserRow } from '../UsersClient';
import {
  heldRolesOf, roleIdSetMatches, roleOptionsOf, type HeldRole, type RoleOption,
} from '@/lib/user-roles';

interface DetailResponse {
  ok?: boolean;
  data?: UserRow;
  error?: string;
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 max-w-full flex-col gap-0.5 border-b border-slate-100 py-2 last:border-0 sm:flex-row sm:gap-4">
      <dt className="w-48 max-w-full shrink-0 text-sm font-medium text-slate-600">{label}</dt>
      <dd className="min-w-0 break-words [overflow-wrap:anywhere] text-sm text-slate-900">
        {/* vòng 23 S3: "—" trần bị trình đọc đọc thành dấu gạch;
            mắt thấy gạch, trình đọc nghe rõ là trống như
            ManageBrowse/toàn văn. */}
        {value === '—' ? (
          <>
            <span aria-hidden="true">—</span>
            <span className="sr-only">Không có dữ liệu</span>
          </>
        ) : value}
      </dd>
    </div>
  );
}

function text(v: unknown): string {
  // dot-1865 (fix-forward verify dot-1860): giá trị toàn khoảng trắng
  // (cột char đệm hệ gốc) là trống như '' — hiện '—', giá trị thật giữ
  // nguyên văn kể cả đệm hai đầu, số 0 giữ '0'.
  // dot-2049: object/bool/số không hữu hạn không hiện thô
  // ('[object Object]'/'true'/'Infinity') như SsoAdminGrids dot-2047.
  if (v === null || v === undefined) return '—';
  // dot-2057: cột tên/mã/điểm/trạng thái mã hóa ở đây không có nhãn
  // bool/object — sai kiểu thành '—' như formatCellValue dùng chung,
  // không hiện JSON thô/Có-Không dưới nhãn không khớp.
  if (typeof v === 'boolean' || typeof v === 'object') return '—';
  if (typeof v === 'number' && !Number.isFinite(v)) return '—';
  if (typeof v === 'number' && !Number.isFinite(v)) return '—';
  if (typeof v === 'string' && /^[+-]?(Infinity|NaN)$/.test(v.trim())) return '—';
  return String(v).trim() === '' ? '—' : String(v);
}

/**
 * vòng 13 S2: languageType là MÃ ngôn ngữ của hệ thống gốc — 'en'
 * đã xác minh là Tiếng Anh (mẫu web-base-web/web-or), hiện mã thô
 * dưới nhãn 'Ngôn ngữ' là lệch nghĩa. Mã lạ giữ nguyên mã (chưa có
 * căn cứ dịch), rỗng/sai kiểu hiện '—' như text().
 */
export function languageTypeLabel(v: unknown): string {
  const code = typeof v === 'string' ? v.trim() : '';
  if (!code) return '—';
  if (code === 'en') return 'Tiếng Anh';
  return code;
}

/**
 * Chi tiết người dùng (dot-111 #120, MRQC — copy mẫu dot-56 #61): hồ sơ đầy đủ từ row thật qua
 * BFF GET /api/nguoi-dung/[account]. Mục Vai trò đọc thật qua GetRoleList (dot-2026);
 * vòng 18 S2 thêm gán/đổi vai trò (mục 35 UpdateUserRole + phần ghi mục 31)
 * qua BFF /api/nguoi-dung/[account]/vai-tro với xác nhận hai bước.
 * Session vẫn ghi rõ chưa có dữ liệu — KHÔNG bịa session.
 */
export function UserDetailClient({ account }: { account: string }) {
  const [row, setRow] = useState<UserRow | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  // MRQC r48 S3: trạng thái đang thử lại tải hồ sơ + ref chặn
  // gửi trùng, nút Thử lại và tiêu đề hồ sơ để trả focus khi
  // thử lại thành công thay vì rơi về body.
  const [loadRetrying, setLoadRetrying] = useState(false);
  const loadRetryingRef = useRef(false);
  const loadRetryRef = useRef<HTMLButtonElement>(null);
  const profileHeadingRef = useRef<HTMLHeadingElement>(null);
  const [roles, setRoles] = useState<HeldRole[] | null>(null);
  const [rolesError, setRolesError] = useState<string | null>(null);

  // dot-1629: lỗi tải có nút thử lại đúng tài khoản đang xem (trước đây
  // chỉ có đường quay lại danh sách); phản hồi muộn của tài khoản cũ
  // không ghi đè tài khoản mới.
  const seqRef = useRef(0);
  const load = useCallback(async (fromRetry = false) => {
    // MRQC r48 S3: thử lại không xóa lỗi lúc bắt đầu — khối lỗi
    // kèm nút Thử lại đang focus phải còn mounted suốt lúc thử
    // lại, chỉ xóa khi tải thành công (lỗi lại cập nhật tại
    // chỗ); tải đầu/đổi tài khoản vẫn xóa hồ sơ/lỗi cũ như trước.
    if (fromRetry && loadRetryingRef.current) return;
    const seq = ++seqRef.current;
    if (!fromRetry) {
      loadRetryingRef.current = false;
      setLoadRetrying(false);
      setRow(null);
      setLoadError(null);
    } else {
      loadRetryingRef.current = true;
      setLoadRetrying(true);
    }
    try {
      const r = await fetch(`/api/nguoi-dung/${encodeURIComponent(account)}`, {
        credentials: 'same-origin',
      });
      const body = (await r.json().catch(() => null)) as DetailResponse | null;
      // dot-2136: guard chặt như web-emr dot-2135 — ok:'false'/1 (truthy) không qua.
      if (!r.ok || body?.ok !== true || !body.data || typeof body.data !== 'object' || Array.isArray(body.data)) {
        throw new Error(
          typeof body?.error === 'string' && body.error.trim() ? body.error.trim() :
            (r.status === 401
              ? 'Phiên đăng nhập đã hết hạn — đăng nhập lại.'
              : r.status === 404
                ? `Không tìm thấy người dùng có tài khoản “${account}”.`
                : `Không tải được dữ liệu (HTTP ${r.status})`),
        );
      }
      if (seq !== seqRef.current) return;
      setRow(body.data);
      setLoadError(null);
      // MRQC r48 S3: thử lại thành công thì nút Thử lại biến mất
      // theo khối lỗi — focus vẫn ở nút đó thì chuyển tới tiêu
      // đề hồ sơ vừa tải; tải đầu không chuyển focus.
      if (fromRetry && document.activeElement === loadRetryRef.current)
        requestAnimationFrame(() => profileHeadingRef.current?.focus());
    } catch (e: unknown) {
      if (seq !== seqRef.current) return;
      setLoadError(friendlyErrorMessage(e, 'Không tải được dữ liệu'));
    } finally {
      if (seq === seqRef.current) {
        loadRetryingRef.current = false;
        setLoadRetrying(false);
      }
    }
  }, [account]);

  useEffect(() => {
    void load();
    return () => {
      seqRef.current += 1;
    };
  }, [load]);


  // dot-2026: vai trò đang giữ đọc thật (SsoAdmin GetRoleList gốc,
  // checkstate>0) qua BFF /api/sso-admin — chỉ đọc, không gán/bỏ tại đây.
  useEffect(() => {
    if (!row) return;
    const userId = (row.id ?? '').trim();
    if (!userId) {
      setRolesError('Hồ sơ không có mã người dùng nên chưa tra được vai trò.');
      return;
    }
    let cancelled = false;
    setRoles(null);
    setRolesError(null);
    fetch('/api/sso-admin', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ action: 'GetRoleList', targetUserId: userId }),
    })
      .then(async (r) => {
        const body = (await r.json().catch(() => null)) as { ok?: boolean; data?: unknown; count?: unknown; error?: string } | null;
        if (!r.ok || body?.ok !== true) throw new Error(typeof body?.error === 'string' && body.error.trim() ? body.error.trim() : `Không tải được vai trò (HTTP ${r.status})`);
        // BFF đã lọc checkstate>0 thành HeldRole[] + count (parseHeldRoles
        // phía server); dot-2160: data/count lệch shape → lỗi tường minh
        // qua heldRolesOf, không lọc/set trần thành [] giả ("chưa được
        // gán vai trò nào"); [] thật (count 0) giữ nguyên.
        const data = heldRolesOf(body.data, body.count);
        if (!data) throw new Error('Dữ liệu vai trò trả về không đúng định dạng');
        if (!cancelled) setRoles(data);
      })
      .catch((e: unknown) => {
        if (!cancelled) setRolesError(friendlyErrorMessage(e, 'Không tải được vai trò'));
      });
    return () => {
      cancelled = true;
    };
  }, [row]);

  return (
    <div
      className="min-w-0 max-w-full break-words [overflow-wrap:anywhere]"
      data-testid={loadError ? 'nguoi-dung-detail-error' : row === null ? 'nguoi-dung-detail-loading' : 'nguoi-dung-detail'}
    >
      {/* MRQC r48 S3: vùng status + khối lỗi luôn mounted (trống
          sr-only) — trước đây ErrorState/LoadingState chèn kèm
          nội dung nên không thông báo tin cậy, nút Thử lại tên
          trơ và bị tháo cùng khối lỗi khi bấm thử lại làm focus
          rơi về body. Nút Thử lại ngoài vùng sống, giữ mounted
          suốt lúc thử lại (mẫu ManageBrowse vòng 33). */}
      <p role="status" className="sr-only">
        {loadError
          ? loadRetrying
            ? 'Đang thử lại tải hồ sơ người dùng…'
            : ''
          : row === null
            ? 'Đang tải hồ sơ người dùng…'
            : `Đã tải hồ sơ người dùng ${account}`}
      </p>
      <div className={loadError ? 'flex flex-wrap items-center gap-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800' : 'sr-only'}>
        <span role="alert" className="min-w-0 break-words [overflow-wrap:anywhere]">{loadError ? `Không tải được hồ sơ người dùng: ${loadError}` : ''}</span>
        {loadError ? (
          <button
            type="button"
            ref={loadRetryRef}
            aria-label={`Thử lại tải hồ sơ người dùng ${account}`}
            aria-disabled={loadRetrying || undefined}
            aria-busy={loadRetrying || undefined}
            className={`min-h-[44px] min-w-[44px] max-w-full break-words [overflow-wrap:anywhere] rounded-md border border-red-300 px-3 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]${loadRetrying ? ' cursor-not-allowed opacity-50' : ''}`}
            onClick={() => { if (!loadRetrying) void load(true); }}
          >
            Thử lại
          </button>
        ) : null}
      </div>
      {loadError ? (
        <p className="mt-4">
          <ContentLink href="/nguoi-dung" className="inline-flex min-h-[44px] items-center text-sm font-medium text-[#003087] underline hover:text-[#00215C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]">
            <span aria-hidden="true">←</span> Quay lại danh sách người dùng
          </ContentLink>
        </p>
      ) : row === null ? (
        <LoadingState label="Đang tải hồ sơ người dùng…" />
      ) : (
        <>
          {/* MRQC r48 S3: mục hồ sơ có tiêu đề h2 như hai mục
              Vai trò/Phiên bên dưới, cũng là đích trả focus khi
              thử lại thành công. */}
          <h2 ref={profileHeadingRef} tabIndex={-1} className="text-lg font-semibold text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]">
            Hồ sơ người dùng<span className="sr-only"> {account}</span>
          </h2>
          <dl className="mt-1 min-w-0 max-w-full rounded-md border border-slate-200 bg-white px-4 py-2">
        <Field label="Tài khoản" value={text(row.account)} />
        <Field label="Tên nhân viên" value={text(row.name)} />
        <Field label="Mã nhân viên" value={text(row.gh)} />
        <Field
          label="Khoa"
          value={row.departmentName?.trim() ? (row.departmentCode?.trim() ? `${row.departmentName.trim()} (${row.departmentCode.trim()})` : row.departmentName.trim()) : text(row.departmentCode?.trim())}
        />
        <Field
          label="Tên tổ chức"
          value={row.organizeName?.trim() ? row.organizeName.trim() : '— (dữ liệu gốc trống — xem ghi chú ở trang danh sách)'}
        />
        <Field label="Ngôn ngữ" value={languageTypeLabel(row.languageType)} />
        {/* vòng 17 S2: khóa và trạng thái tài khoản (zt) tách hai
            dòng — trước đây zt gộp trong ngoặc dưới nhãn khóa và
            zt rỗng thì mất hẳn thông tin trạng thái tài khoản. */}
        <Field label="Trạng thái khóa" value={lockText(row.locked)} />
        <Field
          label="Trạng thái tài khoản"
          value={row.zt?.trim() ? (row.zt.trim() === '1' ? 'Đang dùng' : row.zt.trim() === '0' ? 'Ngừng dùng' : `Mã trạng thái ${row.zt.trim()}`) : '—'}
        />
      </dl>

      <section className="mt-6" aria-labelledby="roles-heading">
        <h2 id="roles-heading" className="text-lg font-semibold text-slate-900">
          Vai trò đang giữ
        </h2>
        <div className="mt-1 break-words rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700" data-testid="nguoi-dung-roles" aria-busy={(roles === null && !rolesError) || undefined}>
          {/* MRQC r44 S3: vùng alert/status luôn mounted (trống
              sr-only) — trước đây chèn kèm nội dung nên trình
              đọc màn hình không thông báo tin cậy; trạng thái
              trống đi qua vùng status để được thông báo khi
              tải xong. */}
          <span role="alert" className={rolesError ? undefined : 'sr-only'}>{rolesError ? `Chưa tải được vai trò: ${rolesError}` : ''}</span>
          {/* MRQC r48 S3: có vai trò thì status ghi số đã tải
              (sr-only) thay vì đổi sang trống — tải xong không
              còn nghe như im lặng. */}
          <span role="status" className={!rolesError && (roles === null || roles.length === 0) ? undefined : 'sr-only'}>{rolesError ? '' : roles === null ? 'Đang tải vai trò…' : roles.length === 0 ? 'Người dùng này chưa được gán vai trò nào trong tổ chức hiện tại.' : `Đã tải ${roles.length} vai trò đang giữ`}</span>
          {!rolesError && roles !== null && roles.length > 0 ? (
            <ul className="flex min-w-0 max-w-full flex-wrap gap-2">
              {roles.map((r) => (
                <li key={r.id} className="max-w-full break-words rounded-md border border-[#D0D7DE] bg-[#F0F4F5] px-3 py-1 text-sm font-medium text-[#003087] [overflow-wrap:anywhere]">
                  {r.name}
                  {r.code ? <span className="ml-1 font-normal text-[#003087]">({r.code})</span> : null}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </section>

      {/* Vòng 20 S2: key theo tài khoản để trạng thái gán vai trò
          của tài khoản cũ không sống sang tài khoản mới. */}
      <RoleAssignSection key={account} account={account} onSaved={setRoles} />

      <section className="mt-6" aria-labelledby="sessions-heading">
        <h2 id="sessions-heading" className="text-lg font-semibold text-slate-900">
          Phiên đang mở
        </h2>
        <p className="mt-1 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700" data-testid="nguoi-dung-sessions">
          Hệ thống gốc chưa cung cấp thông tin phiên đăng nhập.
        </p>
      </section>

      <p className="mt-6 text-sm text-slate-600">
        Nguồn: hồ sơ người dùng từ hệ thống gốc.
      </p>
      <p className="mt-4">
        <ContentLink
          href="/nguoi-dung"
          className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-4 text-sm font-medium text-slate-800 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"
        >
          <span aria-hidden="true">←</span> Quay lại danh sách người dùng
        </ContentLink>
      </p>
        </>
      )}
    </div>
  );
}

/**
 * Vòng 18 S2 (mục 35 + phần ghi mục 31): gán/đổi vai trò ngay trong
 * chi tiết người dùng. Danh sách vai trò của tổ chức + cờ đang giữ từ
 * GET /api/nguoi-dung/[account]/vai-tro; lưu theo hai bước — bấm
 * "Cập nhật vai trò" chỉ hiện tóm tắt thêm/gỡ để xác nhận, xác nhận
 * mới POST {roleIds, confirm:true}. Mẫu 3: trắng, một xanh #003087.
 * Vòng 20 S2: chống gửi trùng bằng ref đồng bộ (state saving chưa
 * kịp render khi bấm nhanh hai lần), phản hồi ghi muộn của tài
 * khoản cũ không onSaved/tải lại đè tài khoản mới, tập held trả về
 * phải khớp đúng tập đã gửi mới hiện thành công, và tải lại sau
 * ghi/lỗi đồng bộ cả mục "Vai trò đang giữ" với dữ liệu thật.
 */
function heldOf(options: readonly RoleOption[]): HeldRole[] {
  return options
    .filter((o) => o.held)
    .map(({ id, name, code }) => ({ id, name, code }));
}

function RoleAssignSection({
  account, onSaved,
}: {
  account: string;
  onSaved: (roles: HeldRole[]) => void;
}) {
  const [options, setOptions] = useState<RoleOption[] | null>(null);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [loadError, setLoadError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const seqRef = useRef(0);
  const savingRef = useRef(false);
  const accountRef = useRef(account);
  // vòng 23 S3: chuyển bước xác nhận/lưu tháo nút đang focus khỏi
  // DOM nên focus phải được trả tường minh — mở xác nhận tới tiêu
  // đề xác nhận, hủy về nút Cập nhật, lưu xong/lỗi về tiêu đề mục
  // (nơi thông báo kết quả hiện). pendingFocusRef chỉ đặt khi
  // người dùng chủ động chuyển bước, không cướp focus lúc tải.
  const headingRef = useRef<HTMLHeadingElement>(null);
  const confirmHeadingRef = useRef<HTMLHeadingElement>(null);
  const updateButtonRef = useRef<HTMLButtonElement>(null);
  // MRQC r44 S3: đích focus khi bấm Cập nhật mà chưa thay đổi
  // gì — checkbox vai trò đầu tiên trong danh sách.
  const listRef = useRef<HTMLUListElement>(null);
  const pendingFocusRef = useRef<'heading' | 'update' | null>(null);

  useEffect(() => {
    if (confirming) {
      confirmHeadingRef.current?.focus();
      return;
    }
    const pending = pendingFocusRef.current;
    if (!pending) return;
    pendingFocusRef.current = null;
    if (pending === 'heading') headingRef.current?.focus();
    else updateButtonRef.current?.focus();
  }, [confirming]);

  useEffect(() => {
    accountRef.current = account;
    return () => { accountRef.current = ''; };
  }, [account]);

  const load = useCallback(async (): Promise<RoleOption[] | null> => {
    const seq = ++seqRef.current;
    setOptions(null);
    setLoadError(null);
    setConfirming(false);
    try {
      const r = await fetch(`/api/nguoi-dung/${encodeURIComponent(account)}/vai-tro`, {
        credentials: 'same-origin',
      });
      const body = (await r.json().catch(() => null)) as { ok?: boolean; data?: unknown; count?: unknown; error?: string } | null;
      if (!r.ok || body?.ok !== true) {
        throw new Error(typeof body?.error === 'string' && body.error.trim() ? body.error.trim() : `Không tải được danh sách vai trò (HTTP ${r.status})`);
      }
      const data = roleOptionsOf(body.data, body.count);
      if (!data) throw new Error('Dữ liệu vai trò trả về không đúng định dạng');
      if (seq !== seqRef.current) return null;
      setOptions(data);
      setChecked(new Set(data.filter((o) => o.held).map((o) => o.id)));
      return data;
    } catch (e: unknown) {
      if (seq !== seqRef.current) return null;
      setLoadError(friendlyErrorMessage(e, 'Không tải được danh sách vai trò'));
      return null;
    }
  }, [account]);

  useEffect(() => {
    void load();
    return () => { seqRef.current += 1; };
  }, [load]);

  const added = (options ?? []).filter((o) => checked.has(o.id) && !o.held);
  const removed = (options ?? []).filter((o) => !checked.has(o.id) && o.held);
  const dirty = added.length > 0 || removed.length > 0;

  async function save() {
    // Vòng 19 S3: kèm baseHeldIds (tập held lúc tải) để BFF 409
    // không ghi nếu vai trò đã đổi trong lúc chờ xác nhận. Vòng 20
    // S2: ref đồng bộ chặn gửi trùng trước khi state kịp render,
    // và chỉ ghi khi đang ở bước xác nhận thứ hai.
    if (savingRef.current || saving || !options || !confirming) return;
    savingRef.current = true;
    // vòng 23 S3: khối xác nhận sắp bị tháo khi tải lại sau lưu —
    // hẹn trả focus về tiêu đề mục thay vì rơi về body.
    pendingFocusRef.current = 'heading';
    const saveAccount = account;
    const sentRoleIds = [...checked];
    setSaving(true);
    setError(null);
    setMsg(null);
    try {
      const r = await fetch(`/api/nguoi-dung/${encodeURIComponent(saveAccount)}/vai-tro`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({
          roleIds: sentRoleIds,
          confirm: true,
          baseHeldIds: options.filter((o) => o.held).map((o) => o.id),
        }),
      });
      const body = (await r.json().catch(() => null)) as { ok?: boolean; data?: unknown; count?: unknown; message?: string; error?: string } | null;
      // Tài khoản đã đổi/gỡ khỏi màn hình trong lúc chờ ghi: kết
      // quả của tài khoản cũ không được ghi đè màn hình mới.
      if (accountRef.current !== saveAccount) return;
      if (!r.ok || body?.ok !== true) {
        throw new Error(typeof body?.error === 'string' && body.error.trim() ? body.error.trim() : `Không cập nhật được vai trò (HTTP ${r.status})`);
      }
      const held = heldRolesOf(body.data, body.count);
      if (!held) throw new Error('Dữ liệu vai trò trả về không đúng định dạng');
      if (!roleIdSetMatches(held.map((r) => r.id), sentRoleIds)) {
        throw new Error('Đã gửi cập nhật nhưng vai trò trả về không khớp tập đã chọn, vui lòng tải lại để kiểm tra');
      }
      onSaved(held);
      setMsg(typeof body.message === 'string' && body.message.trim() ? body.message.trim() : 'Đã cập nhật vai trò người dùng');
      const fresh = await load();
      if (fresh && accountRef.current === saveAccount) onSaved(heldOf(fresh));
    } catch (e: unknown) {
      if (accountRef.current !== saveAccount) return;
      setError(friendlyErrorMessage(e, 'Không cập nhật được vai trò'));
      setConfirming(false);
      // Vòng 19 S3: tải lại danh sách sau lỗi lưu (gồm 409 tập gốc
      // đã đổi, hoặc ghi đã ăn nhưng phản hồi lỗi) để tập gốc và
      // lựa chọn khớp dữ liệu thật, không xác nhận lại trên tập cũ.
      // Vòng 20 S2: đồng bộ luôn mục "Vai trò đang giữ" từ lần tải
      // lại này, không để hai mục lệch nhau sau lỗi.
      const fresh = await load();
      if (fresh && accountRef.current === saveAccount) onSaved(heldOf(fresh));
    } finally {
      savingRef.current = false;
      if (accountRef.current === saveAccount) setSaving(false);
    }
  }

  // vòng 23 S3: aria-disabled thay disabled gốc để nút/checkbox
  // giữ chỗ trong thứ tự Tab và không làm rơi focus đang ở đó;
  // handler tự chặn khi chưa dùng được (mẫu vòng 12–17, 22).
  // vòng 33 S2: nút khóa aria-disabled không đổi màu hover như
  // nút dùng được, đủ đích chạm ngang và bẻ nhãn dài; gốc màn
  // bẻ chuỗi liền kế thừa xuống thông báo/chip/tóm tắt xác nhận.
  const btnPrimary = 'inline-flex min-h-[44px] min-w-[44px] max-w-full items-center justify-center break-words [overflow-wrap:anywhere] rounded-md bg-[#003087] px-4 text-sm font-medium text-white hover:bg-[#00215C] aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:hover:bg-[#003087] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]';
  const btnGhost = 'inline-flex min-h-[44px] min-w-[44px] max-w-full items-center justify-center break-words [overflow-wrap:anywhere] rounded-md border border-slate-300 bg-white px-4 text-sm font-medium text-slate-800 hover:bg-slate-100 aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]';

  function openConfirm() {
    if (saving) return;
    if (!dirty) {
      // MRQC r44 S3: nút aria-disabled vẫn bấm được nhưng trước
      // đây không phản hồi — chuyển focus về ô sai đầu tiên
      // (checkbox vai trò đầu tiên cần chọn/bỏ chọn), gợi ý
      // aria-describedby trên nút đã nói rõ lý do.
      listRef.current?.querySelector<HTMLInputElement>('input[type="checkbox"]')?.focus();
      return;
    }
    setError(null);
    setConfirming(true);
  }

  function cancelConfirm() {
    if (saving) return;
    pendingFocusRef.current = 'update';
    setConfirming(false);
  }

  function retryLoad() {
    // Nút Thử lại sắp bị tháo khi tải lại — đưa focus về tiêu đề
    // mục (luôn hiện diện) trước, không rơi về body.
    headingRef.current?.focus();
    void load();
  }

  return (
    <section className="mt-6" aria-labelledby="role-assign-heading">
      <h2 ref={headingRef} id="role-assign-heading" tabIndex={-1} className="text-lg font-semibold text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]">
        Gán vai trò<span className="sr-only"> cho tài khoản {account}</span>
      </h2>
      <div className="mt-1 rounded-md border border-slate-200 bg-white px-3 py-3" data-testid="nguoi-dung-role-assign" aria-busy={(saving || (options === null && !loadError)) || undefined}>
        {/* MRQC r44 S3: bốn vùng sống luôn mounted (trống
            sr-only) — trước đây thông báo/lỗi/đang tải chèn
            kèm nội dung nên trình đọc màn hình không thông
            báo tin cậy; trạng thái trống đi qua vùng status
            tải để được thông báo khi tải xong. Nút Thử lại
            nằm ngoài vùng alert, chỉ hiện khi có lỗi tải. */}
        <p role="status" className={msg ? 'mb-3 min-w-0 break-words [overflow-wrap:anywhere] rounded-md border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-800' : 'sr-only'} data-testid="role-assign-msg">{msg ?? ''}</p>
        <p role="alert" className={error ? 'mb-3 min-w-0 break-words [overflow-wrap:anywhere] rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-900' : 'sr-only'} data-testid="role-assign-error">{error ?? ''}</p>
        <p role="alert" className={loadError ? 'min-w-0 break-words [overflow-wrap:anywhere] text-sm text-slate-700' : 'sr-only'}>{loadError ? `Chưa tải được danh sách vai trò: ${loadError}` : ''}</p>
        {/* MRQC r48 S3: như vai trò đang giữ — có lựa chọn thì
            status ghi số đã tải (sr-only) thay vì sang trống. */}
        <p role="status" className={!loadError && (options === null || options.length === 0) ? 'text-sm text-slate-700' : 'sr-only'}>{loadError ? '' : options === null ? 'Đang tải danh sách vai trò…' : options.length === 0 ? 'Tổ chức hiện tại chưa có vai trò nào để gán.' : `Đã tải danh sách vai trò: ${options.length} vai trò để chọn`}</p>
        {loadError ? (
          <button type="button" className={`${btnGhost} mt-2`} aria-label={`Thử lại tải danh sách vai trò cho tài khoản ${account}`} onClick={retryLoad}>Thử lại</button>
        ) : options === null || options.length === 0 ? null : (
          <>
            <p className="text-sm text-slate-600">
              Chọn các vai trò người dùng sẽ giữ trong tổ chức hiện tại — đã chọn {checked.size}/{options.length}. Thay đổi có hiệu lực khi người dùng đăng nhập lại.
            </p>
            {/* MRQC r44 S3: số đã chọn chỉ hiện bằng mắt ở dòng
                trên — vùng status sr-only này thông báo mỗi lần
                đổi lựa chọn. */}
            <span role="status" className="sr-only">{`Đã chọn ${checked.size}/${options.length} vai trò`}</span>
            <span id="role-assign-hint" className="sr-only">
              {dirty
                ? 'Đã có thay đổi chưa lưu; bấm Cập nhật vai trò để xem tóm tắt và xác nhận.'
                : 'Chưa có thay đổi nào; chọn hoặc bỏ chọn vai trò để dùng nút Cập nhật vai trò.'}
            </span>
            <ul ref={listRef} className="mt-2 grid grid-cols-1 gap-1 sm:grid-cols-2">
              {options.map((o) => (
                <li key={o.id}>
                  <label className={`flex min-h-[44px] min-w-0 max-w-full items-center gap-2 break-words [overflow-wrap:anywhere] text-sm text-slate-800${saving || confirming ? ' cursor-not-allowed' : ''}`}>
                    <input
                      type="checkbox"
                      name="role-assign-role"
                      autoComplete="off"
                      value={o.id}
                      className="h-5 w-5 shrink-0 accent-[#003087] aria-disabled:cursor-not-allowed"
                      data-testid={`role-assign-check-${o.id}`}
                      checked={checked.has(o.id)}
                      aria-disabled={saving || confirming || undefined}
                      onClick={(e) => {
                        // vòng 23 S3: khóa bằng aria-disabled để vẫn
                        // Tab tới kiểm chứng trạng thái đã chọn;
                        // chặn click (kể cả Space) và khôi phục
                        // trạng thái để tóm tắt xác nhận không lệch.
                        if (saving || confirming) {
                          e.preventDefault();
                          e.currentTarget.checked = checked.has(o.id);
                        }
                      }}
                      onChange={(e) => {
                        if (saving || confirming) {
                          e.currentTarget.checked = checked.has(o.id);
                          return;
                        }
                        const next = new Set(checked);
                        if (e.target.checked) next.add(o.id); else next.delete(o.id);
                        setChecked(next);
                        setMsg(null);
                      }}
                    />
                    <span>{o.name}{o.code ? <span className="text-slate-500"> ({o.code})</span> : null}</span>
                  </label>
                </li>
              ))}
            </ul>
            {confirming ? (
              <div className="mt-3 rounded-md border border-slate-300 bg-slate-50 px-3 py-3" data-testid="role-assign-confirm">
                <h3 ref={confirmHeadingRef} tabIndex={-1} className="text-sm font-medium text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]">
                  Xác nhận cập nhật vai trò?<span className="sr-only"> cho tài khoản {account}</span>
                </h3>
                <ul className="mt-1 list-disc pl-5 text-sm text-slate-700">
                  {added.map((o) => <li key={`add-${o.id}`} className="min-w-0 break-words [overflow-wrap:anywhere]">Gán thêm: {o.name}</li>)}
                  {removed.map((o) => <li key={`rm-${o.id}`} className="min-w-0 break-words [overflow-wrap:anywhere]">Gỡ bỏ: {o.name}</li>)}
                </ul>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={btnPrimary}
                    aria-disabled={saving || undefined}
                    aria-busy={saving || undefined}
                    aria-label={saving
                      ? `Đang cập nhật… vai trò cho tài khoản ${account}`
                      : `Xác nhận cập nhật vai trò cho tài khoản ${account}`}
                    data-testid="role-assign-confirm-save"
                    onClick={() => void save()}
                  >
                    {saving ? 'Đang cập nhật…' : 'Xác nhận cập nhật'}
                  </button>
                  <button
                    type="button"
                    className={btnGhost}
                    aria-disabled={saving || undefined}
                    aria-label={`Hủy cập nhật vai trò cho tài khoản ${account}`}
                    onClick={cancelConfirm}
                  >
                    Hủy
                  </button>
                </div>
              </div>
            ) : (
              <button
                ref={updateButtonRef}
                type="button"
                className={`${btnPrimary} mt-3`}
                aria-disabled={!dirty || saving || undefined}
                aria-busy={saving || undefined}
                aria-describedby="role-assign-hint"
                aria-label={`Cập nhật vai trò cho tài khoản ${account}`}
                data-testid="role-assign-save"
                onClick={openConfirm}
              >
                Cập nhật vai trò
              </button>
            )}
          </>
        )}
      </div>
    </section>
  );
}

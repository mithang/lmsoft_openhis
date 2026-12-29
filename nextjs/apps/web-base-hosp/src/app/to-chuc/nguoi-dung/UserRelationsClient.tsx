'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchUserOptions,
  fetchUserRelation,
  needsClearConfirm,
  saveUserRelation,
  USER_RELATION_SPECS,
  type UserOption,
  type UserRelationKind,
  type UserRelationOption,
  type UserRelationsFetch,
} from './user-relations';
import { pagedCountStateLabel } from '@/lib/pagination'; // dot-2747 X-36

/**
 * dot-2403 (A216/A213/A353/A338/A343/A354/A347/A352 + X-27): 3 thao
 * tác gốc User/Index — "Nhân viên liên quan" (Staff/Selector
 * from=userrelatioinstaff), "Nhà thuốc liên quan"
 * (CorrelationPharmacy), "Vai trò liên quan" (Roles, chặn khi dòng
 * chưa có OrganizeId) — bản Next dạng panel trên trang người dùng:
 * chọn 1 người dùng, mỗi mục checkbox dữ liệu hiệu lực với trạng
 * thái đang liên kết (checkstate>0), bấm lưu mới ghi
 * User_SubmitUserStaff/User_SubmitUserYfbm/User_UpdateUserRole qua
 * BFF /api/base; bỏ tích hết = xóa hết liên kết như gốc (có hỏi xác
 * nhận). Chưa nạp thành công / nạp lỗi / danh sách rỗng thì khóa
 * nút lưu, không lưu mù.
 * dot-2412: select nạp theo records (tổng bản ghi) đúng spec
 * Paged() thay total (tổng trang) — trước đây select rỗng
 * fail-closed trên dữ liệu thật; select/input w-full max-w-full
 * min-w-0 tránh tràn ngang mobile theo option dài nhất.
 */

const browserFetch: UserRelationsFetch = (input, init) => fetch(input, init);

type RelationState =
  | { kind: 'loading' }
  // dot-2562 review88 X-27: vai trò của người dùng chưa gán nhân
  // viên (OrganizeId rỗng) khóa hẳn như btn_roles gốc không mở
  // modal — trước đây vẫn gọi nạp, requireUser ném lỗi và hiện hộp
  // lỗi + nút Tải lại như sự cố mạng.
  | { kind: 'blocked' }
  | { kind: 'error'; message: string }
  | { kind: 'loaded'; options: UserRelationOption[]; initial: string[] };

function errText(e: unknown): string {
  return e instanceof Error && e.message ? e.message : 'Không gọi được API gốc';
}

const RELATION_HINTS: Record<UserRelationKind, string> = {
  staff:
    'Nhân viên theo cơ sở/khoa như cây chọn gốc; tích các nhân viên liên kết với người dùng rồi lưu. Nhân viên đã gán cho người dùng khác sẽ bị hệ thống gốc chặn. Bỏ tích hết và lưu sẽ xóa toàn bộ liên kết.',
  pharmacy:
    'Nhà thuốc/kho dược theo cơ sở; tích các nhà thuốc người dùng được liên kết rồi lưu. Bỏ tích hết và lưu sẽ xóa toàn bộ liên kết.',
  role: 'Vai trò hiệu lực của tổ chức hiện tại; tích các vai trò của người dùng rồi lưu. Bỏ tích hết và lưu sẽ xóa toàn bộ vai trò.',
};

function RelationSection({
  kind,
  user,
}: {
  kind: UserRelationKind;
  user: UserOption;
}) {
  const spec = USER_RELATION_SPECS[kind];
  const [state, setState] = useState<RelationState>({ kind: 'loading' });
  const [selected, setSelected] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [saveError, setSaveError] = useState('');
  // dot-2805 (review145 X-21): nút lưu trước khóa disabled khi
  // chưa nạp/rỗng/blocked — không tới được để biết vì sao. Nay
  // chỉ khóa khi đang lưu; bấm khi bị chặn thì lỗi inline gắn
  // section mục + focus section + nút describedby (GOV.UK/NHS,
  // dot-2623/2799), POST vẫn fail-closed.
  const [blockedError, setBlockedError] = useState(false);
  const requestRef = useRef(0);
  // dot-2823 (review148 X-21): nút Lưu disabled={saving} (kèm
  // nạp lại sau lưu) và nút Tải lại unmount cùng nhánh lỗi làm
  // focus rơi BODY suốt chu kỳ, xong không ai trả — pending
  // {gốc, kề, panel} + armed gate theo chu kỳ busy thật, chỉ
  // trả khi focus đã rơi BODY (mẫu dot-2752/2811).
  const pendingFocusRef = useRef<{ id: string; fallbackId: string; panelId: string } | null>(null);
  const pendingFocusArmedRef = useRef(false);
  useEffect(() => {
    if (!pendingFocusRef.current) return;
    const busy = saving || state.kind === 'loading';
    if (busy) {
      pendingFocusArmedRef.current = true;
      return;
    }
    if (!pendingFocusArmedRef.current) return;
    const target = pendingFocusRef.current;
    pendingFocusRef.current = null;
    pendingFocusArmedRef.current = false;
    if (document.activeElement === document.body) {
      const origin = document.getElementById(target.id) as HTMLButtonElement | null;
      const fallback = document.getElementById(target.fallbackId) as HTMLButtonElement | null;
      if (origin && !origin.disabled) origin.focus();
      else if (fallback && !fallback.disabled) fallback.focus();
      else document.getElementById(target.panelId)?.focus();
    }
  }, [saving, state.kind]);

  const load = useCallback(async () => {
    const token = ++requestRef.current;
    setBlockedError(false);
    if (kind === 'role' && !user.organizeId) {
      setState({ kind: 'blocked' });
      setSelected([]);
      setMessage('');
      setSaveError('');
      return;
    }
    setState({ kind: 'loading' });
    setSelected([]);
    setMessage('');
    setSaveError('');
    try {
      const data = await fetchUserRelation(browserFetch, kind, user);
      if (requestRef.current !== token) return;
      setState({ kind: 'loaded', options: data.options, initial: data.selected });
      setSelected(data.selected);
    } catch (e) {
      if (requestRef.current !== token) return;
      setState({ kind: 'error', message: errText(e) });
    }
  }, [kind, user]);

  useEffect(() => {
    void load();
  }, [load]);

  // dot-2805: nạp xong sau lỗi chặn lưu thì xóa lỗi cũ.
  useEffect(() => {
    if (blockedError && state.kind === 'loaded' && state.options.length > 0) {
      setBlockedError(false);
      setSaveError((prev) => (prev.startsWith('Chưa thể lưu:') ? '' : prev));
    }
  }, [blockedError, state]);

  const toggle = (code: string, checked: boolean) => {
    setSelected((prev) =>
      checked ? [...prev.filter((c) => c !== code), code] : prev.filter((c) => c !== code),
    );
    setMessage('');
    setSaveError('');
  };

  const canSave = state.kind === 'loaded' && state.options.length > 0 && !saving;

  const onSave = async () => {
    if (saving) return;
    if (state.kind !== 'loaded' || !canSave) {
      setSaveError(
        state.kind === 'blocked'
          ? 'Chưa thể lưu: người dùng chưa được gán nhân viên/cơ sở liên kết.'
          : state.kind === 'loaded'
            ? 'Chưa thể lưu: danh sách liên kết rỗng, chưa có dữ liệu hiệu lực để lưu.'
            : `Chưa thể lưu: ${spec.title.toLowerCase()} chưa tải thành công.`,
      );
      setBlockedError(true);
      requestAnimationFrame(() =>
        document.getElementById(`user-relation-${kind}-panel`)?.focus(),
      );
      return;
    }
    setBlockedError(false);
    if (needsClearConfirm(state.initial, selected) && !window.confirm(spec.clearText)) {
      return;
    }
    pendingFocusRef.current = { id: `user-relation-${kind}-save-btn`, fallbackId: `user-relation-${kind}-reload-btn`, panelId: `user-relation-${kind}-panel` };
    const token = ++requestRef.current;
    setSaving(true);
    setMessage('');
    setSaveError('');
    try {
      await saveUserRelation(browserFetch, kind, user, state.options, selected);
    } catch (e) {
      if (requestRef.current === token) setSaveError(errText(e));
      setSaving(false);
      return;
    }
    // Lưu xong nạp lại để hiện đúng trạng thái đã ghi.
    try {
      const fresh = await fetchUserRelation(browserFetch, kind, user);
      if (requestRef.current !== token) return;
      setState({ kind: 'loaded', options: fresh.options, initial: fresh.selected });
      setSelected(fresh.selected);
      setMessage('Thao tác thành công.');
    } catch (e) {
      if (requestRef.current !== token) return;
      setState({
        kind: 'error',
        message: `Đã lưu nhưng tải lại trạng thái thất bại: ${errText(e)}`,
      });
    } finally {
      setSaving(false);
    }
  };

  const headingId = `user-relation-${kind}-heading`;
  const groups: { group: string; options: UserRelationOption[] }[] = [];
  if (state.kind === 'loaded') {
    for (const o of state.options) {
      const last = groups[groups.length - 1];
      if (last && last.group === o.group) last.options.push(o);
      else groups.push({ group: o.group, options: [o] });
    }
  }
  return (
    <section
      id={`user-relation-${kind}-panel`}
      tabIndex={-1}
      aria-busy={saving || state.kind === 'loading'}
      aria-labelledby={headingId}
      aria-describedby={
        blockedError ? `user-relation-${kind}-save-error` : undefined
      }
      className="mt-4 rounded-md border border-slate-200 p-4 his-form-card rounded-2xl bg-gradient-to-b from-white to-slate-50 shadow-md ring-1 ring-slate-200/60"
    >
      <h3 id={headingId} className="text-base font-semibold text-slate-900 text-lg font-extrabold tracking-tight">
        {spec.title}
      </h3>
      <p className="mt-1 text-sm text-slate-600">{RELATION_HINTS[kind]}</p>
      {kind === 'role' && !user.organizeId ? (
        <p className="mt-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 rounded-2xl border-l-4 border-l-amber-500 shadow-sm text-sm text-amber-900">
          Vui lòng gán nhân viên cho người dùng trước — người dùng này chưa có cơ
          sở/nhân viên liên kết nên chưa mở được vai trò như hệ thống gốc.
        </p>
      ) : null}

      {/* dot-2747 (review136 X-36): nhãn đếm bền vững từng mục
          liên quan — blocked chưa gán nhân viên ghi rõ chưa xác
          định (không rỗng giả), loading/lỗi chưa xác định, rỗng
          thật Tổng 0 cạnh câu rỗng nguyên văn, legend "đã chọn"
          giữ nguyên. Không aria-live (status/alert đã announce). */}
      <p className="mt-3 text-sm text-slate-600" data-testid={`user-relation-${kind}-count`}>
        {state.kind === 'blocked'
          ? 'Chưa gán nhân viên cho người dùng — chưa xác định tổng số vai trò liên quan'
          : pagedCountStateLabel({
              loading: state.kind === 'loading',
              error: state.kind === 'error' ? state.message : '',
              total: state.kind === 'loaded' ? state.options.length : null,
              unit: spec.title.toLowerCase(),
              page: 1,
              totalPages: null,
              showPage: false,
            })}
      </p>

      {state.kind === 'loading' ? (
        <p role="status" className="mt-3 his-state flex items-center gap-3 rounded-2xl border border-l-4 border-l-[#0A5C8C] bg-gradient-to-b from-[#F4F9FC] to-white p-4 text-sm font-medium text-[#04263B] shadow-sm">Đang tải {spec.title.toLowerCase()}…</p>
      ) : null}

      {state.kind === 'error' ? (
        <div role="alert" className="mt-3 rounded-md border border-red-200 bg-red-50 p-3 rounded-2xl border-l-4 border-l-red-600 bg-gradient-to-b from-red-50 to-white shadow-sm">
          <p className="text-sm text-red-700">
            Không tải được {spec.title.toLowerCase()}: {state.message}
          </p>
          <button
            type="button"
            id={`user-relation-${kind}-reload-btn`}
            aria-controls={`user-relation-${kind}-panel`}
            disabled={saving}
            onClick={() => {
              pendingFocusRef.current = { id: `user-relation-${kind}-reload-btn`, fallbackId: `user-relation-${kind}-save-btn`, panelId: `user-relation-${kind}-panel` };
              void load();
            }}
            className="mt-2 inline-flex min-h-[44px] items-center justify-center rounded-md bg-red-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-800 disabled:bg-slate-400"
          >
            Tải lại
          </button>
        </div>
      ) : null}

      {state.kind === 'loaded' ? (
        state.options.length === 0 ? (
          <p className="mt-3 text-sm text-slate-600">
            Không có dữ liệu hiệu lực nào để liên kết với người dùng này (hệ thống
            gốc trả danh sách rỗng). Chưa thể lưu từ trạng thái này.
          </p>
        ) : (
          <fieldset className="mt-3">
            <legend className="text-sm font-medium text-slate-700">
              {spec.title} <span aria-live="polite">({selected.length}/{state.options.length} đã chọn)</span>
            </legend>
            <div tabIndex={0} role="region" aria-label={`${spec.title} (cuộn dọc)`} className="mt-2 max-h-96 overflow-y-auto rounded-md border border-slate-200 p-3 rounded-2xl bg-gradient-to-b from-white to-slate-50 shadow-inner shadow-sm">
              {groups.map((g, gi) => (
                <div key={`${g.group}-${gi}`} className={gi > 0 ? 'mt-3' : ''}>
                  {g.group ? (
                    <p className="text-xs font-semibold tracking-wide text-slate-500">
                      {g.group}
                    </p>
                  ) : null}
                  <ul className="mt-1 space-y-2">
                    {g.options.map((o) => (
                      <li key={o.code}>
                        <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-sm text-slate-900">
                          <input
                            type="checkbox"
                            checked={selected.includes(o.code)}
                            disabled={saving}
                            onChange={(e) => toggle(o.code, e.target.checked)}
                            className="h-11 w-11 shrink-0 p-2.5"
                          />
                          <span>{o.name}</span>
                          {o.sub ? (
                            <span className="font-mono text-xs text-slate-500">
                              {o.sub}
                            </span>
                          ) : null}
                        </label>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </fieldset>
        )
      ) : null}

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="button"
          id={`user-relation-${kind}-save-btn`}
          aria-controls={`user-relation-${kind}-panel`}
          data-testid={`user-relation-${kind}-save`}
          disabled={saving}
          aria-describedby={saveError ? `user-relation-${kind}-save-error` : undefined}
          onClick={() => void onSave()}
          className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-[#0A4D73] px-4 py-2 text-sm font-medium text-white hover:bg-[#073B5C] disabled:bg-slate-400"
        >
          {saving ? 'Đang lưu…' : `Lưu ${spec.title.toLowerCase()}`}
        </button>
        <span aria-live="polite" className="text-sm text-green-700">
          {message}
        </span>
        {saveError ? (
          <span
            id={`user-relation-${kind}-save-error`}
            role="alert"
            className="text-sm text-red-700"
          >
            {saveError}
          </span>
        ) : null}
      </div>
    </section>
  );
}

export function UserRelationsClient() {
  const [userList, setUserList] = useState<UserOption[] | null>(null);
  // dot-2663 X-36: null = chưa xác định tổng (đầu/lỗi), khác 0 thật.
  const [records, setRecords] = useState<number | null>(null);
  const [listError, setListError] = useState('');
  // dot-2651 X-36: đang tìm lọc mới thì ẩn nhãn đếm của lọc cũ
  // (giữ list cũ để không mất lựa chọn/panel quan hệ).
  const [listLoading, setListLoading] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [userId, setUserId] = useState('');
  const requestRef = useRef(0);

  const loadUsers = useCallback(async (kw: string) => {
    const token = ++requestRef.current;
    setListLoading(true);
    setListError('');
    try {
      const data = await fetchUserOptions(browserFetch, kw);
      if (requestRef.current !== token) return;
      setUserList(data.options);
      setRecords(data.records);
      setUserId((prev) => (data.options.some((u) => u.id === prev) ? prev : ''));
    } catch (e) {
      if (requestRef.current !== token) return;
      setUserList(null);
      setRecords(null); // dot-2663: lỗi tải không giữ tổng của lọc trước
      setListError(errText(e));
    } finally {
      if (requestRef.current === token) setListLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers('');
  }, [loadUsers]);

  const user = (userList ?? []).find((u) => u.id === userId) ?? null;

  return (
    <section
      aria-labelledby="user-relations-heading"
      className="mt-6 rounded-md border border-slate-200 bg-white p-4 his-form-card rounded-2xl bg-gradient-to-b from-white to-slate-50 shadow-md ring-1 ring-slate-200/60"
    >
      <h2 id="user-relations-heading" className="text-lg font-semibold text-slate-900 text-xl font-extrabold tracking-tight">
        Nhân viên / Nhà thuốc / Vai trò liên quan của người dùng
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        Đúng 3 thao tác gốc trên danh sách người dùng: chọn một người dùng rồi tích
        nhân viên, nhà thuốc và vai trò liên kết.
      </p>

      <div className="mt-4 flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1 basis-48 max-w-full sm:max-w-64">
          <label
            htmlFor="user-relations-keyword"
            className="text-sm font-medium text-slate-700"
          >
            Tìm người dùng
          </label>
          <input
            id="user-relations-keyword"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void loadUsers(keyword);
            }}
            placeholder="Họ tên/Tài khoản/Mã nhân viên"
            className="mt-1 block min-h-[44px] w-full max-w-full min-w-0 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          />
        </div>
        <button
          type="button"
          onClick={() => void loadUsers(keyword)}
          className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-slate-700 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          Tìm kiếm
        </button>
        <div className="min-w-0 flex-1 basis-64 max-w-full">
          <label
            htmlFor="user-relations-user"
            className="text-sm font-medium text-slate-700"
          >
            Người dùng
          </label>
          <select
            id="user-relations-user"
            data-testid="user-relations-user"
            aria-controls={user ? 'user-relations-panels' : undefined}
            value={userId}
            disabled={userList === null}
            onChange={(e) => setUserId(e.target.value)}
            className="mt-1 block min-h-[44px] w-full max-w-full min-w-0 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 disabled:bg-slate-100"
          >
            {/* dot-2663 X-36: prompt chọn chỉ khi có người dùng để
                chọn; null = chưa xác định, rỗng thật khác prompt. */}
            <option value="">
              {userList === null
                ? 'Chưa xác định được danh sách người dùng có rỗng hay không.'
                : userList.length === 0
                  ? 'Chưa có người dùng nào.'
                  : 'Vui lòng chọn một bản ghi'}
            </option>
            {(userList ?? []).map((u) => (
              <option key={u.id} value={u.id}>
                {u.account ? `${u.account} — ` : ''}
                {u.name}
                {u.departmentName ? ` (${u.departmentName})` : ''}
              </option>
            ))}
          </select>
        </div>
        {listLoading && !listError ? (
          <span role="status" className="his-state flex items-center gap-3 rounded-2xl border border-l-4 border-l-[#0A5C8C] bg-gradient-to-b from-[#F4F9FC] to-white p-4 text-sm font-medium text-[#04263B] shadow-sm">Đang tải danh sách người dùng…</span>
        ) : null}
      </div>

      {/* dot-2747 (review136 X-36): nhãn đếm bền vững danh sách
          người dùng theo records (tổng thật, option chỉ trang
          đầu) — lọc mới loading/lỗi thắng total cũ, rỗng thật
          Tổng 0; amber cắt trang dưới đây giữ nguyên. */}
      <p className="his-table-count mt-3 text-sm text-slate-600" data-testid="user-relations-count">
        {pagedCountStateLabel({
          loading: listLoading,
          error: listError,
          total: records,
          unit: 'người dùng',
          page: 1,
          totalPages: null,
          showPage: false,
        })}
      </p>

      {!listLoading && userList !== null && records !== null && records > userList.length ? (
        <p className="mt-2 text-sm text-amber-800" aria-live="polite">
          Danh sách hiện {userList.length}/{records} người dùng — dùng ô tìm kiếm để
          thu hẹp.
        </p>
      ) : null}

      {listError ? (
        <div role="alert" className="mt-3 rounded-md border border-red-200 bg-red-50 p-3 rounded-2xl border-l-4 border-l-red-600 bg-gradient-to-b from-red-50 to-white shadow-sm">
          <p className="text-sm text-red-700">
            Không tải được danh sách người dùng: {listError}
          </p>
          <button
            type="button"
            onClick={() => void loadUsers(keyword)}
            className="mt-2 inline-flex min-h-[44px] items-center justify-center rounded-md bg-red-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-800"
          >
            Tải lại
          </button>
        </div>
      ) : null}

      {/* dot-2698 (review128 X-21): announcer thường trực báo
          panel liên kết của người dùng đã chọn hiện bên dưới,
          focus giữ tại select (APG/GOV.UK status). */}
      <p className="sr-only" role="status">
        {user
          ? `Đã chọn người dùng ${user.account ? `${user.account} — ` : ''}${user.name}; nhân viên, nhà thuốc và vai trò liên kết hiện bên dưới.`
          : ''}
      </p>

      {user ? (
        <div id="user-relations-panels">
          <RelationSection key={`staff-${user.id}`} kind="staff" user={user} />
          <RelationSection key={`pharmacy-${user.id}`} kind="pharmacy" user={user} />
          <RelationSection
            key={`role-${user.id}-${user.organizeId}`}
            kind="role"
            user={user}
          />
        </div>
      ) : (
        <p className="mt-4 text-sm text-slate-600">
          {userList === null
            ? 'Chưa xác định được danh sách người dùng có rỗng hay không.'
            : userList.length === 0
              ? 'Chưa có người dùng nào.'
              : 'Vui lòng chọn một bản ghi người dùng để xem nhân viên, nhà thuốc và vai trò liên kết.'}
        </p>
      )}
    </section>
  );
}

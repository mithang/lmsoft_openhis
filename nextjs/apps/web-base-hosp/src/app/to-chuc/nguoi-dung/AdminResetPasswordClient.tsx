'use client';

import { friendlyErrorMessage } from '@his-next/i18n';
import { useCallback, useEffect, useRef, useState } from 'react';
import { generateTemporaryPassword } from '@/lib/admin-password-reset';
import { fetchUserOptions, type UserOption } from './user-relations';

/**
 * dot-2854 (review153 X-26/X-36, A346 RevisePassword.cshtml gốc):
 * UI caller còn thiếu sau dot-2764 (BFF gate admin bộ ba + audit).
 * Chọn tài khoản đích từ User_GetGridJson (records = tổng thật),
 * sinh mật khẩu tạm ngẫu nhiên hiển thị 1 lần để bàn giao (không
 * lưu trữ/log), gửi đúng {keyValue, userPassword} qua /api/base.
 * Must-change dot-2865: backend đặt cờ MustChangePassword, BFF
 * trả mustChangeEnforced theo ack DB — true thì UI báo hệ thống
 * sẽ buộc đổi ở lần đăng nhập kế, false (chưa DDL/backend cũ) thì
 * dặn đổi ngay, không trình bày là đã ép. Nhãn Tổng kèm phạm vi: phiên cơ
 * sở cấp cao nhất gồm mọi tài khoản trừ admin, kể cả chưa gắn
 * nhân viên (12 = 9 gắn nhân viên + 3 chưa gắn, dot-2844); phiên
 * cơ sở con chỉ gồm người dùng gắn nhân viên thuộc cơ sở đó (9).
 */
export function AdminResetPasswordClient() {
  const [options, setOptions] = useState<UserOption[] | null>(null);
  const [records, setRecords] = useState<number | null>(null);
  const [listError, setListError] = useState('');
  const [keyword, setKeyword] = useState('');
  const [targetId, setTargetId] = useState('');
  const [tempPassword, setTempPassword] = useState('');
  const [showTemp, setShowTemp] = useState(false);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const requestRef = useRef(0);
  // dot-2860 (review154 X-21): bề mặt ghi mới dot-2854 chưa vào
  // mẫu số a11y nào — 2 ô bắt buộc (*) chưa aria-required/
  // aria-invalid, 4 nút khóa vì prerequisite không tới được
  // bằng bàn phím/screen-reader (họ dot-2805), nút Đặt lại
  // khóa theo busy làm focus rơi BODY không được trả (họ
  // dot-2849), sinh/xóa mật khẩu tạm đổi value readonly im
  // lặng (WCAG 4.1.3). Mở khóa nút (chỉ disabled khi busy),
  // thiếu prerequisite thì lỗi inline gắn ô + focus ô sai đầu
  // tiên, confirm/POST vẫn fail-closed; announcer thường trực
  // báo sinh/xóa nhưng không bao giờ đọc mật khẩu tạm.
  const [fieldError, setFieldError] = useState<{
    name: 'target' | 'tempPassword';
    message: string;
  } | null>(null);
  const [announcer, setAnnouncer] = useState('');
  function failField(name: 'target' | 'tempPassword', message: string) {
    setFieldError({ name, message });
    requestAnimationFrame(() => {
      const el = document.getElementById(
        name === 'target' ? 'admin-reset-target' : 'admin-reset-temp-password',
      ) as HTMLSelectElement | HTMLInputElement | null;
      // Select đích disabled khi danh sách chưa nạp xong: focus
      // ô tìm kiếm thay vì để focus rơi BODY.
      if (el && !el.disabled) el.focus();
      else document.getElementById('admin-reset-keyword')?.focus();
    });
  }
  function announce(message: string) {
    // Xóa trước rồi đặt lại khung kế: sinh/xóa lặp lại cùng
    // nội dung vẫn được screen-reader đọc lại.
    setAnnouncer('');
    requestAnimationFrame(() => setAnnouncer(message));
  }
  function clearFieldError(name: 'target' | 'tempPassword') {
    setFieldError((prev) => (prev?.name === name ? null : prev));
  }
  // dot-2860: pending {gốc, kề, panel} + armed gate theo chu
  // kỳ busy thật, chỉ trả focus khi đã rơi BODY (mẫu
  // dot-2752/2811/2823/2828/2840/2849).
  const pendingFocusRef = useRef<{ id: string; fallbackId: string; panelId: string } | null>(null);
  const pendingFocusArmedRef = useRef(false);
  useEffect(() => {
    if (!pendingFocusRef.current) return;
    if (busy) {
      pendingFocusArmedRef.current = true;
      return;
    }
    if (!pendingFocusArmedRef.current) return;
    const pending = pendingFocusRef.current;
    pendingFocusRef.current = null;
    pendingFocusArmedRef.current = false;
    if (document.activeElement === document.body) {
      const origin = document.getElementById(pending.id) as HTMLButtonElement | null;
      const fallback = document.getElementById(pending.fallbackId) as HTMLButtonElement | null;
      if (origin && !origin.disabled) origin.focus();
      else if (fallback && !fallback.disabled) fallback.focus();
      else document.getElementById(pending.panelId)?.focus();
    }
  }, [busy]);

  const loadUsers = useCallback(async (kw: string) => {
    const token = ++requestRef.current;
    setListError('');
    // dot-2895 (review159 X-36, residual dot-2870): tìm lại xóa
    // Tổng/options của từ khóa cũ trước khi tải — nhãn ghi Đang
    // tải/chưa xác định, không giữ số lọc trước (mẫu Gzyb/
    // OrganizeLookup dot-2648).
    setRecords(null);
    setOptions(null);
    try {
      const data = await fetchUserOptions((input, init) => fetch(input, init), kw);
      if (requestRef.current !== token) return;
      setOptions(data.options);
      setRecords(data.records);
      setTargetId((prev) => (data.options.some((u) => u.id === prev) ? prev : ''));
    } catch (e) {
      if (requestRef.current !== token) return;
      setOptions(null);
      setRecords(null);
      setListError(friendlyErrorMessage(e, 'Không tải được danh sách người dùng'));
    }
  }, []);

  useEffect(() => {
    void loadUsers('');
  }, [loadUsers]);

  const target = (options ?? []).find((u) => u.id === targetId) ?? null;

  async function submit() {
    if (busyRef.current) return;
    // dot-2860: nút không còn khóa vì prerequisite nên validate
    // tại đây — thiếu đích/mật khẩu tạm thì lỗi inline + focus
    // ô sai đầu tiên, không confirm, không POST (fail-closed).
    if (!target) {
      failField('target', 'Vui lòng chọn tài khoản đích.');
      return;
    }
    if (!tempPassword) {
      failField('tempPassword', 'Vui lòng sinh mật khẩu tạm trước khi đặt lại.');
      return;
    }
    setFieldError(null);
    if (
      !window.confirm(
        `Đặt lại mật khẩu cho tài khoản ${target.account || target.name}? Mật khẩu cũ sẽ hết hiệu lực ngay.`,
      )
    ) {
      return;
    }
    // dot-2860: pending sau validate+confirm — lỗi validate giữ
    // focus ô sai, hủy confirm không cướp focus.
    pendingFocusRef.current = { id: 'admin-reset-submit-btn', fallbackId: 'admin-reset-generate-btn', panelId: 'admin-reset-panel' };
    busyRef.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const res = await fetch('/api/base', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({
          action: 'User_SubmitRevisePassword',
          keyValue: target.id,
          userPassword: tempPassword,
        }),
      });
      const json = (await res.json().catch(() => null)) as {
        ok?: unknown;
        error?: unknown;
        mustChangePassword?: unknown;
        mustChangeEnforced?: unknown;
      } | null;
      if (!res.ok || json?.ok !== true) {
        throw new Error(
          typeof json?.error === 'string' && json.error.trim()
            ? json.error.trim()
            : `Đặt lại mật khẩu thất bại (lỗi ${res.status})`,
        );
      }
      setNotice(
        json.mustChangePassword === true && json.mustChangeEnforced === true
          ? `Đã đặt lại mật khẩu cho ${target.account || target.name}. Bàn giao mật khẩu tạm qua kênh an toàn — hệ thống sẽ buộc đổi mật khẩu ở lần đăng nhập kế, các chức năng khác bị khóa tới khi đổi xong.`
          : json.mustChangePassword === true && json.mustChangeEnforced === false
            ? `Đã đặt lại mật khẩu cho ${target.account || target.name}. Bàn giao mật khẩu tạm qua kênh an toàn và dặn người dùng đổi mật khẩu ngay ở mục Đổi mật khẩu cá nhân khi đăng nhập — máy chủ chưa bật cơ chế ép đổi tự động.`
            : `Đã đặt lại mật khẩu cho ${target.account || target.name}. Dặn người dùng đổi mật khẩu ngay khi đăng nhập.`,
      );
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Đặt lại mật khẩu thất bại'));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  const inputCls =
    'mt-1 block min-h-[44px] w-full min-w-0 max-w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 disabled:bg-slate-100';
  const btnCls =
    'inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-800 hover:bg-slate-100 disabled:opacity-50';

  return (
    <section
      id="admin-reset-panel"
      tabIndex={-1}
      aria-busy={busy}
      aria-labelledby="admin-reset-password-heading"
      className="mt-6 max-w-xl rounded-md border border-slate-200 bg-white p-4"
    >
      <p role="status" aria-live="polite" className="sr-only">
        {announcer}
      </p>
      <h2 id="admin-reset-password-heading" className="text-lg font-semibold text-slate-900">
        Đặt lại mật khẩu người dùng (quản trị viên)
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        Chỉ quản trị viên mới đặt lại được (máy chủ kiểm tra và ghi nhật ký). Mật khẩu
        tạm sinh ngẫu nhiên, chỉ hiển thị tại đây để bàn giao — không lưu lại. Hệ
        thống sẽ buộc đổi mật khẩu ở lần đăng nhập kế (phiên hạn chế chỉ đổi mật
        khẩu/đăng xuất) khi máy chủ đã bật cơ chế ép đổi.
      </p>

      <div className="mt-4 grid gap-3">
        <div className="flex flex-wrap items-end gap-2">
          <label className="min-w-0 flex-1 basis-48 text-sm font-medium text-slate-700">
            Tìm tài khoản đích
            <input
              id="admin-reset-keyword"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void loadUsers(keyword);
              }}
              placeholder="Họ tên/Tài khoản/Mã nhân viên"
              className={inputCls}
            />
          </label>
          <button type="button" className={btnCls} onClick={() => void loadUsers(keyword)}>
            Tìm kiếm
          </button>
        </div>

        <label className="text-sm font-medium text-slate-700">
          Tài khoản đích *
          <select
            id="admin-reset-target"
            data-testid="admin-reset-target"
            value={targetId}
            required
            aria-required="true"
            aria-invalid={fieldError?.name === 'target' ? true : undefined}
            aria-describedby={fieldError?.name === 'target' ? 'admin-reset-target-error' : undefined}
            disabled={options === null || busy}
            onChange={(e) => {
              setTargetId(e.target.value);
              setTempPassword('');
              setShowTemp(false);
              setNotice('');
              setError('');
              clearFieldError('target');
              clearFieldError('tempPassword');
            }}
            className={inputCls}
          >
            <option value="">
              {options === null
                ? 'Chưa xác định được danh sách người dùng có rỗng hay không.'
                : options.length === 0
                  ? 'Chưa có người dùng nào.'
                  : 'Vui lòng chọn một bản ghi'}
            </option>
            {(options ?? []).map((u) => (
              <option key={u.id} value={u.id}>
                {u.account ? `${u.account} — ` : ''}
                {u.name}
                {u.departmentName ? ` (${u.departmentName})` : ''}
              </option>
            ))}
          </select>
          {fieldError?.name === 'target' ? (
            <span id="admin-reset-target-error" className="mt-1 block text-sm text-red-800">
              {fieldError.message}
            </span>
          ) : null}
        </label>

        <p className="text-sm text-slate-600" data-testid="admin-reset-count" aria-live="polite">
          {listError
            ? 'Không tải được dữ liệu — chưa xác định tổng số người dùng.'
            : records === null
              ? 'Đang tải — chưa xác định tổng số người dùng.'
              : `Tổng ${records} người dùng theo phạm vi cơ sở của phiên: cơ sở cấp cao nhất gồm mọi tài khoản, không gồm tài khoản admin, kể cả tài khoản chưa gắn nhân viên; cơ sở con chỉ gồm người dùng đã gắn nhân viên thuộc cơ sở đó.`}
        </p>
        {options !== null && records !== null && records > options.length ? (
          <p className="text-sm text-amber-800">
            Danh sách hiện {options.length}/{records} người dùng — dùng ô tìm kiếm để thu hẹp.
          </p>
        ) : null}
        {listError ? (
          <p className="text-sm text-red-700" role="alert">
            Không tải được danh sách người dùng: {listError}
          </p>
        ) : null}

        <div className="flex flex-wrap items-end gap-2">
          <label className="min-w-0 flex-1 basis-48 text-sm font-medium text-slate-700">
            Mật khẩu tạm *
            <input
              id="admin-reset-temp-password"
              type={showTemp ? 'text' : 'password'}
              autoComplete="off"
              readOnly
              required
              aria-required="true"
              aria-invalid={fieldError?.name === 'tempPassword' ? true : undefined}
              aria-describedby={fieldError?.name === 'tempPassword' ? 'admin-reset-temp-password-error' : undefined}
              value={tempPassword}
              placeholder="Bấm Sinh mật khẩu tạm"
              className={inputCls}
            />
            {fieldError?.name === 'tempPassword' ? (
              <span id="admin-reset-temp-password-error" className="mt-1 block text-sm text-red-800">
                {fieldError.message}
              </span>
            ) : null}
          </label>
          <button
            id="admin-reset-generate-btn"
            type="button"
            className={btnCls}
            aria-controls="admin-reset-temp-password"
            disabled={busy}
            onClick={() => {
              if (!target) {
                failField('target', 'Vui lòng chọn tài khoản đích.');
                return;
              }
              setTempPassword(generateTemporaryPassword());
              setShowTemp(true);
              setNotice('');
              setError('');
              clearFieldError('tempPassword');
              announce(
                `Đã sinh mật khẩu tạm cho tài khoản ${target.account || target.name}. Mật khẩu đang hiển thị ở ô Mật khẩu tạm để bàn giao.`,
              );
            }}
          >
            Sinh mật khẩu tạm
          </button>
          <button
            type="button"
            className={btnCls}
            aria-controls="admin-reset-temp-password"
            aria-label={showTemp ? 'Ẩn mật khẩu tạm' : 'Hiện mật khẩu tạm'}
            aria-pressed={showTemp}
            onClick={() => {
              if (!tempPassword) {
                failField('tempPassword', 'Vui lòng sinh mật khẩu tạm trước khi đặt lại.');
                return;
              }
              setShowTemp((v) => !v);
            }}
          >
            {showTemp ? 'Ẩn' : 'Hiện'}
          </button>
          <button
            type="button"
            className={btnCls}
            aria-controls="admin-reset-temp-password"
            disabled={busy}
            onClick={() => {
              if (!tempPassword) {
                failField('tempPassword', 'Vui lòng sinh mật khẩu tạm trước khi đặt lại.');
                return;
              }
              setTempPassword('');
              setShowTemp(false);
              announce('Đã xóa mật khẩu tạm khỏi màn hình.');
            }}
          >
            Xóa khỏi màn hình
          </button>
        </div>

        {error ? (
          <p className="text-sm text-red-700" role="alert">
            {error}
          </p>
        ) : null}
        {notice ? (
          <p className="text-sm text-teal-800" role="status">
            {notice}
          </p>
        ) : null}

        <div>
          <button
            id="admin-reset-submit-btn"
            type="button"
            data-testid="admin-reset-submit"
            aria-controls="admin-reset-panel"
            disabled={busy}
            onClick={() => void submit()}
            className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-50"
          >
            {busy ? 'Đang đặt lại…' : 'Đặt lại mật khẩu'}
          </button>
        </div>
      </div>
    </section>
  );
}

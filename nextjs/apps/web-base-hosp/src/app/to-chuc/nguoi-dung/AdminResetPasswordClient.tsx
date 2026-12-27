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
 * Must-change: backend chưa có cột/cờ ép đổi mật khẩu lần đăng
 * nhập kế (BFF trả mustChangeEnforced=false) — UI dặn rõ người
 * dùng phải đổi mật khẩu ngay ở mục Đổi mật khẩu cá nhân, không
 * trình bày là hệ thống đã ép. Nhãn Tổng kèm phạm vi: phiên cơ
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

  const loadUsers = useCallback(async (kw: string) => {
    const token = ++requestRef.current;
    setListError('');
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
    if (busyRef.current || !target || !tempPassword) return;
    if (
      !window.confirm(
        `Đặt lại mật khẩu cho tài khoản ${target.account || target.name}? Mật khẩu cũ sẽ hết hiệu lực ngay.`,
      )
    ) {
      return;
    }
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
        json.mustChangePassword === true && json.mustChangeEnforced === false
          ? `Đã đặt lại mật khẩu cho ${target.account || target.name}. Bàn giao mật khẩu tạm qua kênh an toàn và dặn người dùng đổi mật khẩu ngay ở mục Đổi mật khẩu cá nhân khi đăng nhập — hệ thống gốc chưa ép đổi tự động.`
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
      aria-labelledby="admin-reset-password-heading"
      className="mt-6 max-w-xl rounded-md border border-slate-200 bg-white p-4"
    >
      <h2 id="admin-reset-password-heading" className="text-lg font-semibold text-slate-900">
        Đặt lại mật khẩu người dùng (quản trị viên)
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        Chỉ quản trị viên mới đặt lại được (máy chủ kiểm tra và ghi nhật ký). Mật khẩu
        tạm sinh ngẫu nhiên, chỉ hiển thị tại đây để bàn giao — không lưu lại. Người
        dùng phải đổi mật khẩu ngay khi đăng nhập lần kế ở mục Đổi mật khẩu cá nhân;
        hệ thống gốc chưa có cơ chế ép đổi tự động.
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
            disabled={options === null || busy}
            onChange={(e) => {
              setTargetId(e.target.value);
              setTempPassword('');
              setShowTemp(false);
              setNotice('');
              setError('');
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
              value={tempPassword}
              placeholder="Bấm Sinh mật khẩu tạm"
              className={inputCls}
            />
          </label>
          <button
            type="button"
            className={btnCls}
            disabled={!target || busy}
            onClick={() => {
              setTempPassword(generateTemporaryPassword());
              setShowTemp(true);
              setNotice('');
              setError('');
            }}
          >
            Sinh mật khẩu tạm
          </button>
          <button
            type="button"
            className={btnCls}
            disabled={!tempPassword}
            aria-pressed={showTemp}
            onClick={() => setShowTemp((v) => !v)}
          >
            {showTemp ? 'Ẩn' : 'Hiện'}
          </button>
          <button
            type="button"
            className={btnCls}
            disabled={!tempPassword || busy}
            onClick={() => {
              setTempPassword('');
              setShowTemp(false);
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
            type="button"
            data-testid="admin-reset-submit"
            disabled={!target || !tempPassword || busy}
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

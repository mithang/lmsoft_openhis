'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useEffect, useState } from 'react';
import { pickIdentityText } from '@/lib/identity-text';
import { ztLabel } from '@/lib/menu-admin';
import { btnCls, btnGhostCls, inputCls, labelCls, ssoAdmin } from '@/lib/sso-admin-client';

interface MenuForm {
  id: string; name: string; enName: string; code: string; parentId: string; appId: string;
  icon: string; urlAddress: string; target: string; px: string; description: string; zt: boolean;
  organizeId: string;
}
const EMPTY: MenuForm = {
  id: '', name: '', enName: '', code: '', parentId: '', appId: 'His.SSO', icon: '',
  urlAddress: '', target: '', px: '', description: '', zt: true, organizeId: '',
};

/**
 * Thêm/sửa/xóa menu (SysModule/Form + SubmitForm/DeleteForm) — dot-142.
 * Chọn menu cha từ GetMenuTreeSelectJson; sửa 1 menu bằng cách nhập Id
 * (GetMenuFormJson) hoặc bấm "Sửa" từ lưới phía trên truyền qua prop.
 */
export function MenuWriteClient() {
  const [form, setForm] = useState<MenuForm>(EMPTY);
  const [parents, setParents] = useState<Array<{ id: string; text: string }>>([]);
  const [loadId, setLoadId] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    ssoAdmin<Array<{ id: string; text: string }>>('GetMenuTreeSelectJson', { justTop: false })
      .then((raw) => setParents(raw ?? []))
      .catch(() => setParents([]));
  }, []);

  async function run(fn: () => Promise<void>) {
    setBusy(true); setError(null); setMsg(null);
    try { await fn(); } catch (e) { setError(friendlyErrorMessage(e, 'Lỗi')); }
    finally { setBusy(false); }
  }

  const load = () => run(async () => {
    const raw = await ssoAdmin<Record<string, unknown>>('GetMenuFormJson', { keyValue: loadId.trim() });
    // dot-2064: pick qua identityText — id/name/px rác
    // (object/mảng/bool/Infinity) -> ''/lùi khóa alias thật, không
    // nạp '[object Object]'/'true' vào form rồi Lưu ghi đè menu.
    const pick = (...ks: string[]) => pickIdentityText(raw, ...ks);
    setForm({
      id: pick('id', 'Id'), name: pick('name', 'Name'), enName: pick('enName', 'EnName'),
      code: pick('code', 'Code'),
      parentId: pick('parentId', 'ParentId'), appId: pick('appId', 'AppId') || 'His.SSO',
      icon: pick('icon', 'Icon'), urlAddress: pick('urlAddress', 'UrlAddress'),
      target: pick('target', 'Target'), px: pick('px', 'Px'),
      description: pick('description', 'Description'),
      zt: pick('zt', 'Zt') === '1', organizeId: pick('organizeId', 'OrganizeId'),
    });
    setMsg(`Đã tải menu ${pick('name', 'Name')}`);
  });

  const save = () => {
    // dot-321: trống/âm chặn tiếng Việt, không gọi API.
    if (!form.name.trim()) { setError('Vui lòng nhập Tên menu'); return; }
    if (!form.target.trim()) { setError('Vui lòng chọn Mục tiêu'); return; }
    // dot-2094: px int? gốc (SysModuleEntity/RoleInput) — finite>=0
    // cho 1.5/1e30 qua rồi binder int từ chối; chặn lẻ/vượt int32.
    // 1e2=100/5.0=5 gõ trong type=number là giá trị bằng thật, giữ.
    // dot-2098: echo px "0x10"->16 (prefill chuỗi gốc/state sửa)
    // qua safe-integer trần thành thứ tự giả; chỉ thập phân thuần.
    if (form.px.trim() !== '' && (!/^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/.test(form.px.trim()) || !Number.isSafeInteger(Number(form.px)) || Number(form.px) < 0 || Number(form.px) > 2147483647)) { setError('Trường Thứ tự phải là số nguyên không âm'); return; }
    void run(async () => {
    await ssoAdmin('SubmitMenuForm', {
      keyValue: form.id || '',
      module: {
        Id: form.id || null, Name: form.name, EnName: form.enName || null,
        Code: form.code || null,
        ParentId: form.parentId || null, AppId: form.appId || null,
        Icon: form.icon || null, UrlAddress: form.urlAddress || null,
        // dot-2121 (partial-fix76): px int? (SysModuleEntity.cs) —
        // echo khoảng trắng từ GetMenuFormJson qua validate trim
        // rồi Number(' ')=0 ghi thứ tự 0 giả thay null.
        Target: form.target || null, px: form.px.trim() ? Number(form.px.trim()) : null,
        Description: form.description || null, zt: form.zt ? 'true' : 'false',
        // dot-1459: OrganizeId trống (null) là menu dùng chung theo gốc
        // SysModule/Form (hidden, không required) + SysConfigDmnService
        // lọc (OrganizeId == null || OrganizeId == orgId). Tạo mới:
        // backend sso-admin ép tổ chức phiên nếu không phải root/quản trị
        // hệ thống, root/quản trị giữ null dùng chung — đúng gốc
        // SysModuleBaseController.SubmitForm. Sửa: giữ nguyên org đã tải
        // từ GetMenuFormJson, không tự đổi tổ chức menu.
        OrganizeId: form.organizeId || null,
      },
    });
    setMsg(form.id ? `Đã sửa menu ${form.name}` : `Đã thêm menu ${form.name}`);
    });
  };

  const remove = () => run(async () => {
    if (!form.id) return;
    if (!window.confirm(`Xóa menu “${form.name}”?`)) return;
    await ssoAdmin('DeleteMenuForm', { keyValue: form.id });
    setMsg(`Đã xóa menu ${form.name}`);
    setForm(EMPTY);
  });

  const set = (k: keyof MenuForm, v: string | boolean) => setForm({ ...form, [k]: v });

  return (
    <section aria-label="Biểu mẫu menu" className="mt-6 rounded-md border border-slate-200 bg-slate-50 p-4" data-testid="menu-write">
      <h2 className="text-lg font-semibold text-slate-900">{form.id ? `Sửa menu: ${form.name}` : 'Thêm menu mới'}</h2>
      {msg ? <p className="mt-2 rounded-md border border-teal-300 bg-teal-50 px-3 py-2 text-sm text-teal-900" data-testid="menu-write-msg">{msg}</p> : null}
      {error ? <p className="mt-2 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-900" data-testid="menu-write-error">{error}</p> : null}
      <div className="mt-3 flex flex-wrap items-end gap-2">
        <label className={`${labelCls} grow`}>Mã menu cần sửa
          <input data-testid="menu-load-id" className={inputCls} value={loadId} onChange={(e) => setLoadId(e.target.value)} placeholder="Mã menu" />
        </label>
        <button type="button" className={btnGhostCls} disabled={busy || !loadId.trim()} onClick={() => void load()}>Tải menu</button>
        <button type="button" className={btnGhostCls} disabled={busy} onClick={() => setForm(EMPTY)}>Menu mới</button>
      </div>
      <form noValidate className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); void save(); }}>
        <label className={labelCls}>Tên menu
          <input data-testid="menu-name" className={inputCls} required value={form.name} onChange={(e) => set('name', e.target.value)} />
        </label>
        <label className={labelCls}>Menu tiếng Anh (EnName)
          <input data-testid="menu-enname" className={inputCls} maxLength={50} value={form.enName} onChange={(e) => set('enName', e.target.value)} />
        </label>
        <label className={labelCls}>Mã menu
          <input data-testid="menu-code" className={inputCls} value={form.code} onChange={(e) => set('code', e.target.value)} />
        </label>
        <label className={labelCls}>Menu cha
          <select data-testid="menu-parent" className={inputCls} value={form.parentId} onChange={(e) => set('parentId', e.target.value)}>
            <option value="">— Không có (cấp gốc) —</option>
            {parents.map((p) => <option key={p.id} value={p.id}>{p.text}</option>)}
          </select>
        </label>
        <label className={labelCls}>Ứng dụng
          <input data-testid="menu-appid" className={inputCls} value={form.appId} onChange={(e) => set('appId', e.target.value)} />
        </label>
        <label className={labelCls}>Đường dẫn
          <input data-testid="menu-url" className={inputCls} value={form.urlAddress} onChange={(e) => set('urlAddress', e.target.value)} placeholder="/Home/Index" />
        </label>
        <label className={labelCls}>Biểu tượng
          <input data-testid="menu-icon" className={inputCls} value={form.icon} onChange={(e) => set('icon', e.target.value)} placeholder="fa fa-laptop" />
        </label>
        <label className={labelCls}>Mục tiêu mở
          <select data-testid="menu-target" className={inputCls} required value={form.target} onChange={(e) => set('target', e.target.value)}>
            <option value="">==vui lòng chọn==</option>
            <option value="expand">Không có trang</option>
            <option value="iframe">trang khung</option>
            <option value="open">trang bật lên</option>
            <option value="blank">Cửa sổ mới</option>
            <option value="subpage">trang con</option>
            <option value="toplocation">Cửa sổ hiện tại</option>
          </select>
        </label>
        <label className={labelCls}>Thứ tự
          <input data-testid="menu-px" type="number" min={0} step={1} className={inputCls} value={form.px} onChange={(e) => set('px', e.target.value)} />
        </label>
        <label className={`${labelCls} sm:col-span-2`}>Mô tả
          <textarea rows={3} data-testid="menu-desc" className={inputCls} value={form.description} onChange={(e) => set('description', e.target.value)} />
        </label>
        <p className="text-sm text-slate-600 sm:col-span-2" data-testid="menu-organize-note">
          Tổ chức của menu: {form.id
            ? (form.organizeId || 'dùng chung cho mọi tổ chức (OrganizeId trống)')
            : 'hệ thống tự gán theo phiên đăng nhập; quản trị hệ thống tạo menu dùng chung (OrganizeId trống)'}.
          Không nhập tay mã tổ chức tại đây.
        </p>
        <label className="flex min-h-[44px] items-center gap-2 text-sm font-medium text-slate-800">
          <input type="checkbox" className="h-5 w-5" data-testid="menu-zt" checked={form.zt} onChange={(e) => set('zt', e.target.checked)} />
          {ztLabel('1')}
        </label>
        <div className="flex flex-wrap gap-2">
          <button type="submit" className={btnCls} disabled={busy} data-testid="menu-save">Lưu menu</button>
          {form.id ? (
            <button type="button" className={btnGhostCls} disabled={busy} data-testid="menu-delete" onClick={() => void remove()}>Xóa menu</button>
          ) : null}
        </div>
      </form>
    </section>
  );
}

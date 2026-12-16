'use client';

/**
 * dot-162 — nhân viên hiệu lực Sys_Staff qua BFF /api/nhan-vien/sys-staff
 * (EMR.API GetStaffList). Chỉ đọc; lọc từ khóa tại client trên danh sách
 * thật của tổ chức.
 */
import { useMemo, useState } from 'react';
import { DataTable, Field, State, rowsOf, useBff } from './EmrUi';

export function SysStaffClient() {
  const { res, loading } = useBff('/api/nhan-vien/sys-staff');
  const [keyword, setKeyword] = useState('');
  const all = rowsOf(res);
  const rows = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    if (!kw) return all;
    return all.filter((r) =>
      Object.values(r).some((v) => v != null && String(v).toLowerCase().includes(kw)),
    );
  }, [all, keyword]);
  return (
    <div data-testid="sys-staff">
      <div className="mt-4 flex flex-wrap items-end gap-2">
        <Field label="Tìm nhân viên Sys_Staff (mã / họ tên / khoa)" value={keyword} onChange={setKeyword} />
      </div>
      <State
        loading={loading}
        res={res}
        hasData={rows.length > 0}
        emptyText="Không có nhân viên Sys_Staff nào khớp (dữ liệu thật từ EMR.API GetStaffList)."
      />
      {res?.ok ? (
        <p className="mt-2 text-sm text-slate-600" data-testid="sys-staff-count">
          Tổng số: {rows.length}/{all.length} nhân viên hiệu lực
        </p>
      ) : null}
      <DataTable
        rows={rows}
        preferred={['gh', 'Name', 'name', 'DepartmentCode', 'departmentCode', 'zc', 'MobilePhone', 'mobilePhone', 'zt']}
        maxCols={8}
      />
    </div>
  );
}

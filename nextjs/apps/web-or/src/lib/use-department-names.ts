'use client';

import { useEffect, useState } from 'react';
import { parseDepartmentResponse } from './department-dictionary';

/**
 * dot-1623: tải danh mục khoa thật qua BFF /api/dictionary/department
 * (GetsysDepartList lọc org session ở server) để join ks/DeptCode ->
 * tên khoa. Chưa tải/lỗi tải -> null -> cột hiện mã gốc (mẫu cqfs
 * dot-1418 ở lich-mo/dang-ky). Chỉ hiển thị, payload không đổi.
 */
export function useDepartmentNames(): ReadonlyMap<string, string> | null {
  const [names, setNames] = useState<ReadonlyMap<string, string> | null>(null);
  useEffect(() => {
    let alive = true;
    fetch('/api/dictionary/department')
      .then((res) => res.json().catch(() => null))
      .then((json) => {
        if (alive) setNames(parseDepartmentResponse(json));
      })
      .catch(() => {
        if (alive) setNames(null);
      });
    return () => {
      alive = false;
    };
  }, []);
  return names;
}

import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { resolveRootAuthority } from '@/lib/authority';
import { isSeededFakeRootOperator } from '@/lib/module-button-isroot-fake';
import { requireOperator } from '@/lib/require-operator';
import { ModuleButtonClient } from './ModuleButtonClient';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Nút chức năng | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Nút chức năng (ModuleButton) — dot-2400 review vòng 8A (A106-A113):
 * client riêng đúng gốc Index/Form/Organizes (chọn menu -> lưới nút
 * theo moduleId, form kèm ModuleId, panel Ủy quyền cơ sở
 * authType=modulebutton), thay trang generic cũ không gửi
 * moduleId (lưới luôn rỗng), form thiếu ModuleId và AuthAll bắt nhập
 * tay keyValue. Toolbar ghi chỉ IsRoot như gốc.
 * dot-2590 (A111/A113): cờ isRoot trong session login trực tiếp
 * thiếu (authority.ts) nên đọc nguyên cờ phiên hiện root thật
 * thành "chỉ xem" trong khi BFF enrich BuildLoginStatusOpr và
 * cho ghi — UI không trung thực với gate thật. Nay page resolve
 * cùng nguồn BFF; enrich lỗi thì ẩn nút ghi fail-closed nhưng
 * báo "chưa xác minh" thay vì khẳng định không phải root.
 */
export default async function Page() {
  const operator = await requireOperator();
  let isRoot = false;
  let authorityUnknown = false;
  try {
    isRoot = await resolveRootAuthority(operator);
  } catch {
    authorityUnknown = true;
  }
  // dot-2778 (A111/A113 IsRoot fake): operator ZZFAKE chỉ mở
  // panel ủy quyền khi env demo HIS_DEMO_FAKE_ISROOT='1'
  // (production tắt = như non-root); fake không có Tạo/Sửa/Xóa.
  // dot-2782: panel dùng cùng marker seed chặt như BFF (userId
  // Id seed cố định) — không mở panel cho operator ZZFAKE
  // suffix/không seed mà BFF sẽ 403.
  const isFakeRoot = !isRoot && isSeededFakeRootOperator(operator, process.env);
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Nút chức năng</h1>
      <ModuleButtonClient
        isRoot={isRoot}
        canAuthOrgs={isRoot || isFakeRoot}
        isFakeRoot={isFakeRoot}
        authorityUnknown={authorityUnknown}
      />
    </Shell>
  );
}

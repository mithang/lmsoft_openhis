import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { resolveRootAuthority } from '@/lib/authority';
import { fakeRootPanelState } from '@/lib/module-button-isroot-fake';
import { requireOperator } from '@/lib/require-operator';
import { ToChucHero } from '../ToChucPremium';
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
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ moduleId?: string | string[] }>;
}) {
  const operator = await requireOperator();
  // dot-2831 (review150): gốc ModuleButton/Index.cshtml tự nạp
  // GetGridJson theo ?moduleId= của trang menu; bản Next trước
  // đây bỏ qua query, lưới chỉ nạp khi chọn menu tay nên panel
  // ủy quyền không tới được nếu bước chọn/fetch lệch nhịp
  // (r149). moduleId hợp lệ (chuỗi thật, không '*'/phẩy/trắng,
  // ≤200 như recordIdText client) mới preselect + tự nạp;
  // lệch thì bỏ qua như chưa chọn, không đoán menu.
  const rawModuleId = (await searchParams).moduleId;
  const moduleIdText = typeof rawModuleId === 'string' ? rawModuleId.trim() : '';
  const initialModuleId =
    moduleIdText &&
    moduleIdText !== '*' &&
    moduleIdText.length <= 200 &&
    !/[\s,]/.test(moduleIdText)
      ? moduleIdText
      : '';
  let isRoot = false;
  let authorityUnknown = false;
  try {
    isRoot = await resolveRootAuthority(operator);
  } catch {
    authorityUnknown = true;
  }
  // dot-2778 (A111/A113 IsRoot fake): operator ZZFAKE chỉ mở
  // panel ủy quyền khi env demo HIS_DEMO_FAKE_ISROOT='1'
  // (production tắt = như non-root); dot-2858 fake chỉ Sửa
  // form đúng nút test2, không Tạo/Xóa/sửa nút khác.
  // dot-2782: panel dùng cùng marker seed chặt như BFF (userId
  // Id seed cố định) — không mở panel cho operator ZZFAKE
  // suffix/không seed mà BFF sẽ 403.
  // dot-2831: trạng thái 3 mức — marker seed có mà env demo
  // chưa bật ở process page server thì banner khóa tường minh
  // (fail-closed, không mở panel) thay vì "chỉ xem" chung
  // chung không chẩn đoán được như r149.
  const panelState = isRoot ? 'none' : fakeRootPanelState(operator, process.env);
  const isFakeRoot = panelState === 'demo_enabled';
  const fakeRootEnvOff = panelState === 'marker_env_off';
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      {/* Mẫu 3 S3: đầu trang trắng nghiêm túc (chỉ trình bày). */}
      <ToChucHero
        icon="nut"
        description="Chọn menu để xem và quản trị các nút chức năng thuộc menu đó, kèm ủy quyền cơ sở theo từng nút. Thao tác ghi theo đúng quyền của tài khoản hiện tại."
        chips={['Nút theo menu', 'Ủy quyền cơ sở', 'Theo quyền tài khoản', 'Dữ liệu thật từ hệ thống gốc']}
      >
        <h1 className="text-2xl font-bold text-slate-900">Nút chức năng</h1>
      </ToChucHero>
      {/* Mẫu 3 S3: phạm vi full màn hình riêng nhóm Tổ chức. */}
      <div className="tc5-scope w-full max-w-none">
      <ModuleButtonClient
        isRoot={isRoot}
        canAuthOrgs={isRoot || isFakeRoot}
        isFakeRoot={isFakeRoot}
        fakeRootEnvOff={fakeRootEnvOff}
        initialModuleId={initialModuleId}
        authorityUnknown={authorityUnknown}
      />
    </div>
    </Shell>
  );
}

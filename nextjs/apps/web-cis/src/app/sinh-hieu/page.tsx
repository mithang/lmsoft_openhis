import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { CisWorkspace } from '@/components/CisWorkspace';
import { CisWriteForm } from '@/components/CisWriteForm';
import { getOrgList } from '@/lib/baseapi';
import { requireOperator } from '@/lib/require-operator';
import { resolveTemperatureSheetOrgName } from '@/lib/temperature-sheet';

export const dynamic = 'force-dynamic';

/**
 * /sinh-hieu — Sinh hiệu nội trú.
 * Gốc .NET: InpatientVitalSignsController (17 action)
 * dot-1499: header phiếu nhiệt độ — tên cơ sở từ danh sách tổ chức DB
 * khớp tổ chức phiên (dot-1465), không đọc/bịa cấu hình tên cơ sở của
 * backend; thiếu nguồn thật hiện panel chặn tường minh. Phần vẽ biểu
 * đồ nhiệt độ gốc vẫn chưa chuyển đổi, chỉ header phiếu ở vòng này.
 */
export default async function SinhHieuPage() {
  const operator = await requireOperator();
  const orgs = await getOrgList(operator).catch(() => null);
  const sheetOrg = resolveTemperatureSheetOrgName(orgs, operator);
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Sinh hiệu nội trú</h1>
      <p className="mt-1 text-sm text-slate-600">Hiệu nội trú: nhập, theo dõi, cảnh báo ngoài khoảng tham chiếu — giá trị nguy kịch là cảnh báo cố định.</p>
      {sheetOrg.status === 'ok' ? (
        <section
          aria-label="Đầu phiếu nhiệt độ"
          data-testid="temperature-sheet-header"
          className="mt-4 rounded-md border border-slate-200 bg-white p-4 text-center"
        >
          <h2 className="text-lg font-bold text-slate-900">{sheetOrg.name}</h2>
          <p className="mt-1 text-sm font-semibold text-slate-700">Phiếu theo dõi 3 chỉ số</p>
        </section>
      ) : (
        <BlockedPanel
          kind="BLOCKED-NO-API"
          title="Chưa có tên cơ sở thật cho đầu phiếu nhiệt độ"
          endpoint={
            sheetOrg.reason === 'org-ambiguous'
              ? 'Danh sách tổ chức có nhiều bản ghi cùng khớp cơ sở của phiên đăng nhập nhưng khác nhau (nhiều tổ chức con cùng thuộc cơ sở gốc mà không có tổ chức gốc khớp chính xác, hoặc trùng mã tổ chức gốc với tên/cơ sở gốc khác nhau); cổng mới không chọn tên theo thứ tự danh sách để tránh in sai cơ sở trên phiếu.'
              : 'Tên cơ sở trên phiếu gốc lấy từ cấu hình máy chủ; cổng mới chỉ hiện tên tra từ danh sách tổ chức trong hệ thống gốc khớp cơ sở của phiên đăng nhập, không tự đặt tên thay thế.'
          }
          unlock={
            sheetOrg.reason === 'org-ambiguous'
              ? 'Kiểm tra/khử trùng danh sách tổ chức của hệ thống gốc để chỉ còn một tổ chức gốc khớp chính xác mã cơ sở của phiên (các bản trùng giống hệt nhau vẫn dùng được); đầu phiếu sẽ hiện tự động.'
              : 'Kiểm tra danh sách tổ chức của hệ thống gốc và cơ sở gắn với tài khoản đăng nhập; có tên thật khớp phiên thì đầu phiếu hiện tự động.'
          }
        />
      )}
      <CisWorkspace slug="sinh-hieu" />
      <CisWriteForm slug="sinh-hieu" />
    </Shell>
  );
}

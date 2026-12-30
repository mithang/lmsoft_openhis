import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { DuLieuHero, DuLieuSection } from '../DuLieuPremium';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Quản lý thuốc đơn điện tử | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * Đơn thuốc điện tử (SysMedicineElectronicPrescription) — dot-147 Base parity: trang thật chỉ đọc qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 * dot-2853 review153 (A296): bỏ note stale về cột zt (demo đã
 * seed ZZFAKE139/153, lọc zt đọc được); residual thật là Đồng bộ
 * YiBao ngoài portal — xem docs/fake-seed-zzfake153.md.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      {/* dot-3309 premium dữ liệu cơ bản: hero phẳng một màu + badge nhóm +
          thẻ tóm tắt trình bày (không bịa số) theo mẫu trang chủ. */}
      <DuLieuHero
        badge="Dữ liệu cơ bản · Dược"
        icon="bao-hiem"
        title="Quản lý thuốc đơn điện tử"
        highlights={[
          { label: 'Phạm vi', value: 'Thuốc đơn điện tử quốc gia' },
          { label: 'Nguồn dữ liệu', value: 'Dữ liệu thật từ hệ thống gốc' },
          { label: 'Thao tác', value: 'Chỉ đọc' },
        ]}
      >
        <p>Danh mục thuốc đơn điện tử quốc gia — tra cứu theo tên thuốc, mã bảo hiểm y tế quốc gia, loại thuốc và cờ hiệu lực. Dữ liệu thật qua hệ thống gốc, chỉ đọc đúng thao tác gốc.</p>
      </DuLieuHero>
      <DuLieuSection icon="bao-hiem" eyebrow="Tra cứu danh mục">
      <BaseCrudClient config={{ title: "Quản lý thuốc đơn điện tử", description: "Danh mục thuốc đơn điện tử quốc gia: tra cứu theo tên thuốc, mã BHYT quốc gia, loại thuốc và cờ hiệu lực. Dữ liệu thật qua API gốc — chỉ đọc đúng thao tác gốc.", listAction: 'SysMedicineElectronicPrescription_GetGridJson', idField: 'medListCodg', fields: [{ name: 'medListCodg', label: 'Mã danh mục y tế' }, { name: 'natDrugNo', label: 'Số hiệu thuốc quốc gia' }, { name: 'genname', label: 'Tên chung' }, { name: 'prodname', label: 'Tên thương mại' }, { name: 'regName', label: 'Tên đăng ký', hideInForm: true }, { name: 'listType', label: 'Loại danh mục', hideInForm: true }, { name: 'listTypeName', label: 'Tên loại danh mục', hideInForm: true }, { name: 'specName', label: 'Tên quy cách', hideInForm: true }, { name: 'prdrName', label: 'Nhà sản xuất', hideInForm: true }, { name: 'aprvno', label: 'Số đăng ký', hideInForm: true }, { name: 'dosformName', label: 'Tên dạng bào chế', hideInForm: true }, { name: 'minPacunt', label: 'Đơn vị đóng gói nhỏ nhất', hideInForm: true }, { name: 'minPacCnt', label: 'Số lượng đóng gói nhỏ nhất', hideInForm: true }, { name: 'minPrepunt', label: 'Đơn vị bào chế nhỏ nhất', hideInForm: true }, { name: 'poolareaNo', label: 'Mã vùng quỹ chung', hideInForm: true }, { name: 'poolareaName', label: 'Tên vùng quỹ chung', hideInForm: true }, { name: 'dualchnlFlag', label: 'Cờ hai kênh', hideInForm: true }, { name: 'begntime', label: 'Thời gian bắt đầu', hideInForm: true }, { name: 'endtime', label: 'Thời gian kết thúc', hideInForm: true }], note: "Gốc chỉ đọc — không có thêm/sửa/xóa để mở. Nút Đồng bộ gốc gọi agent YiBao cục bộ (127.0.0.1:33333) chưa tích hợp vào portal — đồng bộ danh mục quốc gia thực hiện ngoài portal theo quy trình BHYT; tra cứu theo tên thuốc, mã BHYT quốc gia, loại thuốc và cờ hiệu lực dùng dữ liệu hiện có trong hệ thống.", hideKeyword: true, searchFields: [{ name: 'genname', label: 'Tên thuốc', placeholder: '' }, { name: 'medListCodg', label: 'Mã BHYT quốc gia', placeholder: '' }, { name: 'listType', label: 'Loại thuốc', type: 'select', options: [{ value: '', label: 'Tất cả' }, { value: '101', label: 'Thuốc Tây y và thuốc thành phẩm Đông y' }, { value: '102', label: 'Thuốc thang Đông y' }] }, { name: 'zt', label: 'Cờ hiệu lực', type: 'select', options: [{ value: '', label: 'Tất cả' }, { value: '0', label: 'Vô hiệu' }, { value: '1', label: 'Hiệu lực' }] }] }} />
      </DuLieuSection>
    </Shell>
  );
}

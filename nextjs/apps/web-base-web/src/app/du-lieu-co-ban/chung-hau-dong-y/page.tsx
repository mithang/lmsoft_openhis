import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';
import { PremiumCatalogCard, PremiumCatalogHero } from '../PremiumCatalogHero';
import { PremiumGuideStrip } from '../../danh-muc-thuoc/PremiumGuideStrip';

export const metadata: Metadata = {
  title: 'Chứng hậu Đông y | Base Web',
};

export const dynamic = 'force-dynamic';

/**
 * Chứng hậu Đông y (SysTCMSyndrome) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 *
 * Vòng 23 S1 (LC-090..094): bỏ field AllowEdit suy từ OrganizeId
 * (dot-1856 lấy từ lưới HOSP non-Areas). Lưới gốc Base Web
 * SysTCMSyndrome/Index không có cột AllowEdit, btn_edit chỉ kiểm
 * đã chọn bản ghi; SubmitForm gốc ép OrganizeId="*" nên chứng
 * hậu dùng chung (kể cả hàng ZZFAKE vừa tạo) sửa/vô hiệu được
 * tại portal này — cùng kết luận vòng 20 S1 cho ItemsData.
 * Lưới đọc theo tổ chức phiên ở BFF (base-bff.ts) để hàng thật
 * thuộc cơ sở hiện tại không bị orgScope="*" che mất.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <PremiumCatalogHero
        eyebrow="Viet HIS — Dữ liệu cơ bản"
        title="Chứng hậu Đông y"
        intro="Danh mục chứng hậu theo y học cổ truyền: mã, tên chứng hậu và mã vần. Lưới hiện chứng hậu dùng chung toàn hệ thống cùng chứng hậu của cơ sở hiện tại."
        note="Dữ liệu thật qua API gốc · Đọc và ghi đúng thao tác gốc · Thêm, sửa và vô hiệu chứng hậu dùng chung ngay tại trang này."
      />
      <PremiumCatalogCard label="Chứng hậu Đông y">
        <PremiumGuideStrip
          steps={[
            'Tìm chứng hậu theo tên, mã hoặc mã đầu chữ trước khi thêm mới.',
            'Chọn một bản ghi rồi bấm Sửa để sửa hoặc đổi trạng thái hiệu lực.',
            'Kiểm tra mã vần tự sinh từ tên chứng hậu trước khi lưu.',
          ]}
          emptyHint="Nếu bảng trống, hãy xóa từ khóa tìm kiếm. Nếu hiện lỗi tải dữ liệu, bấm Thử lại trong khung lỗi trước khi thêm chứng hậu mới."
        />
        <BaseCrudClient config={{ title: "Chứng hậu Đông y", description: "Chứng hậu Đông y: mã + tên chứng hậu theo y học cổ truyền. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'SysTCMSyndrome_GetGridJson', idField: 'zhId', keywordPlaceholder: 'Tên/Mã/Mã đầu chữ', fields: [{ name: 'zhCode', label: 'Mã chứng hậu' , required: true, placeholder: 'Vui lòng nhập mã'}, { name: 'zhmc', label: 'Tên chứng hậu' , required: true, placeholder: 'Vui lòng nhập tên'}, { name: 'py', label: 'Mã vần' , required: true, autoFrom: 'zhmc' }, { name: 'wb', label: 'Mã ngũ bút' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'SysTCMSyndrome_GetFormJson', submitAction: 'SysTCMSyndrome_SubmitForm' }} />
      </PremiumCatalogCard>
    </Shell>
  );
}

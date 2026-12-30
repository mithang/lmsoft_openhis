import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { DuLieuAmberNote, DuLieuHero, DuLieuSection } from '../DuLieuPremium';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { DiagnoseLookup } from '@/components/DiagnoseLookup';
import { requireOperator } from '@/lib/require-operator';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Danh mục chẩn đoán | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * /du-liệu-co-ban/chan-doan — Danh mục chẩn đoán (dot-119 #131, research-15).
 * Trước đây stub BLOCKED-NO-API (SysDiagnosis Base HOSP 5233); nay bảng chỉ-đọc
 * qua BFF /api/danh-muc/chan-doan ← WebAPI.Manage 8016
 * POST api/lis/HisDiagnoseQuery (app-token His.NextJS → API.Manage),
 * 37781 dòng thật đã probe lại ở probe-gate dot-119. Mẫu CIS dot-72/102:
 * BFF cache full list tối đa 60 giây, lọc keyword + phân trang server-side,
 * trình duyệt chỉ nhận 15 dòng/trang.
 *
 * GIỚI HẠN TRUNG THỰC:
 * - Chỉ đọc — thêm/sửa/xóa chẩn đoán chờ quyết ghi #1, không nút giả.
 * - Tên chẩn đoán tiếng Trung giữ nguyên văn như dữ liệu gốc, không tự dịch.
 * - Cột ZDDM_ICD10 của API bằng đúng ZDDM ở cả 37781 dòng — không phải bảng
 *   map sang mã ICD-10 quốc tế.
 * - Danh mục lẫn mã hội chứng Đông y (ZY/ZZ, vd ZYXH20) — hiện đúng mã gốc,
 *   endpoint không phân biệt Đông y/Tây y.
 */
export default async function ChanDoanPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      {/* dot-3309 premium dữ liệu cơ bản: hero phẳng một màu + badge nhóm +
          thẻ tóm tắt trình bày (không bịa số) theo mẫu trang chủ. */}
      <DuLieuHero
        badge="Dữ liệu cơ bản · Lâm sàng"
        icon="chan-doan"
        title="Danh mục chẩn đoán"
        highlights={[
          { label: 'Phạm vi', value: 'Mã chẩn đoán gốc' },
          { label: 'Tra cứu', value: 'Chỉ đọc theo mã hoặc tên' },
          { label: 'Quản trị', value: 'Chẩn đoán · Phẫu thuật' },
        ]}
      >
        <p>
        Tra cứu mã chẩn đoán theo mã hoặc tên — dữ liệu thật từ hệ thống gốc, chỉ đọc, 15
        dòng/trang. Tên chẩn đoán tiếng Trung giữ nguyên văn như dữ liệu gốc.
        </p>
      </DuLieuHero>
      <DuLieuAmberNote>
        Lưu ý: cột mã ICD-10 của API (ZDDM_ICD10) bằng đúng mã gốc ZDDM ở toàn bộ danh mục, không phải bảng map
        sang ICD-10 quốc tế; danh mục có lẫn mã hội chứng Đông y (ZY/ZZ), hiện đúng mã gốc. Thêm/sửa chẩn đoán
        ở mục quản trị bên dưới.
      </DuLieuAmberNote>
      <DuLieuSection icon="chan-doan" eyebrow="Tra cứu" title="Tra cứu chẩn đoán" description="Tìm mã chẩn đoán theo mã hoặc tên trong phần tra cứu chỉ đọc.">
        <DiagnoseLookup />
      </DuLieuSection>
      <DuLieuSection icon="chan-doan" eyebrow="Quản trị danh mục">
      <BaseCrudClient config={{ title: "Quản trị chẩn đoán", keywordPlaceholder: 'Tên/Mã/Mã đầu chữ', description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'SysDiagnosis_GetGridJson', idField: 'zdId', fields: [{ name: 'zdmc', label: 'Tên chẩn đoán bản quốc gia lâm sàng', required: true, placeholder: 'Vui lòng nhập tên' }, { name: 'zdCode', label: 'Mã chẩn đoán bản quốc gia lâm sàng', required: true, placeholder: 'Vui lòng nhập mã' }, { name: 'zdlx', label: 'Loại chẩn đoán', type: 'select', dictCode: 'DiagnosisType' }, { name: 'icd10', label: 'ICD10', placeholder: '' }, { name: 'icd10fjm', label: 'ICD10 Mã bổ sung', placeholder: '' }, { name: 'py', label: 'Mã đầu chữ', required: true, placeholder: '' }, { name: 'zdmc_yb', label: 'Chẩn đoán bản BHYT', placeholder: '' }, { name: 'zdCode_yb', label: 'Mã bản BHYT', placeholder: '' }, { name: 'wb', label: 'Mã Wubi', hideInTable: true, placeholder: '' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', hideInTable: true, placeholder: '' }, { name: 'zt', label: 'Hiệu lực' }, { name: 'mxb', label: 'Bệnh mạn tính', type: 'checkbox', defaultValue: '1', hideInTable: true }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'SysDiagnosis_GetFormJson', submitAction: 'SysDiagnosis_SubmitForm' }} />
      </DuLieuSection>
      <DuLieuSection icon="chan-doan" eyebrow="Quản trị danh mục">
      <BaseCrudClient config={{ title: "Quản trị phẫu thuật", keywordPlaceholder: 'Tên/Mã/Mã đầu chữ', description: "Danh mục phẫu thuật đọc/ghi thật qua API gốc, đúng lưới/biểu mẫu phẫu thuật gốc (chỉ tạo mới/sửa, không xóa).", listAction: 'SysDiagnosis_SurgeryGetGridJson', idField: 'id', fields: [{ name: 'ssm', label: 'Mã bản quốc gia lâm sàng', required: true, placeholder: 'Vui lòng nhập mã' }, { name: 'ssmc', label: 'Tên bản quốc gia lâm sàng', hideInForm: true }, { name: 'ssmc', label: 'Tên phẫu thuật bản quốc gia lâm sàng', required: true, hideInTable: true, placeholder: 'Vui lòng nhập tên' }, { name: 'ssmc_yb', label: 'Tên phẫu thuật bản BHYT', hideInForm: true }, { name: 'ssm_yb', label: 'Mã phẫu thuật bản BHYT', hideInForm: true }, { name: 'ssm_yb', label: 'Mã phẫu thuật BHYT', hideInTable: true, placeholder: '' }, { name: 'ssmc_yb', label: 'Tên phẫu thuật BHYT', hideInTable: true, placeholder: '' }, { name: 'ssjb', label: 'Cấp phẫu thuật', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: '1' }, { value: '2', label: '2' }, { value: '3', label: '3' }] }, { name: 'sslx', label: 'Loại phẫu thuật', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '0', label: 'Loại chẩn đoán' }, { value: '1', label: 'Loại điều trị' }, { value: '2', label: 'Loại thủ thuật' }, { value: '3', label: 'Phẫu thuật' }] }, { name: 'pym', label: 'Mã đầu chữ', required: true, placeholder: '' }, { name: 'zt', label: 'Hiệu lực' }], formAction: 'SysDiagnosis_SurgeryUpGetGridJson', submitAction: 'SysDiagnosis_SurSubmitForm' }} />
      </DuLieuSection>
    </Shell>
  );
}

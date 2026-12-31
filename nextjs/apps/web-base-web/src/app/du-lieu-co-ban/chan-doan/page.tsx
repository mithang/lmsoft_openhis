import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { DiagnoseLookup } from '@/components/DiagnoseLookup';
import { requireOperator } from '@/lib/require-operator';
import { PremiumCatalogCard, PremiumCatalogHero } from '../PremiumCatalogHero';

export const metadata: Metadata = {
  title: 'Danh mục chẩn đoán hệ thống | Base Web',
};

export const dynamic = 'force-dynamic';

/**
 * /du-lieu-co-ban/chan-doan — Danh mục chẩn đoán hệ thống (dot-119 #131, research-15).
 * Trước đây stub BLOCKED-NO-API (SysDiagnosis Base Web 5238); nay bảng chỉ-đọc
 * qua BFF /api/danh-muc/chan-doan ← WebAPI.Manage 8016
 * POST api/lis/HisDiagnoseQuery (app-token His.NextJS → API.Manage),
 * 37781 dòng thật đã probe lại ở probe-gate dot-119. Mẫu CIS dot-72/102:
 * BFF cache full list tối đa 60 giây, lọc keyword + phân trang server-side,
 * trình duyệt chỉ nhận 15 dòng/trang.
 *
 * GIỚI HẠN TRUNG THỰC:
 * - Phần tra cứu phía trên chỉ đọc; thêm/sửa thật ở mục Quản trị chẩn đoán
 *   bên dưới qua SysDiagnosis_GetGridJson/GetFormJson/SubmitForm gốc.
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
      <PremiumCatalogHero
        eyebrow="Viet HIS — Dữ liệu cơ bản"
        title="Danh mục chẩn đoán hệ thống"
        intro={
          <>
            Tra cứu mã chẩn đoán theo mã hoặc tên ở phần chỉ đọc phía trên — dữ liệu thật từ hệ
            thống gốc, 15 dòng/trang. Tên chẩn đoán tiếng Trung giữ nguyên văn như dữ liệu gốc.
          </>
        }
        note="Lưu ý: cột mã ICD-10 của API (ZDDM_ICD10) bằng đúng mã gốc ZDDM ở toàn bộ danh mục, không phải bảng đối chiếu sang ICD-10 quốc tế; danh mục có lẫn mã hội chứng Đông y (ZY/ZZ), hiện đúng mã gốc. Thêm/sửa chẩn đoán ở mục quản trị bên dưới."
      />
      <PremiumCatalogCard label="Tra cứu chẩn đoán">
        <DiagnoseLookup />
      </PremiumCatalogCard>
      <BaseCrudClient config={{ title: "Quản trị chẩn đoán", description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'SysDiagnosis_GetGridJson', idField: 'zdId', keywordPlaceholder: 'Tên/Mã/Mã đầu chữ', fields: [{ name: 'zdCode', label: 'Mã chẩn đoán' , required: true, placeholder: 'Vui lòng nhập mã'}, { name: 'zdmc', label: 'Tên chẩn đoán' , required: true, placeholder: 'Vui lòng nhập tên'}, { name: 'zdlx', label: 'Loại chẩn đoán', type: 'select', codeSelector: { action: 'ItemsData_GetSelectJson', params: { code: 'DiagnosisType' }, valueFields: ['id'], labelFields: ['text'] } }, { name: 'icd10', label: 'ICD-10' }, { name: 'icd10fjm', label: 'ICD-10 mã bổ sung' }, { name: 'zdmc_yb', label: 'Chẩn đoán bản BHYT' }, { name: 'zdCode_yb', label: 'Mã bản BHYT' }, { name: 'py', label: 'Mã vần' , required: true, autoFrom: 'zdmc' }, { name: 'wb', label: 'Mã ngũ bút' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }, { name: 'mxb', label: 'Bệnh mạn tính', type: 'checkbox', defaultValue: '1', hideInTable: true }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'SysDiagnosis_GetFormJson', submitAction: 'SysDiagnosis_SubmitForm' }} />
    </Shell>
  );
}

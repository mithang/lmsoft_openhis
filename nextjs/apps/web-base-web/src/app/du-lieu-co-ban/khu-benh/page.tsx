import type { Metadata } from 'next';
import { requireOperator } from '@/lib/require-operator';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { CatalogClient } from '../CatalogClient';
import { CatalogPageShell } from '../CatalogPageShell';

export const metadata: Metadata = {
  title: 'Khu bệnh | Base Web',
};

export const dynamic = 'force-dynamic';

/**
 * Khu bệnh (GetsysPatiAreaList) — 3 dòng thật qua BaseAPI POST api/organize/GetsysPatiAreaList,
 * kèm quan hệ khu theo khoa (GetsysWardDeptRelation) — 4 dòng thật.
 * Cột thật khu bệnh: bqCode / bqmc / py. Cột thật quan hệ: ks / ksmc / bq / bqmc.
 * Endpoint quan hệ chỉ nhận OrganizeId (không nhận DeptId).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <CatalogPageShell
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Khu bệnh"
      intro={
        <>
          Danh sách khu bệnh nội trú và quan hệ khu theo khoa — dùng khi xếp giường bệnh nhân
          nội trú. Dữ liệu thật từ hệ thống gốc.
        </>
      }
    >
      <CatalogClient
        slug="khu-benh"
        testId="khu-benh"
        caption="Danh sách khu bệnh"
        searchKeys={['bqmc', 'bqCode', 'py']}
        searchPlaceholder="Tìm kiếm khu bệnh (tên / mã / mã vần)"
        columns={[
          { key: 'bqCode', header: 'Mã khu', mono: true },
          { key: 'bqmc', header: 'Tên khu bệnh' },
          { key: 'py', header: 'Mã vần', mono: true },
        ]}
        rowKeyFields={['bqId']}
        source="Dữ liệu thật từ hệ thống gốc."
      />

      <h2 className="mt-8 w-full max-w-none border-t border-[#d0d7de] bg-white pt-6 text-lg font-bold text-[#1f2a33] shadow-none">Khu theo khoa</h2>
      <p className="mt-1 w-full max-w-none text-sm leading-relaxed text-[#425466]">
        Quan hệ khoa — khu bệnh. API gốc chỉ nhận mã tổ chức nên bảng liệt kê toàn bộ quan hệ
        của tổ chức hiện tại.
      </p>
      <div className="mt-4 w-full min-w-0 max-w-none bg-white shadow-none">
        <CatalogClient
          slug="khu-theo-khoa"
          testId="khu-theo-khoa"
          caption="Danh sách quan hệ khu theo khoa"
          searchKeys={['ksmc', 'ks', 'bqmc', 'bq']}
          searchPlaceholder="Tìm kiếm quan hệ (tên khoa / tên khu / mã)"
          columns={[
            { key: 'ks', header: 'Mã khoa', mono: true },
            { key: 'ksmc', header: 'Tên khoa' },
            { key: 'bq', header: 'Mã khu', mono: true },
            { key: 'bqmc', header: 'Tên khu bệnh' },
          ]}
          rowKeyFields={['ks', 'bq']}
          source="Dữ liệu thật từ hệ thống gốc."
        />
      </div>
      <BaseCrudClient config={{ title: "Quản trị khu bệnh", description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'Ward_GetGridJson', idField: 'bqId', keywordPlaceholder: 'Tên/Mã/Mã đầu chữ', fields: [{ name: 'bqCode', label: 'Mã khu bệnh' , required: true, placeholder: 'Vui lòng nhập mã'}, { name: 'bqmc', label: 'Tên khu bệnh' , required: true, placeholder: 'Vui lòng nhập tên'}, { name: 'py', label: 'Mã vần' , required: true, autoFrom: 'bqmc' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'kzr_gh', label: 'Trưởng khoa', type: 'select', codeSelector: { action: 'Ward_Selectzccx', params: { xz: '1' }, valueFields: ['gh'], labelFields: ['Name'] } }, { name: 'hsz_gh', label: 'Y tá trưởng', type: 'select', codeSelector: { action: 'Ward_Selectzccx', params: { xz: '2' }, valueFields: ['gh'], labelFields: ['Name'] } }, { name: 'kfzlsz_gh', label: 'Trưởng kỹ thuật viên phục hồi chức năng', type: 'select', codeSelector: { action: 'Ward_Selectzccx', params: { xz: '3' }, valueFields: ['gh'], labelFields: ['Name'] } }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'Ward_GetFormJson', submitAction: 'Ward_SubmitForm' }} />
    </CatalogPageShell>
  );
}

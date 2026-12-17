import { requireOperator } from '@/lib/require-operator';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { CatalogClient } from '../CatalogClient';
import { CatalogPageShell } from '../CatalogPageShell';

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
          Danh sách 3 khu bệnh nội trú và quan hệ khu theo khoa (4 dòng) — dùng khi xếp giường bệnh nhân
          nội trú. Dữ liệu thật qua BaseAPI <code>POST api/organize/GetsysPatiAreaList</code> và{' '}
          <code>POST api/organize/GetsysWardDeptRelation</code>.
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
        source="BaseAPI POST api/organize/GetsysPatiAreaList qua BFF GET /api/danh-muc/khu-benh."
      />

      <h2 className="mt-8 text-lg font-semibold text-slate-900">Khu theo khoa</h2>
      <p className="mt-1 text-sm text-slate-600">
        Quan hệ khoa — khu bệnh (4 dòng). Endpoint chỉ nhận OrganizeId nên bảng liệt kê toàn bộ quan hệ
        của tổ chức hiện tại.
      </p>
      <div className="mt-4">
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
          source="BaseAPI POST api/organize/GetsysWardDeptRelation qua BFF GET /api/danh-muc/khu-theo-khoa."
        />
      </div>
      <BaseCrudClient config={{ title: "Quản trị khu bệnh", description: "Đọc/ghi thật qua BaseController (Ward) trên HOSP.API, đúng action gốc .NET Base. Phần đọc phía trên giữ nguyên.", listAction: 'Ward_GetGridJson', idField: 'bqId', fields: [{ name: 'bqCode', label: 'Mã khu bệnh' , required: true}, { name: 'bqmc', label: 'Tên khu bệnh' , required: true}, { name: 'py', label: 'Mã vần' , required: true}, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }], formAction: 'Ward_GetFormJson', submitAction: 'Ward_SubmitForm' }} />
    </CatalogPageShell>
  );
}

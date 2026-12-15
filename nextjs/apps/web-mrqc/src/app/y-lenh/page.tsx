import { Shell } from '@/components/Shell';
import { ManageBrowse } from '@/components/ManageBrowse';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /y-lenh — Y lệnh bệnh nhân trung tâm (dot-60 #4, GetDoctorsAdviceRecord).
 * Dữ liệu thật từ WebAPI.Manage 8016 qua app-token AuthCenter. Chỉ đọc.
 * Mặc định zyh=01000, yzlx=cq (y lệnh dài hạn — đã probe PASS, 4 dòng).
 * Lưu ý dữ liệu (không phải lỗi UI): vendor trả Yzlb là chuỗi mojibake "Dài h?n"
 * (ký tự "ạ" đã bị thay bằng "?" ngay trong JSON trả về) và tên thuốc/y lệnh còn
 * tiếng Trung gốc (vd. 藿香正气软胶囊) — hiển thị đúng như API trả, không tự dịch/sửa.
 */
export default async function DoctorAdvicePage({ searchParams }: { searchParams: Promise<{ zyh?: string }> }) {
  const sp = await searchParams;
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Y lệnh bệnh nhân trung tâm</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh sách y lệnh của một bệnh nhân theo số nhập viện (zyh) và loại y lệnh (yzlx). Dữ liệu thật
        từ WebAPI.Manage (cổng 8016) qua app-token AuthCenter — tổ chức demo, chỉ đọc, không ghi.
      </p>
      <p className="mt-1 text-sm text-amber-800">
        Lưu ý dữ liệu gốc: loại y lệnh hiển thị &quot;Dài h?n&quot; là mojibake từ API (ký tự
        &quot;ạ&quot; đã bị thay bằng &quot;?&quot; ngay trong JSON trả về), tên thuốc còn tiếng Trung
        gốc (vd. 藿香正气软胶囊) — hiển thị đúng như API trả, không tự dịch.
      </p>
      <ManageBrowse
        apiPath="/api/qc/y-lenh"
        defaultParams={{ zyh: sp.zyh ?? '01000', yzlx: 'cq' }}
        fields={[
          {
            name: 'zyh',
            label: 'Số nhập viện (zyh)',
            placeholder: 'vd. 01000',
          },
          {
            name: 'yzlx',
            label: 'Loại y lệnh (yzlx)',
            options: [
              { value: 'cq', label: 'cq — Dài hạn' },
              { value: 'ls', label: 'ls — Tạm thời' },
              { value: 'dr', label: 'dr — Trong ngày' },
              { value: 'zx', label: 'zx — Đang thực hiện' },
            ],
          },
        ]}
        columns={[
          { key: 'Yzlb', label: 'Loại y lệnh', field: 'Yzlb' },
          { key: 'Yzmc', label: 'Tên y lệnh / thuốc', field: 'Yzmc' },
          { key: 'Yzjl', label: 'Liều lượng', field: 'Yzjl' },
          { key: 'Yfmc', label: 'Cách dùng', field: 'Yfmc' },
          { key: 'Yzpcmc', label: 'Tần suất', field: 'Yzpcmc' },
          { key: 'Kssj', label: 'Bắt đầu', field: 'Kssj' },
        ]}
        details={[
          { key: 'Yzlb', label: 'Loại y lệnh (Yzlb)', field: 'Yzlb' },
          { key: 'Yzlx', label: 'Loại y lệnh (Yzlx)', field: 'Yzlx' },
          { key: 'Yzmc', label: 'Tên y lệnh / thuốc', field: 'Yzmc' },
          { key: 'Yzjl', label: 'Liều lượng', field: 'Yzjl' },
          { key: 'Yfmc', label: 'Cách dùng', field: 'Yfmc' },
          { key: 'Yzpcmc', label: 'Tần suất', field: 'Yzpcmc' },
          { key: 'Sl', label: 'Số lượng', field: 'Sl' },
          { key: 'Zycldw', label: 'Đơn vị', field: 'Zycldw' },
          { key: 'Xmdm', label: 'Mã thuốc (Xmdm)', field: 'Xmdm' },
          { key: 'Ysmc', label: 'Bác sĩ kê', field: 'Ysmc' },
          { key: 'Kssj', label: 'Bắt đầu', field: 'Kssj' },
          { key: 'Tzsj', label: 'Dừng', field: 'Tzsj' },
          { key: 'Zxr', label: 'Người thực hiện', field: 'Zxr' },
          { key: 'Zxsj', label: 'Giờ thực hiện', field: 'Zxsj' },
          { key: 'Shsj', label: 'Giờ duyệt', field: 'Shsj' },
          { key: 'Yzzt', label: 'Trạng thái (Yzzt)', field: 'Yzzt' },
        ]}
        rowKeyFields={['Xmdm', 'Kssj']}
        caption="Danh sách y lệnh"
        emptyTitle="Không tìm thấy y lệnh nào"
        emptyDescription="Bệnh nhân này chưa có y lệnh loại đã chọn, hoặc số nhập viện (zyh) không đúng. Thử zyh=01000, yzlx=cq (y lệnh dài hạn, demo có 4 dòng)."
        searchLabel="Tìm y lệnh"
      />
    </Shell>
  );
}

import type { Metadata } from 'next';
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
export const metadata: Metadata = {
  title: 'Y lệnh bệnh nhân trung tâm — MRQC | Viet HIS',
};

export default async function DoctorAdvicePage({ searchParams }: { searchParams: Promise<{ zyh?: string }> }) {
  const sp = await searchParams;
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Y lệnh bệnh nhân trung tâm</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh sách y lệnh của một bệnh nhân theo số nhập viện và loại y lệnh. Dữ liệu thật
        từ hệ thống gốc, kết nối bằng quyền truy cập của hệ thống — chỉ đọc, không ghi.
      </p>
      <p className="mt-1 text-sm font-medium text-slate-700">
        Lưu ý dữ liệu gốc: nếu loại y lệnh hiển thị &quot;Dài h?n&quot; thì đó là lỗi mã hóa ký tự từ hệ thống gốc (ký tự
        &quot;ạ&quot; đã bị thay bằng &quot;?&quot; ngay trong dữ liệu trả về), tên thuốc còn tiếng Trung
        gốc — hiển thị đúng như hệ thống gốc trả, không tự dịch.
      </p>
      <ManageBrowse
        apiPath="/api/qc/y-lenh"
        defaultParams={{ zyh: sp.zyh ?? '01000', yzlx: 'cq' }}
        fields={[
          {
            name: 'zyh',
            label: 'Số nhập viện',
            code: true,
            placeholder: 'Ví dụ: 01000',
          },
          {
            name: 'yzlx',
            label: 'Loại y lệnh',
            options: [
              { value: 'qb', label: 'Tất cả' },
              { value: 'cq', label: 'Dài hạn' },
              { value: 'ls', label: 'Tạm thời' },
              { value: 'dr', label: 'Trong ngày' },
              { value: 'zx', label: 'Đang thực hiện' },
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
          { key: 'Yzlb', label: 'Loại y lệnh', field: 'Yzlb' },
          { key: 'Yzlx', label: 'Mã loại y lệnh', field: 'Yzlx' },
          { key: 'Yzmc', label: 'Tên y lệnh / thuốc', field: 'Yzmc' },
          { key: 'Yzjl', label: 'Liều lượng', field: 'Yzjl' },
          { key: 'Yfmc', label: 'Cách dùng', field: 'Yfmc' },
          { key: 'Yzpcmc', label: 'Tần suất', field: 'Yzpcmc' },
          { key: 'Sl', label: 'Số lượng', field: 'Sl' },
          { key: 'Zycldw', label: 'Đơn vị', field: 'Zycldw' },
          { key: 'Xmdm', label: 'Mã thuốc', field: 'Xmdm' },
          { key: 'Ysmc', label: 'Bác sĩ kê', field: 'Ysmc' },
          { key: 'Kssj', label: 'Bắt đầu', field: 'Kssj' },
          { key: 'Tzsj', label: 'Dừng', field: 'Tzsj' },
          { key: 'Zxr', label: 'Người thực hiện', field: 'Zxr' },
          { key: 'Zxsj', label: 'Giờ thực hiện', field: 'Zxsj' },
          { key: 'Shsj', label: 'Giờ duyệt', field: 'Shsj' },
          { key: 'Yzzt', label: 'Mã trạng thái y lệnh', field: 'Yzzt' },
        ]}
        rowKeyFields={['Xmdm', 'Kssj']}
        caption="Danh sách y lệnh"
        emptyTitle="Không tìm thấy y lệnh nào"
        emptyDescription="Không có y lệnh nào khớp số nhập viện và loại y lệnh đã tìm trong dữ liệu trả về. Kiểm tra lại số nhập viện hoặc đổi loại y lệnh."
        searchLabel="Tìm y lệnh"
      />
    </Shell>
  );
}

import type { Metadata } from 'next';
import { ItemsDataByType } from '@/components/ItemsDataByType';
import { Shell } from '@/components/Shell';
import { SysDictionary } from '@/components/SysDictionary';
import { requireOperator } from '@/lib/require-operator';

// dot-2603 (review102 X-21): title riêng từng trang (WCAG 2.4.2),
// tên trang khớp h1/menu gốc + hậu tố portal như forbidden/page.tsx.
export const metadata: Metadata = {
  title: 'Quản lý từ điển | Base HOSP',
};

export const dynamic = 'force-dynamic';

/**
 * /tu-dien — Quản lý từ điển (dot-127 #140, lấp stub ItemsData DB Base HOSP
 * nội bộ). Bảng loại/mục chỉ-đọc qua BFF /api/tu-dien ← BaseAPI
 * `POST api/system/GetItemDetailsList` (app-token His.NextJS, probe-gate
 * 2026-12-14: code 10000, 72 loại / 388 mục, OrganizeType 7, XT_YP_TSSX 5,
 * DoctorTitle 9). Deep-link `?type=XT_YP_TSSX` mở thẳng mục của loại đó.
 * Giới hạn trung thực: tên loại là mã hệ thống (OrganizeType, XT_YP_TSSX…)
 * hiển thị nguyên văn, không tự dịch; vài loại 0 mục hoặc loại test
 * (test1803151207…) hiện đúng dữ liệu gốc, không lọc giả; tên mục hiển thị
 * đúng như hệ thống gốc trả về. 
 */
export default async function DictionaryPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const operator = await requireOperator();
  const { type } = await searchParams;
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Quản lý từ điển</h1>
      <p className="mt-1 text-sm text-slate-600">
        Từ điển dùng chung phục vụ các biểu mẫu nghiệp vụ: tra cứu theo loại từ điển (mã hệ
        thống hiển thị nguyên văn, ví dụ XT_YP_TSSX) rồi xem các mục con gồm tên, mã và trạng thái.
        Dữ liệu thật từ BaseAPI qua máy chủ, phần ghi ở mục quản trị bên dưới. Vài loại hiện 0 mục
        hoặc là loại test của hệ thống gốc, hiển thị đúng dữ liệu, không lọc bỏ.
      </p>
      <SysDictionary initialType={type ?? null} />
      <ItemsDataByType />
    </Shell>
  );
}

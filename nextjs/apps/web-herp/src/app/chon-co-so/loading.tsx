import { Shell } from '@/components/Shell';

/** Trạng thái loading của /chon-co-so trong lúc BFF gọi OrgList + BuildLoginStatusOpr. */
export default function OrgChooseLoading() {
  return (
    <Shell userCode="">
      <h1 className="text-2xl font-bold text-slate-900">Chọn cơ sở y tế</h1>
      <p className="mt-4 text-sm text-slate-600" data-testid="orgs-loading">
        Đang tải danh sách tổ chức thật…
      </p>
    </Shell>
  );
}

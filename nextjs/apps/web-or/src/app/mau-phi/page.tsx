import { Shell } from '@/components/Shell';
import { ChargeItemSearch } from '@/components/ChargeItemSearch';
import { ActionForm, GridPanel, LookupPanel } from '@/components/OrParity';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /mau-phi — Mẫu phí mổ.
 * dot-152: mẫu phí nội bộ OR (SysChargeTemplate) đã thật qua OR.API
 * (ChargeTemplate_GetGridJson/SubmitForm/GetDicChargeItems/EditForm_Data),
 * kèm danh mục hạng mục phí chung Manage 8016 (dot-133) để tra cứu.
 */
export default async function ChargeTemplatePage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Mẫu phí mổ</h1>
      <p className="mt-1 text-sm text-slate-600">
        Mẫu phí mổ nội bộ OR (SysChargeTemplate) — đọc/ghi thật qua OR.API, kèm danh mục hạng mục
        phí chung để tra cứu khoản phí khi dựng mẫu.
      </p>
      <GridPanel
        title="Mẫu phí mổ (ChargeTemplate_GetGridJson)"
        endpoint="/api/SysChargeTemplate/ChargeTemplate_GetGridJson"
        columns={[
          { key: 'sfmbbh', label: 'Số mẫu' },
          { key: 'sfmb', label: 'Mã mẫu' },
          { key: 'sfmbmc', label: 'Tên mẫu' },
          { key: 'zje', label: 'Tổng tiền' },
          { key: 'mzzybz', label: 'Ngoại/nội trú' },
          { key: 'ks', label: 'Khoa' },
          { key: 'zt', label: 'Trạng thái' },
        ]}
        filters={[{ name: 'keyword', label: 'Từ khóa' }]}
      />
      <ActionForm
        title="Lưu mẫu phí (ChargeTemplate_SubmitForm)"
        endpoint="/api/SysChargeTemplate/ChargeTemplate_SubmitForm"
        submitLabel="Lưu mẫu phí"
        confirmText="Lưu mẫu phí này vào dữ liệu thật?"
        fields={[
          { name: 'sfmbbh', label: 'Số mẫu (trống khi tạo mới)' },
          { name: 'sfmb', label: 'Mã mẫu', required: true },
          { name: 'sfmbmc', label: 'Tên mẫu', required: true },
          { name: 'mzzybz', label: 'Ngoại/nội trú (0 tất cả, 1 ngoại, 2 nội)', type: 'number' },
          { name: 'kffw', label: 'Phạm vi (0 toàn viện, 1 khoa, 2 cá nhân)', type: 'number' },
          { name: 'zt', label: 'Hiệu lực (true/false)' },
          { name: 'xmListStr', label: 'Danh sách hạng mục (xmListStr, JSON gốc)' },
        ]}
        buildParams={(v) => ({
          xmListStr: v.xmListStr || null,
          entity: {
            sfmbbh: v.sfmbbh || null,
            sfmb: v.sfmb,
            sfmbmc: v.sfmbmc,
            mzzybz: Number(v.mzzybz || 0),
            kffw: Number(v.kffw || 0),
            zt: v.zt || 'true',
          },
        })}
      />
      <LookupPanel
        title="Chi tiết mẫu phí (ChargeTemplate_EditForm_Data)"
        endpoint="/api/SysChargeTemplate/ChargeTemplate_EditForm_Data"
        fields={[{ name: 'keyValue', label: 'Số mẫu (sfmbbh)', required: true }]}
        buildParams={(v) => ({ keyValue: v.keyValue })}
      />
      <GridPanel
        title="Hạng mục phí cho mẫu (GetDicChargeItems)"
        endpoint="/api/SysChargeTemplate/GetDicChargeItems"
        columns={[
          { key: 'sfxmCode', label: 'Mã hạng mục' },
          { key: 'sfxmmc', label: 'Tên hạng mục' },
          { key: 'dw', label: 'Đơn vị' },
          { key: 'dj', label: 'Đơn giá' },
          { key: 'sfdlmc', label: 'Nhóm thu phí' },
        ]}
        filters={[{ name: 'keyword', label: 'Từ khóa' }]}
      />
      <h2 className="mt-8 text-lg font-semibold text-slate-900">Danh mục hạng mục phí chung</h2>
      <ChargeItemSearch />
    </Shell>
  );
}

import { Shell } from '@/components/Shell';
import { operatorShellText } from '@/lib/or-lookup';
import { requireOperator } from '@/lib/require-operator';
import { MauPhiClient } from './Client';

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
    <Shell userCode={operatorShellText(operator.userCode, operator.userName)}>
      <MauPhiClient />
    </Shell>
  );
}

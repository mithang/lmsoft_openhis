import { z } from 'zod';
import { deleteRule, getRuleItem, getRulesBllxTree, getRulesList, submitRule } from '@/lib/emr-api';
import { emrAction, emrBffGet, emrBffPost, emrReqStr, emrStr } from '@/lib/emr-bff';

/**
 * /api/emr/rules — quy tắc bệnh án MedicalRules qua EMR.API, dot-145.
 * GET action=bllx-tree|list|item; POST action=submit|delete.
 */
export const GET = emrBffGet({
  'bllx-tree': emrAction(z.object({}), (_q, ctx) => getRulesBllxTree(ctx)),
  list: emrAction(z.object({ bllx: emrStr }), (q, ctx) => getRulesList(q.bllx, ctx)),
  item: emrAction(z.object({ id: emrReqStr }), (q, ctx) => getRuleItem(q.id, ctx)),
});

// dot-1407: SubmitRuleRequest.rulesDay int / px int? — form gửi chuỗi,
// BFF ép số tại biên (rỗng/không phải số nguyên thì 400 rõ ràng thay vì
// lỗi deserialize của backend; px rỗng = null như cột nullable gốc).
const emrInt = z.union([z.number(), z.string().trim()])
  .transform((v) => (typeof v === 'number' ? v : v === '' ? NaN : Number(v)))
  .refine((v) => Number.isInteger(v), 'Phải là số nguyên');
const emrIntOrNull = z.union([z.number(), z.string().trim(), z.null()])
  .transform((v) => (v === null || v === '' ? null : typeof v === 'number' ? v : Number(v)))
  .refine((v) => v === null || Number.isInteger(v), 'Phải là số nguyên');

export const POST = emrBffPost({
  submit: emrAction(
    z.object({
      bllx: emrStr, rulesType: emrStr, rulesDay: emrInt, remark: emrStr,
      px: emrIntOrNull, id: emrStr, czlx: emrStr,
    }),
    (q, ctx) => submitRule(q, ctx),
  ),
  delete: emrAction(z.object({ id: emrReqStr }), (q, ctx) => deleteRule(q.id, ctx)),
});

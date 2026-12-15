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

export const POST = emrBffPost({
  submit: emrAction(
    z.object({
      bllx: emrStr, rulesType: emrStr, rulesDay: emrStr, remark: emrStr,
      px: emrStr, id: emrStr, czlx: emrStr,
    }),
    (q, ctx) => submitRule(q, ctx),
  ),
  delete: emrAction(z.object({ id: emrReqStr }), (q, ctx) => deleteRule(q.id, ctx)),
});

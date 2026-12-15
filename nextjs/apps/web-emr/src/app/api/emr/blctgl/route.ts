import { z } from 'zod';
import { deleteBlctgl, getBlctglDiag, getBlctglTree, submitBlctgl } from '@/lib/emr-api';
import { emrAction, emrBffGet, emrBffPost, emrEntity, emrPage, emrReqStr, emrRows, emrStr } from '@/lib/emr-bff';

/**
 * /api/emr/blctgl — quản lý bệnh án Blctgl (danh mục/hiệu lực/chẩn đoán) qua
 * EMR.API, dot-145. GET action=tree|diag; POST action=submit|delete.
 */
export const GET = emrBffGet({
  tree: emrAction(
    z.object({ parentId: emrStr, qx: emrStr }),
    (q, ctx) => getBlctglTree(q.parentId, q.qx, ctx),
  ),
  diag: emrAction(
    z.object({ keyword: emrStr, zdlx: emrStr, page: emrPage, rows: emrRows }),
    (q, ctx) => getBlctglDiag(q.keyword, q.zdlx, q.page, q.rows, ctx),
  ),
});

export const POST = emrBffPost({
  submit: emrAction(
    z.object({
      entity: emrEntity, keyValue: emrStr, type: emrStr, mlqx: emrStr,
      mlmc: emrStr, parentId: emrStr,
    }),
    (q, ctx) => submitBlctgl(q, ctx),
  ),
  delete: emrAction(z.object({ keyValue: emrReqStr }), (q, ctx) => deleteBlctgl(q.keyValue, ctx)),
});

import { z } from 'zod';
import { deleteBlys, getBlysGrid, getBlysTree, submitBlys } from '@/lib/emr-api';
import { emrAction, emrBffGet, emrBffPost, emrEntity, emrPage, emrReqStr, emrRows, emrStr } from '@/lib/emr-bff';

/**
 * /api/emr/blys — yếu tố bệnh án Blys (bác sĩ ghi chép) qua EMR.API, dot-145.
 * GET action=tree|grid; POST action=submit|delete (backend kiểm org).
 * KHÔNG gọi Blys/toCS (HARD-BAN ghi file máy chủ) — contract không có endpoint đó.
 */
export const GET = emrBffGet({
  tree: emrAction(z.object({ yssjid: emrStr }), (q, ctx) => getBlysTree(q.yssjid, ctx)),
  grid: emrAction(
    z.object({ keyword: emrStr, page: emrPage, rows: emrRows }),
    (q, ctx) => getBlysGrid(q.keyword, q.page, q.rows, ctx),
  ),
});

export const POST = emrBffPost({
  submit: emrAction(
    z.object({ entity: emrEntity, keyValue: emrStr }),
    (q, ctx) => submitBlys(q.entity, q.keyValue, ctx),
  ),
  delete: emrAction(z.object({ keyValue: emrReqStr }), (q, ctx) => deleteBlys(q.keyValue, ctx)),
});

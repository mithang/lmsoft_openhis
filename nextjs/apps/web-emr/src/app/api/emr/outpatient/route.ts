import { z } from 'zod';
import { getOutpatientList, getOutpatientPat, getOutRecordTree } from '@/lib/emr-api';
import { emrAction, emrBffGet, emrPage, emrReqStr, emrRows, emrStr } from '@/lib/emr-bff';

/**
 * /api/emr/outpatient — bệnh án ngoại trú (Outpatient gốc) qua EMR.API, dot-145.
 * GET action=list|pat|tree (tree = cây văn bản ngoại trú theo mzh).
 */
export const GET = emrBffGet({
  list: emrAction(
    z.object({ mjzbz: emrStr, keyword: emrStr, page: emrPage, rows: emrRows }),
    (q, ctx) => getOutpatientList(q.mjzbz, q.keyword, q.page, q.rows, ctx),
  ),
  pat: emrAction(z.object({ mzh: emrReqStr }), (q, ctx) => getOutpatientPat(q.mzh, ctx)),
  tree: emrAction(z.object({ mzh: emrReqStr }), (q, ctx) => getOutRecordTree(q.mzh, ctx)),
});

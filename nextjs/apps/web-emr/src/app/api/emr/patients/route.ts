import { z } from 'zod';
import { getMyPatients, getPatList, getYcqPatients, getZbqPatients } from '@/lib/emr-api';
import { emrAction, emrBffGet, emrDate, emrPage, emrRows, emrStr } from '@/lib/emr-bff';

/**
 * GET /api/emr/patients?action=my|ward|discharged|list — dot-145, EMR.API 5335.
 * Thay trạng thái BLOCKED-NO-API cũ (dot-140/144): PatInfo gốc nay có endpoint
 * GetMyPatients/GetZbqPatients/GetYcqPatients/GetPatList bọc domain gốc.
 * Session 401, zod 400, upstream 502, {ok:true,data:{rows,total,page,records},count}.
 */
export const GET = emrBffGet({
  my: emrAction(
    z.object({ ksrq: emrDate, jsrq: emrDate, zyh: emrStr, page: emrPage, rows: emrRows }),
    (q, ctx) => getMyPatients(q, ctx),
  ),
  ward: emrAction(
    z.object({ bqcode: emrStr, cw: emrStr, page: emrPage, rows: emrRows }),
    (q, ctx) => getZbqPatients(q, ctx),
  ),
  discharged: emrAction(
    z.object({ cqksrq: emrDate, cqjsrq: emrDate, zyh: emrStr, page: emrPage, rows: emrRows }),
    (q, ctx) => getYcqPatients(q, ctx),
  ),
  list: emrAction(
    z.object({
      keyword: emrStr, zyh: emrStr, cyts: emrStr, blzt: emrStr,
      type: z.string().trim().max(8).optional().default('1'), bq: emrStr,
      page: emrPage, rows: emrRows,
    }),
    (q, ctx) => getPatList(q, ctx),
  ),
});

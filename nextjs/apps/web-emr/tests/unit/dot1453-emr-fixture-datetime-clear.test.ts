import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  EMR_NON_NULLABLE_DATETIME_FIELDS, PAT_COLS, applyEntityEdits, pickColumns,
} from '@/lib/emr-ui-helpers';

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

/**
 * dot-1453 — residual verify dot-1439 + dot-1446:
 * 1. Fixture list dot1332 cập nhật shape PatListVO dot-1439 (thêm
 *    bqmc/age sau cwmc); assert cũ "list không có age" đã sai nên thay
 *    bằng age PHẢI có + đứng trước birth, bqmc vẫn ngoài PAT_COLS chung
 *    (3 scope DTO không có) và home đọc r.age/r.bqmc trực tiếp.
 * 2. DateTime gốc xóa trắng: rà DTO đích EntityForm (EmrRequests.cs +
 *    entity/VO/DTO). Không-nullable duy nhất là CreateTime (element/
 *    detail/Blctgl/Blys/BasyVO/nursing bl_hljl_yb/wz/ss) + SSJCZRQ
 *    (BasyOpDto): '' ném JsonSerializationException ở
 *    ViDateTimeJsonConverter (EMR.API AddNewtonsoftJson), nursing
 *    JObject.ToObject Newtonsoft mặc định cũng lỗi ''->DateTime
 *    (dot-1407) nên bỏ field như numeric dot-1446. Bỏ an toàn:
 *    CreateTime update không nơi nào copy từ payload, insert backend
 *    tự set DateTime.Now (HljldataVO.CreateTime DateTime? nhưng
 *    BtnSubmit bỏ qua, insert getdate()); SSJCZRQ bỏ = default ->
 *    OpListSubmit chặn "Ngày phẫu thuật không đúng định dạng.".
 *    DateTime? (LastModifyTime, BasyOpDto SSKSSJ/SSJSSJ/SQYFKJGYS/
 *    MZKSSJNYR) '' bind null đúng gốc (ViNullableDateTimeJsonConverter)
 *    nên giữ '' xóa thật; ngày string (CSRQ/RYSJ/jlrq/jlwzsj) giữ ''.
 * 3. Residual ngoài scope an toàn: trường số MỚI '2.5' giữ chuỗi —
 *    helper generic không biết DTO đích là int (bind lỗi) hay decimal/
 *    string (bind đúng), ép Number mọi chuỗi số sẽ phá mã chuỗi
 *    ('001' -> 1). Chỉ khóa hành vi hiện tại, ghi residual báo cáo.
 */
describe('dot-1453 fixture age/bqmc + DateTime xóa trắng', () => {
  it('fixture dot1332 list có bqmc/age; PAT_COLS chứa age không bqmc; home đọc trực tiếp', () => {
    const fixture = read('tests/unit/dot1332-emr-preferred-sweep.test.ts');
    expect(fixture).toContain("'cwmc', 'bqmc', 'age', 'RecordStusm'");
    expect(fixture).not.toContain("not.toContain('age')");
    expect(PAT_COLS).toEqual([
      'zyh', 'xm', 'sex', 'age', 'birth', 'cwmc', 'ryrq', 'cqrq', 'zdmc', 'ysmc', 'RecordStu',
    ]);
    const listRow = {
      Id: '1', zyh: '01000', xm: 'A', sex: '1', birth: '1980-01-01', cwmc: 'G1',
      ryrq: '2026-12-01', cqrq: '', zdmc: 'Z', RecordStu: 0, bqmc: 'Khu A', age: 46,
    };
    const cols = pickColumns([listRow], PAT_COLS, 11);
    expect(cols.slice(0, 5)).toEqual(['zyh', 'xm', 'sex', 'age', 'birth']);
    expect(cols).not.toContain('bqmc');
    const page = read('src/app/page.tsx');
    const home = page.slice(page.indexOf('data-testid="home-patients"'), page.indexOf('Tổng số:'));
    expect(home).toContain("cellText(r.age, 'age')");
    expect(home).toContain("cellText(r.bqmc, 'bqmc')");
  });

  it('danh sách khóa DateTime không-nullable đúng audit DTO đích', () => {
    expect([...EMR_NON_NULLABLE_DATETIME_FIELDS]).toEqual(['CreateTime', 'SSJCZRQ']);
  });

  it('xóa trắng CreateTime/SSJCZRQ -> bỏ field (không gửi \'\', không gửi null)', () => {
    const out = applyEntityEdits(
      { Id: 'x', CreateTime: '2026-12-01T08:00:00', SSJCZRQ: '2026-12-02T09:00:00', mc: 'cũ' },
      { CreateTime: '', SSJCZRQ: '   ', mc: 'mới' },
    );
    expect(out).toEqual({ Id: 'x', mc: 'mới' });
    expect('CreateTime' in out).toBe(false);
    expect('SSJCZRQ' in out).toBe(false);
    // Newtonsoft bind property không phân biệt hoa/thường.
    expect(applyEntityEdits({ createtime: '2026-12-01T08:00:00' }, { createtime: '' })).toEqual({});
    // Trường mới để trống cũng bỏ (dot-1407 giữ nguyên).
    expect(applyEntityEdits({}, { CreateTime: '', SSJCZRQ: '' })).toEqual({});
  });

  it('DateTime? xóa trắng giữ \'\' (bind null đúng gốc, xóa thật)', () => {
    const orig = {
      LastModifyTime: '2026-12-01T08:00:00', SSKSSJ: '2026-12-02T09:00:00',
      SSJSSJ: '2026-12-02T11:00:00', SQYFKJGYS: '2026-12-03T00:00:00',
      MZKSSJNYR: '2026-12-02T08:30:00',
    };
    const edits = Object.fromEntries(Object.keys(orig).map((k) => [k, '']));
    expect(applyEntityEdits(orig, edits)).toEqual(edits);
  });

  it('ngày string + text xóa trắng giữ \'\'; sửa DateTime giá trị thật giữ nguyên văn', () => {
    expect(applyEntityEdits(
      { CSRQ: '1980-01-01', RYSJ: '2026-12-01 08:00', jlrq: '2026-12-01', jlwzsj: '08:00', xm: 'cũ' },
      { CSRQ: '', RYSJ: '', jlrq: '', jlwzsj: '', xm: '' },
    )).toEqual({ CSRQ: '', RYSJ: '', jlrq: '', jlwzsj: '', xm: '' });
    expect(applyEntityEdits(
      { CreateTime: '2026-12-01T08:00:00', SSJCZRQ: '2026-12-02T09:00:00' },
      { CreateTime: '2026-12-05T08:00:00', SSJCZRQ: '05/12/2026' },
    )).toEqual({ CreateTime: '2026-12-05T08:00:00', SSJCZRQ: '05/12/2026' });
  });

  it('residual: chuỗi số trường mới 2.5 giữ chuỗi (không đoán int/decimal/string)', () => {
    expect(applyEntityEdits({}, { Px: '2.5', ZDOrder: '2.5', code: '001' }))
      .toEqual({ Px: '2.5', ZDOrder: '2.5', code: '001' });
  });
});

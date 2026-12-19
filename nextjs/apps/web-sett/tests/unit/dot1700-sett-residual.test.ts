import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1700 Sett residual (stacked dot-1692 d7713b9ab, base V2.2 544f734ca).
 * Steer verify dot-1692 CONDITIONAL residual nhỏ: tick kiosk
 * detector.detect reject sau khi Dừng/quét lại rơi qua catch (guard sau
 * await chỉ ở nhánh resolve) rồi set no-code đè idle + schedule raf mồ
 * côi — guard token lần nữa sau catch, trước nhánh 20s.
 * Residual chắc chắn cùng lớp double-submit dot-1692 còn sót:
 * SettParityPanel Section POST parity gồm action ghi tiền/BHYT mà chưa
 * có busy guard — Enter submit lại khi nút disabled gửi ghi lần 2,
 * rowAction chồng submit/autoLoad (và ngược lại). busyRef khóa cả 3 cửa
 * vào, nhả ở finally (confirm hủy cũng nhả), run() nội bộ reload sau
 * rowAction không qua khóa, payload/validate/confirm giữ nguyên.
 * AdminOpsDashboard là component fetch duy nhất chưa seq: Làm mới đúp
 * trước khi nút kịp disabled thì bản cũ chậm ghi đè bản mới.
 * Không quyết: schema allowlist, manual selector existence/readonly,
 * formatCellValue package, svcOrganizeId fallback org demo.
 */

const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1700 steer verify dot-1692: kiosk detect reject', () => {
  it('guard token sau catch, trước set no-code + schedule raf', () => {
    const s = src('src/components/KioskLookup.tsx');
    const detect = s.indexOf('await detector.detect(video)');
    const resolveGuard = s.indexOf('if (cameraSeq !== cameraSeqRef.current) return;', detect);
    const catchAt = s.indexOf('} catch {', detect);
    const rejectGuard = s.indexOf('if (cameraSeq !== cameraSeqRef.current) return;', catchAt);
    const noCode = s.indexOf("setCameraStatus('no-code')", catchAt);
    const raf = s.indexOf('rafRef.current = requestAnimationFrame', catchAt);
    expect(detect).toBeGreaterThan(-1);
    expect(resolveGuard).toBeGreaterThan(detect);
    expect(rejectGuard).toBeGreaterThan(catchAt);
    expect(rejectGuard).toBeLessThan(noCode);
    expect(rejectGuard).toBeLessThan(raf);
    // Đúng 2 guard trong tick (resolve + reject), không thừa/thiếu.
    const tick = s.slice(s.indexOf('const tick = async ()'), s.indexOf('rafRef.current = requestAnimationFrame(() => void tick());\n    } catch'));
    expect(tick.split('if (cameraSeq !== cameraSeqRef.current) return;')).toHaveLength(3);
  });
});

describe('dot-1700 SettParityPanel Section busy guard', () => {
  const s = src('src/components/SettParityPanel.tsx');
  const section = s.slice(s.indexOf('function Section('));

  it('onSubmit: busy chặn ngay đầu (trước validate), set trước confirm/run, nhả finally', () => {
    const onSubmit = section.slice(section.indexOf('async function onSubmit'));
    const guard = onSubmit.indexOf('if (busyRef.current) return;');
    const validate = onSubmit.indexOf('const missing =');
    const set = onSubmit.indexOf('busyRef.current = true;');
    const confirm = onSubmit.indexOf('window.confirm(section.confirm)');
    const run = onSubmit.indexOf('await run(values);');
    const release = onSubmit.indexOf('busyRef.current = false;');
    expect(guard).toBeGreaterThan(-1);
    expect(guard).toBeLessThan(validate);
    expect(set).toBeGreaterThan(validate);
    expect(set).toBeLessThan(confirm);
    expect(confirm).toBeLessThan(run);
    expect(release).toBeGreaterThan(run);
    // Validate vẫn trước confirm như cũ (dot-351), payload nguyên values.
    expect(onSubmit.indexOf('phải là số không âm')).toBeLessThan(confirm);
  });

  it('onRowAction: busy chặn trước kiểm khóa/confirm, set trước confirm, reload run nội bộ giữ nguyên', () => {
    const onRow = section.slice(section.indexOf('async function onRowAction'));
    const guard = onRow.indexOf('if (busyRef.current) return;');
    const keyCheck = onRow.indexOf('const keyValue =');
    const set = onRow.indexOf('busyRef.current = true;');
    const confirm = onRow.indexOf('window.confirm(section.rowAction.confirm)');
    const call = onRow.indexOf('await callParity(section.rowAction.action');
    expect(guard).toBeGreaterThan(-1);
    expect(guard).toBeLessThan(keyCheck);
    expect(keyCheck).toBeLessThan(set);
    expect(set).toBeLessThan(confirm);
    expect(confirm).toBeLessThan(call);
    expect(onRow).toContain('if (await run(values)) setMsg(actionMsg);');
    expect(onRow).toContain('[section.rowAction.paramKey]: keyValue');
    // Nhả busy ở finally ngoài, setLoading(false) finally trong giữ nguyên.
    expect(onRow.indexOf('setLoading(false);')).toBeLessThan(onRow.indexOf('busyRef.current = false;'));
  });

  it('autoLoad qua cùng khóa, run() tự thân không khóa (reload sau rowAction không tự chặn)', () => {
    expect(section).toContain('if (section.autoLoad && !busyRef.current) {');
    expect(section).toContain('void run(values).finally(() => {');
    const runFn = section.slice(section.indexOf('const run = useCallback'), section.indexOf('useEffect(() => {'));
    expect(runFn).not.toContain('busyRef');
    expect(s).toContain('const busyRef = useRef(false);');
    // SelectorBlock seq dot-1675/1683 không đụng.
    expect(s).toContain('const seqRef = useRef(0);');
  });
});

describe('dot-1700 AdminOpsDashboard seq', () => {
  it('seq tăng đầu load, guard sau allSettled trước ghi data/loading', () => {
    const s = src('src/components/AdminOpsDashboard.tsx');
    expect(s).toContain('const seqRef = useRef(0);');
    const load = s.slice(s.indexOf('const load = useCallback'));
    const inc = load.indexOf('const seq = ++seqRef.current;');
    const settled = load.indexOf('await Promise.allSettled');
    const guard = load.indexOf('if (seq !== seqRef.current) return;');
    const setData = load.indexOf('setData(next);');
    const setLoading = load.indexOf('setLoading(false);');
    expect(inc).toBeGreaterThan(-1);
    expect(inc).toBeLessThan(settled);
    expect(settled).toBeLessThan(guard);
    expect(guard).toBeLessThan(setData);
    expect(guard).toBeLessThan(setLoading);
  });
});

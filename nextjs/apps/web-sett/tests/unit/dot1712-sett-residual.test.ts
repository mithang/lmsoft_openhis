import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1712 Sett residual (stacked dot-1700 bb1998e84, base V2.2 544f734ca;
 * verify dot-1700 CONDITIONAL code tĩnh đạt, không fix-forward bắt buộc —
 * điều kiện parent heavy + merge đúng chain + guard 1302 sau Sett).
 * Residual chắc chắn cùng lớp race dot-1664..1700 còn sót:
 * 1) DrugUsageDictionary.loadReverse (tab tra ngược) là fetch duy nhất
 *    trong component chưa seq — bấm lọc yplx liên tiếp (nút không
 *    disabled khi reverseLoading) thì bản cũ chậm ghi đè
 *    reverseForms/selectedJx của bộ lọc mới + finally tắt loading sớm.
 *    reverseSeqRef riêng (không chung seqRef của load() forward: hai tab
 *    state độc lập, onYplx kích cả hai), guard sau await json + catch,
 *    finally chỉ bản mới nhất tắt loading. URL/rows=50/yplx giữ nguyên.
 * 2) KioskLookup: Dừng rồi quét lại đúng lúc video.play() đang chờ, nhánh
 *    token cũ gọi stopCamera() toàn cục -> tăng token + stop
 *    streamRef/cancel raf của lần quét MỚI (status scanning, stream
 *    chết). Chỉ stop track của chính stream cũ như nhánh getUserMedia
 *    về muộn; không đụng token/streamRef/raf của lần mới.
 * Không quyết: schema allowlist, manual selector existence/readonly,
 * formatCellValue package, svcOrganizeId fallback org demo.
 */

const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1712 DrugUsageDictionary loadReverse seq', () => {
  const s = src('src/components/DrugUsageDictionary.tsx');
  const rev = s.slice(s.indexOf('const loadReverse'), s.indexOf("useEffect(() => {\n    if (tab === 'reverse')"));

  it('reverseSeqRef riêng, seq tăng đầu loadReverse trước fetch', () => {
    expect(s).toContain('const reverseSeqRef = useRef(0);');
    // seqRef forward dot cũ giữ nguyên, không gộp hai tab vào một token.
    expect(s).toContain('const seqRef = useRef(0);');
    const inc = rev.indexOf('const seq = ++reverseSeqRef.current;');
    const fetchAt = rev.indexOf('await fetch(`/api/drug-formulations?${qs}`)');
    expect(inc).toBeGreaterThan(-1);
    expect(inc).toBeLessThan(fetchAt);
    expect(rev).toContain("new URLSearchParams({ page: '1', rows: '50', ...(y ? { yplx: y } : {}) })");
  });

  it('guard sau await json trước ghi reverseForms/selectedJx/lỗi, catch có guard, finally chỉ bản mới tắt loading', () => {
    const jsonAt = rev.indexOf('await res.json()');
    const guard = rev.indexOf('if (seq !== reverseSeqRef.current) return;');
    const setForms = rev.indexOf('setReverseForms(rows);');
    const setSelected = rev.indexOf('setSelectedJx(');
    expect(jsonAt).toBeGreaterThan(-1);
    expect(guard).toBeGreaterThan(jsonAt);
    expect(guard).toBeLessThan(setForms);
    expect(guard).toBeLessThan(setSelected);
    const catchAt = rev.indexOf('} catch {');
    const catchGuard = rev.indexOf('if (seq !== reverseSeqRef.current) return;', catchAt);
    expect(catchGuard).toBeGreaterThan(catchAt);
    expect(catchGuard).toBeLessThan(rev.indexOf('setReverseForms(null);', catchAt));
    expect(rev).toContain('if (seq === reverseSeqRef.current) setReverseLoading(false);');
    expect(rev).not.toContain('finally {\n      setReverseLoading(false);');
  });
});

describe('dot-1712 KioskLookup video.play token cũ không giết lần quét mới', () => {
  const s = src('src/components/KioskLookup.tsx');

  it('nhánh play stale chỉ stop track stream cũ, không stopCamera toàn cục', () => {
    const playAt = s.indexOf('await video.play();');
    const guard = s.indexOf('if (cameraSeq !== cameraSeqRef.current) {', playAt);
    const branch = s.slice(guard, s.indexOf('scanStartRef.current = Date.now();', guard));
    expect(playAt).toBeGreaterThan(-1);
    expect(guard).toBeGreaterThan(playAt);
    expect(branch).toContain('stream.getTracks().forEach((t) => t.stop());');
    expect(branch).not.toContain('stopCamera()');
    expect(branch).not.toContain('streamRef');
    expect(branch).not.toContain('cameraSeqRef.current++');
  });

  it('stopCamera gốc + guard getUserMedia/detect dot-1683/1692/1700 giữ nguyên', () => {
    const stop = s.slice(s.indexOf('function stopCamera()'));
    expect(stop.indexOf('cameraSeqRef.current++;')).toBeLessThan(
      stop.indexOf('streamRef.current?.getTracks()'),
    );
    expect(s).toContain('const cameraSeq = ++cameraSeqRef.current;');
    const tick = s.slice(
      s.indexOf('const tick = async ()'),
      s.indexOf("rafRef.current = requestAnimationFrame(() => void tick());\n    } catch"),
    );
    expect(tick.split('if (cameraSeq !== cameraSeqRef.current) return;')).toHaveLength(3);
  });
});

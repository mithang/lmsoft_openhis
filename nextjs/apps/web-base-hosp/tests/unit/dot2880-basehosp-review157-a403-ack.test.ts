import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  authAllButtonOrgs,
  deleteButton,
  saveButtonOrgs,
  submitButton,
} from '../../src/app/to-chuc/nut-chuc-nang/module-button';

/**
 * dot-2880 review157 slice1 (A403): rà soát ack dot-2871
 * (bffAck đọc data.result.message) + form đóng/refresh sau lưu
 * test2. Senior approve (Planning→Review): contract BFF là
 * BaseAckSchema {result:{message, ...extra passthrough}}; cả 5
 * action ModuleButton backend đều Ok("Thao tác/Xóa thành
 * công.") nên ack chính đã đúng. Defect còn lại: message toàn
 * khoảng trắng (hoặc đệm khoảng trắng) được trả nguyên văn —
 * client `msg || 'Thao tác thành công.'` coi chuỗi trắng là
 * truthy nên hiện hộp thông báo trống, không xác nhận lưu dù
 * form đã đóng/lưới đã refresh; họ consult/report đã
 * `message.trim() || fallback`. Chuẩn hóa tại bffAck:
 * trim, rỗng giữ '' để fallback client chạy (giữ contract
 * dot-2871 message "" là thành công thật), fail-closed giữ
 * nguyên cho mọi shape hỏng.
 */
const appRoot = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');

const VALUES = {
  name: 'test2 ZZFAKE157',
  code: 'test2',
  urlAddress: '',
  px: '',
  zt: true,
  description: 'test2 ZZFAKE157',
};

function mockFetch(data: unknown) {
  return vi.fn(async () => ({
    ok: true,
    status: 200,
    json: async () => ({ ok: true, data }),
  })) as never;
}

describe('dot-2880 A403 ack variants + form-close contract', () => {
  it('message toàn khoảng trắng -> "" để fallback thành công hiện, không hộp trống', async () => {
    await expect(
      submitButton(mockFetch({ result: { message: '   ' } }), '2', 'btn-test2', VALUES),
    ).resolves.toBe('');
    await expect(
      deleteButton(mockFetch({ result: { message: '\n\t ' } }), 'btn-test2'),
    ).resolves.toBe('');
  });

  it('message đệm khoảng trắng được trim như họ consult/report', async () => {
    await expect(
      submitButton(
        mockFetch({ result: { message: '  Thao tác thành công.  ' } }),
        '2',
        'btn-test2',
        VALUES,
      ),
    ).resolves.toBe('Thao tác thành công.');
  });

  it('ack extra passthrough {result:{message,id}} vẫn nhận (BaseAckSchema)', async () => {
    const f = mockFetch({ result: { message: 'Thao tác thành công.', id: 'btn-test2' } });
    await expect(submitButton(f, '2', 'btn-test2', VALUES)).resolves.toBe(
      'Thao tác thành công.',
    );
    const body = JSON.parse(
      String((f as ReturnType<typeof vi.fn>).mock.calls[0][1].body),
    );
    expect(body).toMatchObject({
      action: 'ModuleButton_SubmitForm',
      keyValue: 'btn-test2',
      entity: { ModuleId: '2', Code: 'test2' },
    });
  });

  it('shape hỏng còn lại vẫn fail-closed chưa xác nhận', async () => {
    const bad: unknown[] = [
      [],
      'Thao tác thành công.',
      true,
      { result: [] },
      { result: { result: { message: 'Thao tác thành công.' } } },
      { result: { message: ['Thao tác thành công.'] } },
      { result: { message: { text: 'Thao tác thành công.' } } },
    ];
    for (const data of bad) {
      await expect(
        submitButton(mockFetch(data), '2', 'btn-test2', VALUES),
      ).rejects.toThrow('chưa xác nhận');
    }
    // ok:true nhưng thiếu hẳn data.
    const noData = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ ok: true }),
    })) as never;
    await expect(submitButton(noData, '2', 'btn-test2', VALUES)).rejects.toThrow(
      'chưa xác nhận',
    );
  });

  it('BFF báo lỗi (ok:false / HTTP hỏng / JSON hỏng) không thành thành công giả', async () => {
    const bizError = vi.fn(async () => ({
      ok: false,
      status: 400,
      json: async () => ({ ok: false, error: 'Trùng mã nút chức năng' }),
    })) as never;
    await expect(submitButton(bizError, '2', 'btn-test2', VALUES)).rejects.toThrow(
      'Trùng mã nút chức năng',
    );
    const httpError = vi.fn(async () => ({
      ok: false,
      status: 502,
      json: async () => {
        throw new Error('not json');
      },
    })) as never;
    await expect(submitButton(httpError, '2', 'btn-test2', VALUES)).rejects.toThrow(
      'Lỗi 502',
    );
  });

  it('cả 5 action họ ModuleButton cùng chuẩn hóa ack trắng -> ""', async () => {
    const ack = { result: { message: '  ' } };
    const options = [{ id: 'org-1', name: 'Cơ sở 1', code: 'CS1' }];
    await expect(deleteButton(mockFetch(ack), 'btn-1')).resolves.toBe('');
    await expect(saveButtonOrgs(mockFetch(ack), 'btn-1', options, ['org-1'])).resolves.toBe('');
    await expect(authAllButtonOrgs(mockFetch(ack), 'btn-1', true, options)).resolves.toBe('');
    await expect(authAllButtonOrgs(mockFetch(ack), 'btn-1', false, options)).resolves.toBe('');
  });

  it('form chỉ đóng + báo + refresh sau ack resolve; lỗi giữ form, không refresh', () => {
    const client = read('src/app/to-chuc/nut-chuc-nang/ModuleButtonClient.tsx');
    const start = client.indexOf('const submitForm = async () => {');
    const end = client.indexOf('const removeButton = async', start);
    expect(start).toBeGreaterThan(-1);
    expect(end).toBeGreaterThan(start);
    const block = client.slice(start, end);
    const awaitAt = block.indexOf('await submitButton(');
    const closeAt = block.indexOf('setForm(null);', awaitAt);
    const messageAt = block.indexOf("setMessage(msg || 'Thao tác thành công.');", awaitAt);
    const refreshAt = block.indexOf('await loadButtons(moduleId);', awaitAt);
    expect(awaitAt).toBeGreaterThan(-1);
    expect(closeAt).toBeGreaterThan(awaitAt);
    expect(messageAt).toBeGreaterThan(closeAt);
    expect(refreshAt).toBeGreaterThan(messageAt);
    const catchAt = block.indexOf('} catch (e) {');
    const finallyAt = block.indexOf('} finally {', catchAt);
    expect(catchAt).toBeGreaterThan(refreshAt);
    const catchBlock = block.slice(catchAt, finallyAt);
    expect(catchBlock).toContain('setError(errText(e));');
    expect(catchBlock).not.toContain('setForm(null)');
    expect(catchBlock).not.toContain('loadButtons');
    expect(block.slice(finallyAt)).toContain('setBusy(false);');
  });

  it('refresh lưới lỗi không ném ngược làm mất xác nhận lưu (loadButtons tự bắt lỗi)', () => {
    const client = read('src/app/to-chuc/nut-chuc-nang/ModuleButtonClient.tsx');
    const start = client.indexOf('const loadButtons = useCallback');
    const end = client.indexOf('const loadOrgs = useCallback', start);
    expect(start).toBeGreaterThan(-1);
    expect(end).toBeGreaterThan(start);
    const block = client.slice(start, end);
    expect(block).toContain("setButtons({ kind: 'error', message: errText(e) });");
    expect(block).not.toContain('throw');
  });
});

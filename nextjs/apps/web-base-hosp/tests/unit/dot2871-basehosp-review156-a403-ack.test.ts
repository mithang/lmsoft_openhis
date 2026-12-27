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
 * dot-2871 review156 slice1 (A403 ack): live r155 lưu test2
 * ZZFAKE ghi SQL thành công nhưng UI báo "Máy chủ chưa xác
 * nhận", form không đóng, lưới không refresh. Nguyên nhân:
 * BFF /api/base chuẩn hóa ack ghi qua BaseAckSchema
 * (lib/base-api.ts) thành data {result:{message,...extra}}
 * (backend Ok({message})), còn bffAck client đòi data.message
 * ở cấp trên nên ack thật luôn bị ném chưa xác nhận; các
 * client họ khác (consult/report) đã đọc {result:{message}}.
 * Senior approve: bffAck đọc đúng contract {result:{message}}
 * cho cả 5 action họ ModuleButton (Submit/Delete/UpdateAuth/
 * AuthAll/CancelAll dùng chung bffAck), fail-closed giữ
 * nguyên — ack rỗng/thiếu result/message sai kiểu/shape cũ
 * {message} cấp trên đều vẫn ném chưa xác nhận, không báo
 * thành công giả. message "" là thành công thật (Ok("")),
 * client form tự fallback "Thao tác thành công." rồi đóng
 * form + loadButtons.
 */
const appRoot = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');

const VALUES = {
  name: 'test2 ZZFAKE156',
  code: 'test2',
  urlAddress: '',
  px: '',
  zt: true,
  description: 'test2 ZZFAKE156',
};

function mockFetch(data: unknown) {
  return vi.fn(async () => ({
    ok: true,
    status: 200,
    json: async () => ({ ok: true, data }),
  })) as never;
}

describe('dot-2871 A403 ack {result:{message}} đúng contract BFF', () => {
  it('submitButton nhận ack thật, trả message để form đóng + lưới refresh', async () => {
    const f = mockFetch({ result: { message: 'Thao tác thành công.' } });
    await expect(submitButton(f, '2', 'btn-test2', VALUES)).resolves.toBe(
      'Thao tác thành công.',
    );
    const body = JSON.parse(
      String((f as ReturnType<typeof vi.fn>).mock.calls[0][1].body),
    );
    expect(body).toMatchObject({
      action: 'ModuleButton_SubmitForm',
      keyValue: 'btn-test2',
    });
  });

  it('message rỗng là thành công thật (Ok("")), không ném chưa xác nhận', async () => {
    await expect(
      submitButton(mockFetch({ result: { message: '' } }), '2', 'btn-test2', VALUES),
    ).resolves.toBe('');
  });

  it('delete/ủy quyền cùng họ ack {result:{message}} đều nhận', async () => {
    const ack = { result: { message: 'Thao tác thành công.' } };
    const options = [{ id: 'org-1', name: 'Cơ sở 1', code: 'CS1' }];
    await expect(deleteButton(mockFetch(ack), 'btn-1')).resolves.toBe(
      'Thao tác thành công.',
    );
    await expect(
      saveButtonOrgs(mockFetch(ack), 'btn-1', options, ['org-1']),
    ).resolves.toBe('Thao tác thành công.');
    await expect(
      authAllButtonOrgs(mockFetch(ack), 'btn-1', true, options),
    ).resolves.toBe('Thao tác thành công.');
    await expect(
      authAllButtonOrgs(mockFetch(ack), 'btn-1', false, options),
    ).resolves.toBe('Thao tác thành công.');
  });

  it('ack rỗng/sai shape vẫn fail-closed chưa xác nhận', async () => {
    const bad: unknown[] = [
      null,
      undefined,
      {},
      { message: 'Thao tác thành công.' },
      { result: null },
      { result: 'Thao tác thành công.' },
      { result: {} },
      { result: { message: null } },
      { result: { message: 123 } },
      { result: { message: true } },
    ];
    for (const data of bad) {
      await expect(
        submitButton(mockFetch(data), '2', 'btn-test2', VALUES),
      ).rejects.toThrow('chưa xác nhận');
    }
  });

  it('form đóng + lưới refresh nằm sau await submitButton (resolve mới chạy)', () => {
    const client = read('src/app/to-chuc/nut-chuc-nang/ModuleButtonClient.tsx');
    const submitAt = client.indexOf('await submitButton(');
    const closeAt = client.indexOf('setForm(null);', submitAt);
    const refreshAt = client.indexOf('await loadButtons(moduleId);', submitAt);
    expect(submitAt).toBeGreaterThan(-1);
    expect(closeAt).toBeGreaterThan(submitAt);
    expect(refreshAt).toBeGreaterThan(closeAt);
  });
});

/**
 * dot-383: khóa chuỗi hiển thị mobile không còn thuật ngữ kỹ thuật sót ở
 * màn Sao kê (schema passthrough/key/value/field), trang không tìm thấy
 * (app) và thông báo lỗi Sett.API (trả HTTP/trả code + đường dẫn).
 * Chỉ quét dòng không phải comment; mapping/endpoint/testID giữ nguyên.
 */
declare const require: (id: string) => {
  readFileSync: (path: string, encoding: string) => string;
  readdirSync: (path: string, options: { recursive: boolean }) => string[];
  existsSync: (path: string) => boolean;
};
declare const __dirname: string;

const fs = require('fs');

function shownFiles(): string[] {
  const roots = [`${__dirname}/../../../app`, 'app'];
  const files: string[] = [];
  for (const root of roots) {
    if (!fs.existsSync(root)) continue;
    for (const name of fs.readdirSync(root, { recursive: true })) {
      if (name.endsWith('.tsx')) files.push(`${root}/${name}`);
    }
    if (files.length > 0) break;
  }
  const settApi = [`${__dirname}/../sett-api.ts`, 'src/lib/sett-api.ts'].find((path) =>
    fs.existsSync(path),
  );
  if (settApi) files.push(settApi);
  if (files.length === 0) throw new Error('Không tìm thấy màn hình mobile');
  return files;
}

describe('dot-383 nhãn mobile tiếng Việt', () => {
  it('chuỗi hiển thị không còn schema passthrough/key/value/field/app/trả HTTP/trả code', () => {
    const forbidden =
      /schema passthrough|key\/value|\bfield\b|trong app |trả HTTP|trả code|OrderCreate|PayOrder|PayOutpOrder|PayInHosOrder/;
    const hits: string[] = [];
    for (const file of shownFiles()) {
      if (file.includes('__tests__')) continue;
      const lines = fs.readFileSync(file, 'utf8').split('\n');
      lines.forEach((line, index) => {
        const trimmed = line.trim();
        if (trimmed.startsWith('*') || trimmed.startsWith('//')) return;
        if (forbidden.test(line)) hits.push(`${file}:${index + 1}: ${trimmed}`);
      });
    }
    expect(hits).toEqual([]);
  });

  it('nhãn thay thế tiếng Việt có mặt', () => {
    const shown = shownFiles()
      .map((file) => fs.readFileSync(file, 'utf8'))
      .join('\n');
    expect(shown).toContain('dữ liệu trả về không cố định cột');
    expect(shown).toContain('đúng dữ liệu hệ thống trả về');
    expect(shown).toContain('không có trong ứng dụng Viet HIS Mobile');
    expect(shown).toContain('Máy chủ viện phí phản hồi lỗi');
    expect(shown).toContain('Máy chủ viện phí báo lỗi');
  });
});

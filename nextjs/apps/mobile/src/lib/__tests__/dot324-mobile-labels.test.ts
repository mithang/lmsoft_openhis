/**
 * dot-324: khóa chuỗi hiển thị ở màn hình app/*.tsx — dot-303 chỉ quét
 * src/ của mobile nên token/demo/mã trường thô còn sót ở app/. Quét file
 * thật, bỏ comment và prop endpoint/testID (mapping gốc, không hiển thị).
 */
declare const require: (id: string) => {
  readFileSync: (path: string, encoding: string) => string;
  readdirSync: (path: string, options: { recursive: boolean }) => string[];
  existsSync: (path: string) => boolean;
};
declare const __dirname: string;

const fs = require('fs');

function appScreens(): string[] {
  const roots = [`${__dirname}/../../../app`, 'app', 'apps/mobile/app'];
  const root = roots.find((candidate) => fs.existsSync(candidate));
  if (!root) throw new Error('Không tìm thấy thư mục app/ của mobile');
  return fs
    .readdirSync(root, { recursive: true })
    .filter((name) => name.endsWith('.tsx'))
    .map((name) => `${root}/${name}`);
}

describe('dot-324 nhãn màn hình mobile tiếng Việt', () => {
  it('chuỗi hiển thị app/*.tsx không còn thuật ngữ kỹ thuật tiếng Anh/mã thô', () => {
    const forbidden =
      /\b(token|Token|demo|Demo|AllowAnonymous|CheckPwd|SecureStore|EXPO_PUBLIC|OutDate|OrderNo|CardNo|VisitNo|PresId|cfnm|mzh|captcha|probe|hardcode|barcode)\b/;
    const hits: string[] = [];
    for (const file of appScreens()) {
      const lines = fs.readFileSync(file, 'utf8').split('\n');
      lines.forEach((line, index) => {
        const trimmed = line.trim();
        if (trimmed.startsWith('*') || trimmed.startsWith('//')) return;
        if (line.includes('endpoint=') || line.includes('testID=')) return;
        // Chỉ xét chuỗi literal + text JSX, không xét identifier code
        // (record.mzh, row.OutDate, khóa payload OrderNo: ...).
        const literals = [...line.matchAll(/'([^']*)'|"([^"]*)"|`([^`]*)`/g)]
          .map((match) => (match[1] ?? match[2] ?? match[3] ?? '').replace(/\$\{[^}]*\}/g, ''))
          .join(' ');
        // Text JSX: dòng bắt đầu bằng chữ (không phải code) hoặc text giữa >...<.
        const jsxText = /^[A-ZÀ-Ỹ·][^=;()]*\s[^=;()]*$/.test(trimmed)
          ? trimmed.replace(/\{[^}]*\}/g, ' ')
          : [...line.matchAll(/>([^<{]+)</g)].map((match) => match[1]).join(' ');
        if (forbidden.test(literals) || forbidden.test(jsxText)) {
          hits.push(`${file}:${index + 1}: ${trimmed}`);
        }
      });
    }
    expect(hits).toEqual([]);
  });

  it('nhãn thay thế tiếng Việt có mặt ở màn hình chính', () => {
    const shown = appScreens()
      .map((file) => fs.readFileSync(file, 'utf8'))
      .join('\n');
    expect(shown).toContain('chưa cấp mã truy cập API');
    expect(shown).toContain('Dữ liệu mẫu chỉ có 1 bệnh nhân');
    expect(shown).toContain('label="Mã đơn"');
  });
});

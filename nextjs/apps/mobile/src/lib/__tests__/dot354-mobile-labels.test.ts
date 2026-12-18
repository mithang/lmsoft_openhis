/**
 * dot-354: khóa chuỗi hiển thị mobile không còn thuật ngữ kỹ thuật tiếng Anh
 * sót ở màn Thông báo/Lịch trực (file/repo/deploy/CMS/push/tab/link).
 * Quét literal + text JSX của app/*.tsx và src/features, bỏ comment và
 * prop endpoint/testID (mapping gốc, không hiển thị).
 */
declare const require: (id: string) => {
  readFileSync: (path: string, encoding: string) => string;
  readdirSync: (path: string, options: { recursive: boolean }) => string[];
  existsSync: (path: string) => boolean;
};
declare const __dirname: string;

const fs = require('fs');

function screenFiles(): string[] {
  const roots = [
    `${__dirname}/../../../app`,
    `${__dirname}/../../features`,
    'app',
    'src/features',
  ];
  const files: string[] = [];
  for (const root of roots) {
    if (!fs.existsSync(root)) continue;
    for (const name of fs.readdirSync(root, { recursive: true })) {
      if (name.endsWith('.tsx') || name.endsWith('.ts')) files.push(`${root}/${name}`);
    }
    if (files.length > 0 && root.includes('app')) continue;
    if (files.length > 0) break;
  }
  if (files.length === 0) throw new Error('Không tìm thấy màn hình mobile');
  return files;
}

describe('dot-354 nhãn mobile tiếng Việt', () => {
  it('chuỗi hiển thị không còn file/repo/deploy/CMS/push/tab/link', () => {
    const forbidden = /\b(file|repo|deploy|CMS|push|tab|link)\b/;
    const hits: string[] = [];
    for (const file of screenFiles()) {
      if (file.includes('__tests__')) continue;
      const lines = fs.readFileSync(file, 'utf8').split('\n');
      lines.forEach((line, index) => {
        const trimmed = line.trim();
        if (trimmed.startsWith('*') || trimmed.startsWith('//')) return;
        if (line.includes('endpoint=') || line.includes('testID=')) return;
        const literals = [...line.matchAll(/'([^']*)'|"([^"]*)"|`([^`]*)`/g)]
          .map((match) => (match[1] ?? match[2] ?? match[3] ?? '').replace(/\$\{[^}]*\}/g, ''))
          .join(' ');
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

  it('nhãn thay thế tiếng Việt có mặt', () => {
    const shown = screenFiles()
      .map((file) => fs.readFileSync(file, 'utf8'))
      .join('\n');
    expect(shown).toContain('sửa tập tin nội dung rồi triển khai lại');
    expect(shown).toContain('thông báo đẩy khi có tin mới');
    expect(shown).toContain('mục Bệnh nhân / Hàng đợi');
  });
});

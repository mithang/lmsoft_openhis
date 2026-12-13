import React, { createElement } from 'react';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import NotFound from '@/app/not-found';

// esbuild chuyển JSX của not-found.tsx sang React.createElement (classic
// runtime — tsconfig jsx: preserve) nên cần React ở phạm vi global lúc render.
(globalThis as { React?: typeof React }).React = React;

/**
 * dot-32: trang 404 của portal Sett (trước đây copy-paste ghi "portal PDS").
 *
 * Cách test: render component sang HTML tĩnh bằng react-dom/server rồi assert
 * trên chuỗi — không cần @testing-library (repo không có dependency này) và
 * không cần jsdom (vitest env node). Dùng createElement thay cho JSX vì file
 * test là .ts (vitest chỉ include tests/unit/**\/*.test.ts).
 */
describe('not-found.tsx — trang 404 portal Sett (dot-32)', () => {
  it('ghi đúng "portal Sett", không còn "portal PDS"', () => {
    const html = renderToStaticMarkup(createElement(NotFound));
    expect(html).toContain('portal Sett');
    expect(html).not.toContain('portal PDS');
    expect(html).toContain('Không tìm thấy trang');
    expect(html).toContain('Về trang tổng quan');
  });
});

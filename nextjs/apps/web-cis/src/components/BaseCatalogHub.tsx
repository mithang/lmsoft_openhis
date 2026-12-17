'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CatalogClient } from '@/components/CatalogClient';
import { BASE_CATALOG_LINKS, BASE_CATALOG_TABS } from '@/lib/base-catalog';

/**
 * Hub danh mục nền CIS (dot-128 #141): tab khoa / chức vụ nhân viên /
 * dân tộc / quốc tịch / khu bệnh, mỗi tab bảng chỉ-đọc qua BFF
 * GET /api/danh-muc/<slug> (CatalogClient: loading/empty/error/tìm kiếm/
 * phân trang). Chỉ mount tab đang chọn để mỗi lần chỉ 1 fetch.
 * Thẻ link gom các trang danh mục/từ điển CIS đã có — không nhân bản.
 */
export function BaseCatalogHub() {
  const [activeSlug, setActiveSlug] = useState(BASE_CATALOG_TABS[0]?.slug ?? 'khoa');
  const active = BASE_CATALOG_TABS.find((t) => t.slug === activeSlug) ?? BASE_CATALOG_TABS[0];

  return (
    <div>
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Danh mục nền">
        {BASE_CATALOG_TABS.map((tab) => (
          <button
            key={tab.slug}
            type="button"
            role="tab"
            aria-selected={tab.slug === active?.slug}
            data-testid={`danh-muc-tab-${tab.slug}`}
            onClick={() => setActiveSlug(tab.slug)}
            className={`inline-flex min-h-[44px] items-center justify-center rounded-md border px-3 text-sm font-medium ${
              tab.slug === active?.slug
                ? 'border-teal-700 bg-teal-700 text-white'
                : 'border-slate-300 text-slate-800 hover:bg-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {active ? (
        <div className="mt-4" data-testid={`danh-muc-panel-${active.slug}`}>
          <p className="mb-3 text-sm text-slate-600">{active.note}</p>
          <CatalogClient
            key={active.slug}
            slug={active.slug}
            testId={`danh-muc-${active.slug}`}
            caption={active.caption}
            searchKeys={active.searchKeys}
            searchPlaceholder={active.searchPlaceholder}
            columns={active.columns}
            rowKeyFields={active.rowKeyFields}
            pageSize={active.pageSize}
            source={`BaseAPI POST api/.../${active.endpoint} qua máy chủ GET /api/danh-muc/${active.slug} (mã truy cập dịch vụ cổng mới).`}
          />
        </div>
      ) : null}

      <h2 className="mt-8 text-lg font-semibold text-slate-900">Danh mục &amp; từ điển CIS đã có trang riêng</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {BASE_CATALOG_LINKS.map((link) => (
          <Link prefetch={false}
            key={link.href}
            href={link.href}
            data-testid={`danh-muc-link-${link.href.slice(1)}`}
            className="block rounded-md border border-slate-300 p-3 hover:bg-slate-50"
          >
            <span className="text-sm font-medium text-teal-800">{link.label}</span>
            <span className="mt-1 block text-sm text-slate-600">{link.note}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

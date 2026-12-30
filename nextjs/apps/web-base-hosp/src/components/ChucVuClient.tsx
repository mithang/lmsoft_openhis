'use client';

import { useState } from 'react';
import { CatalogClient, type Row } from './CatalogClient';
import { DutyDoctors } from './DutyDoctors';
import { identityText } from '@/lib/identity-text';

/** Chức vụ: bảng 10 chức vụ + bấm 1 chức vụ → bảng bác sĩ ngoại trú theo chức vụ đó. */
export function ChucVuClient() {
  const [selected, setSelected] = useState<Row | null>(null);
  return (
    <div className="w-full max-w-none">
      <CatalogClient
        slug="chuc-vu"
        testId="chuc-vu"
        caption="Danh sách chức vụ"
        searchKeys={['dutyName', 'dutyCode', 'staffName', 'staffGh']}
        searchPlaceholder="Tìm kiếm chức vụ (tên / mã / nhân viên)"
        columns={[
          { key: 'dutyCode', header: 'Mã chức vụ', mono: true },
          { key: 'dutyName', header: 'Tên chức vụ' },
          { key: 'staffName', header: 'Nhân viên mẫu' },
          { key: 'staffGh', header: 'Mã nhân viên', mono: true },
        ]}
        rowKeyFields={['dutyCode', 'staffId']}
        source="Dữ liệu thật từ hệ thống gốc."
        onSelectRow={setSelected}
        selectLabel="Xem bác sĩ"
        selectControlsId="duty-doctors-panel"
      />
      {/* dot-2658 (X-21): announcer thường trực — bảng bác sĩ hiện
          bên dưới danh sách chức vụ khi chọn dòng. */}
      <p role="status" className="sr-only">
        {selected
          ? `Đã chọn chức vụ ${identityText(selected.dutyName)} — danh sách bác sĩ ngoại trú hiện bên dưới.`
          : ''}
      </p>
      {/* dot-2059: dutyCode/name object/bool không thành mã '[object Object]' gửi BFF. */}
      {selected ? (
        <DutyDoctors dutyCode={identityText(selected.dutyCode)} dutyName={identityText(selected.dutyName)} />
      ) : (
        <p className="mt-6 text-sm text-slate-600" data-testid="duty-doctors-hint">
          Bấm “Xem bác sĩ” ở một chức vụ để xem bác sĩ ngoại trú theo chức vụ đó.
        </p>
      )}
    </div>
  );
}

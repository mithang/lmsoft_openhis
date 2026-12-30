'use client';

import { useState } from 'react';
import { CatalogClient, type Row } from '../CatalogClient';
import { DutyDoctors } from './DutyDoctors';
import { identityText } from '@/lib/identity-text';

/** Chức vụ: bảng chức vụ + bấm 1 chức vụ → bảng bác sĩ ngoại trú theo chức vụ đó. */
export function ChucVuClient() {
  const [selected, setSelected] = useState<Row | null>(null);
  return (
    <div className="w-full max-w-none bg-white text-[#1f2a33] shadow-none">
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
      />
      {/* dot-2054: dutyCode/name object/bool/Infinity -> '' thay mã '[object Object]' gửi BFF. */}
      {selected ? (
        <DutyDoctors dutyCode={identityText(selected.dutyCode)} dutyName={identityText(selected.dutyName)} />
      ) : (
        <p className="mt-6 w-full max-w-none rounded-sm border border-[#d0d7de] bg-white px-4 py-3 text-sm leading-relaxed text-[#425466] shadow-none" data-testid="duty-doctors-hint">
          Bấm “Xem bác sĩ” ở một chức vụ để xem bác sĩ ngoại trú theo chức vụ đó.
        </p>
      )}
    </div>
  );
}

'use client';

import { useState } from 'react';
import { CatalogClient, type Row } from '../CatalogClient';
import { DutyDoctors } from './DutyDoctors';

/** Chức vụ: bảng 10 chức vụ + bấm 1 chức vụ → bảng bác sĩ ngoại trú theo chức vụ đó. */
export function ChucVuClient() {
  const [selected, setSelected] = useState<Row | null>(null);
  return (
    <div>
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
        source="BaseAPI POST api/organize/GetsysStaffDutyList qua BFF GET /api/danh-muc/chuc-vu."
        onSelectRow={setSelected}
        selectLabel="Xem bác sĩ"
      />
      {selected ? (
        <DutyDoctors dutyCode={String(selected.dutyCode ?? '')} dutyName={String(selected.dutyName ?? '')} />
      ) : (
        <p className="mt-6 text-sm text-slate-600" data-testid="duty-doctors-hint">
          Bấm “Xem bác sĩ” ở một chức vụ để xem bác sĩ ngoại trú theo chức vụ đó.
        </p>
      )}
    </div>
  );
}

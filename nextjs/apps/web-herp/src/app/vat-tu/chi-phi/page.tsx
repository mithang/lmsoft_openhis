import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';
import { SFXM_REL_COLUMNS } from '@/lib/danh-muc-grid';

export const dynamic = 'force-dynamic';

/** vat-tu/chi-phi — Khoản thu chi vật tư (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Khoản thu chi vật tư', description: 'Liên kết vật tư — hạng mục thu phí — đúng bản gốc.',
        action: 'SfxmRelList', columns: SFXM_REL_COLUMNS,
        searchFields: [{ name: 'sfdlCode', label: 'Hạng mục lớn thu phí', type: 'select', optionsAction: 'SfdlList', optionsValueKey: 'id', optionsTextKey: 'text', optionsEmptyLabel: '==Tất cả==' }, { name: 'productTypeId', label: 'Loại vật tư', type: 'select', optionsAction: 'TypeTree', optionsValueKey: 'id', optionsTextKey: 'text', optionsEmptyLabel: '==Tất cả==' }, { name: 'zt', label: 'Trạng thái', type: 'select', optionsEmptyLabel: '=Tất cả=', options: [{ value: '1', label: 'Hiệu lực' }, { value: '0', label: 'Không hiệu lực' }] }],
        submitAction: 'SfxmRelSubmit', entityKey: '',
        formFields: [{ name: 'productId', label: 'Mã vật tư', required: true }, { name: 'sfxmCode', label: 'Mã hạng mục thu', required: true }, { name: 'sfxmmc', label: 'Tên hạng mục thu' }, { name: 'sfdlCode', label: 'Mã đại loại', required: true }, { name: 'sfdlmc', label: 'Tên đại loại' }, { name: 'zt', label: 'Trạng thái', type: 'select', required: true, defaultValue: '1', options: [{ value: '1', label: 'Hiệu lực' }, { value: '0', label: 'Không hiệu lực' }] }],
        deleteAction: 'SfxmRelDelete',
      }} />
    </Shell>
  );
}

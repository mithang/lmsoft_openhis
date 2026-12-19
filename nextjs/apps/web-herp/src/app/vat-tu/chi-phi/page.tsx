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
        // dot-1589 form đúng ProductSfxm/Form gốc: selSfdl
        // GetAllSfdl + selSfxm GetSfmxBySfdl?sfdlCode (sfxmCode/
        // sfxmmc, '' ==Vui lòng chọn hạng mục==) phụ thuộc sfdlCode,
        // selProductType GetPatientTreeSelectJson chỉ nạp
        // selProduct GetProductbyType?typId (Id/name, ''
        // ==Vui lòng chọn vật tư==) phụ thuộc productTypeId và
        // không gửi productTypeId; sfxmmc/sfdlmc = nhãn option chọn.
        formFields: [
          { name: 'sfdlCode', label: 'Hạng mục lớn thu phí', type: 'select', required: true, optionsAction: 'SfdlList', optionsValueKey: 'id', optionsTextKey: 'text', optionsEmptyLabel: '==Vui lòng chọn==', derivedTextField: 'sfdlmc' },
          { name: 'sfxmCode', label: 'Hạng mục thu phí', type: 'select', required: true, optionsAction: 'SfxmBySfdl', optionsValueKey: 'sfxmCode', optionsTextKey: 'sfxmmc', optionsEmptyLabel: '==Vui lòng chọn hạng mục==', optionsDependsOn: 'sfdlCode', derivedTextField: 'sfxmmc' },
          { name: 'productTypeId', label: 'Loại vật tư', type: 'select', required: true, optionsAction: 'TypeTree', optionsValueKey: 'id', optionsTextKey: 'text', optionsEmptyLabel: '==Vui lòng chọn==', excludeFromSubmit: true },
          { name: 'productId', label: 'Vật tư', type: 'select', required: true, optionsAction: 'ProductByType', optionsValueKey: 'Id', optionsTextKey: 'name', optionsEmptyLabel: '==Vui lòng chọn vật tư==', optionsDependsOn: 'productTypeId', optionsDependsParam: 'typId' },
          { name: 'zt', label: 'Hiệu lực', type: 'checkbox', defaultValue: '1' },
        ],
        deleteAction: 'SfxmRelDelete',
      }} />
    </Shell>
  );
}

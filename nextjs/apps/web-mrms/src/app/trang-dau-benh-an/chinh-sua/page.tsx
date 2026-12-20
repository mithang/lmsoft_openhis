import { Shell } from '@/components/Shell';
import { ParityGrid, ParityWriteForm } from '@/components/MrmsParity';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-153: dữ liệu thật qua MRMS.API parity (bọc controller gốc MRMS Web). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chỉnh sửa trang đầu bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">Lưu thông tin cơ bản trang đầu và lưu gộp chẩn đoán/phẫu thuật.</p>
      <ParityGrid endpoint="/api/MainRecord/GetFormJson" columns={[]} filters={[{"name": "keyValue", "label": "Mã trang đầu"}, {"name": "zyh", "label": "Số nội trú"}]} note="" />
      <ParityWriteForm title="Lưu thông tin cơ bản" endpoint="/api/MainRecord/SubmitPatBasic"
        submitLabel="Lưu thông tin cơ bản"
        fields={[{name:'keyValue',label:'Mã bản ghi trang đầu (Id, không bắt buộc)'},{name:'XM',label:'Họ tên',required:true},{name:'BAH',label:'Số trang đầu',required:true},{name:'zyhArchive',label:'Số nội trú',required:true},{name:'RYTJ',label:'Đường nhập viện',required:true,options:[{value:'',label:'— Chọn đường nhập viện —'},{value:'1',label:'1 — Ngoại trú'},{value:'2',label:'2 — Cấp cứu'},{value:'3',label:'3 — Chuyển đến từ cơ sở y tế khác'},{value:'4',label:'4 — 120'},{value:'9',label:'9 — Khác'}]},{name:'ZYCS',label:'Số lần nội trú',required:true},{name:'XB',label:'Giới tính',required:true,options:[{value:'',label:'Vui lòng chọn'},{value:'1',label:'1 — Nam'},{value:'2',label:'2 — Nữ'},{value:'0',label:'0 — Giới tính chưa rõ'},{value:'9',label:'9 — Giới tính chưa rõ'}]},{name:'CSRQ',label:'Ngày sinh',type:'date',required:true},{name:'NL',label:'Tuổi',type:'number',step:'any',required:true},{name:'ZY',label:'Nghề nghiệp',required:true},{name:'SFZH',label:'Số CMND/CCCD',required:true},{name:'HY',label:'Tình trạng hôn nhân',required:true},{name:'HKDZ',label:'Địa chỉ hộ khẩu',required:true},{name:'RYSJ',label:'Thời gian nhập viện',type:'datetime-local',required:true},{name:'CYSJ',label:'Thời gian xuất viện',type:'datetime-local',required:true},{name:'MZZD',label:'Chẩn đoán ngoại trú (cấp cứu)',required:true},{name:'MZZDDM',label:'Mã bệnh',required:true},{name:'PATID',label:'Số bệnh án',required:true},{name:'YLFKFS',label:'Phương thức thanh toán y tế',required:true,options:[{value:'',label:'— Chọn phương thức thanh toán —'},{value:'1',label:'1 — Tự trả'},{value:'2',label:'2 — Bảo hiểm y tế'}]},{name:'LYFS',label:'Hình thức rời viện',required:true,options:[{value:'',label:'— Chọn hình thức rời viện —'},{value:'1',label:'1 — Rời viện theo y lệnh'},{value:'2',label:'2 — Y lệnh chuyển viện'},{value:'3',label:'3 — Y lệnh chuyển tới cơ sở dịch vụ y tế cộng đồng/Trạm y tế xã'},{value:'4',label:'4 — Rời viện không theo y lệnh'},{value:'5',label:'5 — Tử vong'},{value:'9',label:'9 — Khác'}]}]}
        wrapKind="patbasic" />
    </Shell>
  );
}

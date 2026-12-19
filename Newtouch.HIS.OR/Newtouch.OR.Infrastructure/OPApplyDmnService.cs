using NewtouchHIS.Lib.Base.Model;
using Newtouch.OR.ManageSystem.Domain.Entity;
using Newtouch.OR.ManageSystem.Domain.IDomainServices;
using Newtouch.OR.ManageSystem.Domain.ValueObjects;
using Newtouch.OR.ManageSystem.Infrastructure;
using System;
using System.Collections.Generic;
using SqlSugar;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using NewtouchHIS.Lib.Base.Exceptions;
using Newtouch.OR.ManageSystem.Domain.DTO;
using NewtouchHIS.Lib.Base.Exceptions;
using Newtouch.OR.ManageSystem.Domain.IRepository;
using Newtonsoft.Json.Linq;
using NewtouchHIS.Lib.Base.Model;
using NewtouchHIS.Lib.Base.Extension;

namespace Newtouch.OR.ManageSystem.DomainServices
{
    public class OPApplyDmnService : DmnServiceBase, IOPApplyDmnService
    {
        private readonly IORApplyInfoRepo _ORApplyInfoRepo;
        private readonly ISysStaffRepo _SysStaffRepo;
        private readonly ITemporary_ordersERepo _ITemporary_ordersERepo;
        private readonly IORApplyInfoExpandRepo _ORApplyInfoExpandRepo;



        public OPApplyDmnService(IORApplyInfoRepo orApplyInfoRepo, ISysStaffRepo sysStaffRepo, ITemporary_ordersERepo temporary_ordersERepo, IORApplyInfoExpandRepo orApplyInfoExpandRepo)
        {
            _ORApplyInfoRepo = orApplyInfoRepo;
            _SysStaffRepo = sysStaffRepo;
            _ITemporary_ordersERepo = temporary_ordersERepo;
            _ORApplyInfoExpandRepo = orApplyInfoExpandRepo;
        }
        /// <summary>
        /// Lấy danh sách bệnh nhân
        /// </summary>
        /// <param name="zyh"></param>
        /// <param name="OrgId"></param>
        /// <param name="type"></param>
        /// <param name="brzt"></param>
        /// <returns></returns>
        public IList<PatListVO> GetPatList(string keyword, string zyh, string bq, string ysgh, string OrgId, int type)
        {
            string sql = "";
            var para = new List<SugarParameter>();
            // dot-1707: OrgId/ysgh null truoc day fallback "1" nen thieu
            // co so/ma nhan vien van doc benh nhan co so 1 theo khu cua
            // staffgh "1" (exists StaffWard + type=0 loc a.ysgh). Caller
            // API/Web deu truyen OrganizeId/rygh session/identity that;
            // GetPatInfobyzyh ke ben truyen raw fail-closed. Nay null ->
            // rong, khong khop benh nhan nao. Chi doc.
            para.Add(new SugarParameter("@OrgId", OrgId??""));
            para.Add(new SugarParameter("@ysgh", ysgh??""));

            if (!string.IsNullOrWhiteSpace(zyh))
            {
                sql = @"SELECT [Id],a.[OrganizeId],[zyh],[blh],[xm],a.[py],[wb],[sfzh],[sex],[birth],[zybz],[sfqj],[DeptCode]
                        ,[WardCode],[ysgh],[BedCode] ch,cwmc,[ryrq],[rqrq],[cqrq],[wzjb],[hljb],[ryfs],[cyfs],[gdxmzxrq],[brxzdm],[brxzmc]
                        ,[cardno],[cardtype],[lxr],[lxrgx],[lxrdh],[zddm],[zdmc],[cyzddm],[cyzdmc],[Memo],[CreateTime]
                        ,[CreatorCode],[LastModifyTime],[LastModifierCode],a.[zt],(case when zyh=@zyh then 1 else 0 end ) isCheck,
                        c.cwmc,d.bqmc WardName,(case when datediff(yy,a.birth,getdate())>=1 then convert(varchar(3),datediff(yy,a.birth,getdate()))+' tuổi' else convert(varchar(2),datediff(mm,a.birth,getdate()))+' tháng' end  )nl
                        FROM [Newtouch_CIS].[dbo].[zy_brxxk] a  with(nolock)
                        left join NewtouchHIS_Base.dbo.V_S_xt_cw c with(nolock) on a.organizeid=c.organizeid and a.bedcode=c.cwcode and c.zt=1 
                        left join NewtouchHIS_Base..V_S_xt_bq  d with(nolock) on a.organizeid=d.organizeid and a.wardcode=d.bqcode and d.zt=1
                        where a.zt=1 and a.[OrganizeId]=@OrgId and a.zyh=@zyh
                        and exists(select 1 from NewtouchHIS_Base..V_C_Sys_StaffWard b with(nolock) 
		                        where a.organizeid=b.organizeid and b.staffgh=@ysgh and b.bqCode=a.WardCode and b.zt=1) ";

                para.Add(new SugarParameter("@zyh", zyh));
            }
            else
            {
                sql = @"SELECT [Id],a.[OrganizeId],[zyh],[blh],[xm],a.[py],[wb],[sfzh],[sex],[birth],[zybz],[sfqj],[DeptCode]
                        ,[WardCode],[ysgh],[BedCode] ch,cwmc,[ryrq],[rqrq],[cqrq],[wzjb],[hljb],[ryfs],[cyfs],[gdxmzxrq],[brxzdm],[brxzmc]
                        ,[cardno],[cardtype],[lxr],[lxrgx],[lxrdh],[zddm],[zdmc],[cyzddm],[cyzdmc],[Memo],[CreateTime]
                        ,[CreatorCode],[LastModifyTime],[LastModifierCode],a.[zt],0 isCheck,
                        c.cwmc,d.bqmc WardName,(case when datediff(yy,a.birth,getdate())>=1 then convert(varchar(3),datediff(yy,a.birth,getdate()))+' tuổi' else convert(varchar(2),datediff(mm,a.birth,getdate()))+' tháng' end  )nl
                        FROM [Newtouch_CIS].[dbo].[zy_brxxk] a  with(nolock)
                        left join NewtouchHIS_Base.dbo.V_S_xt_cw c with(nolock) on a.organizeid=c.organizeid and a.bedcode=c.cwcode and c.zt=1 
                        left join NewtouchHIS_Base..V_S_xt_bq  d with(nolock) on a.organizeid=d.organizeid and a.wardcode=d.bqcode and d.zt=1
                        where a.zt=1 and a.[OrganizeId]=@OrgId 
                        and exists(select 1 from NewtouchHIS_Base..V_C_Sys_StaffWard b with(nolock) 
		                        where a.organizeid=b.organizeid and b.staffgh=@ysgh and b.bqCode=a.WardCode  and b.zt=1) ";

                if (!string.IsNullOrWhiteSpace(keyword))
                {
                    sql += " and (zyh=@keyword or charindex(@keyword,xm)>0) ";
                    para.Add(new SugarParameter("@keyword", keyword));
                }

                if (!string.IsNullOrWhiteSpace(bq))
                {
                    sql += " and WardCode=@bq ";
                    para.Add(new SugarParameter("@bq", bq));
                }
            }

            //Đang nằm viện
            if (type == Convert.ToInt32(EnumZYBZ.Bqz))
            {
                sql += " and zybz in(" + Convert.ToInt32(EnumZYBZ.Bqz) + "," + Convert.ToInt32(EnumZYBZ.Zq) + ")";

            }
            //Xuất viện(Đã thanh toán,Chờ thanh toán)
            else if (type == Convert.ToInt32(EnumZYBZ.Ycy) || type == Convert.ToInt32(EnumZYBZ.Djz))
            {
                sql += " and zybz in(" + Convert.ToInt32(EnumZYBZ.Ycy) + "," + Convert.ToInt32(EnumZYBZ.Djz) + ") ";
            }
            else if (type == 0)
            {
                if (!string.IsNullOrWhiteSpace(ysgh))
                {
                    sql += " and a.ysgh=@ysgh ";
                }

            }

            return this.FindList<PatListVO>(sql, para.ToArray()).ToList();
        }

        public PatListVO GetPatInfobyzyh(string zyh, string ysgh, string OrgId)
        {
            string sql = "";
            var para = new List<SugarParameter>();
            para.Add(new SugarParameter("@OrgId", OrgId));
            para.Add(new SugarParameter("@ysgh", ysgh));
            sql = @"SELECT [Id],a.[OrganizeId],[zyh],[blh],[xm],a.[py],[wb],[sfzh],[sex],[birth],[zybz],[sfqj],[DeptCode]
                        ,[WardCode],[ysgh],[BedCode],[ryrq],[rqrq],[cqrq],[wzjb],[hljb],[ryfs],[cyfs],[gdxmzxrq],[brxzdm],[brxzmc]
                        ,[cardno],[cardtype],[lxr],[lxrgx],[lxrdh],[zddm],[zdmc],[cyzddm],[cyzdmc],[Memo],[CreateTime]
                        ,[CreatorCode],[LastModifyTime],[LastModifierCode],a.[zt],(case when zyh=@zyh then 1 else 0 end ) isCheck,
                        c.cwmc,d.bqmc WardName,(case when datediff(yy,a.birth,getdate())>=1 then convert(varchar(3),datediff(yy,a.birth,getdate()))+' tuổi' else convert(varchar(2),datediff(mm,a.birth,getdate()))+' tháng' end  )nl
                        FROM [Newtouch_CIS].[dbo].[zy_brxxk] a  with(nolock)
                        left join NewtouchHIS_Base.dbo.V_S_xt_cw c with(nolock) on a.organizeid=c.organizeid and a.bedcode=c.cwcode and c.zt=1 
                        left join NewtouchHIS_Base..V_S_xt_bq  d with(nolock) on a.organizeid=d.organizeid and a.wardcode=d.bqcode and d.zt=1
                        where a.zt=1 and a.[OrganizeId]=@OrgId and zyh=@zyh
                        and exists(select 1 from NewtouchHIS_Base..V_C_Sys_StaffWard b with(nolock) 
		                        where a.organizeid=b.organizeid and b.staffgh=@ysgh and b.bqCode=a.WardCode and b.zt=1) ";

            para.Add(new SugarParameter("@zyh", zyh));
            return this.FindList<PatListVO>(sql, para.ToArray()).FirstOrDefault();
        }

        public IList<ORApplyInfoEntity> GetOpApplybyzyh(string zyh, string sqlx, string orgId)
        {
            // dot-1698: Applyno cap theo co so (GetOPApplyNo orgId) nen
            // trung so don xuyen co so la that; join expand truoc day chi
            // applyno+px nen keo ssmcn/ssdm cua don co so khac (va dong
            // expand da xoa zt<>1, tien le getApplyExtendByApplyno loc
            // zt=1+OrganizeId). Chi doc.
            // dot-1742: expand px=1 trung hieu luc (writer luon Insert
            // khong dup-check) nhan doi dong don -> ban thang moi nhat
            // nhu OPRegister/OpArrangement. Chi doc.
            string sql = @"SELECT a.[OrganizeId],a.[Id],a.[Applyno],a.[zyh],[xm],[xb],[csrq],[sfz],[ks]
,[bq],[ch],[ryrq],[zd],[sqzt],b.ssmc ssmcn,b.[ssdm],[sssj],[ysgh],[ysxm]
,[AnesCode],ssbw,isgl,mzys,a.[zt],a.[CreateTime],a.[CreatorCode],a.[LastModifyTime],a.[LastModifierCode]
FROM [dbo].[OR_ApplyInfo] a with(nolock) 
left join [dbo].[OR_ApplyInfo_Expand] b
on a.applyno=b.applyno and a.OrganizeId=b.OrganizeId and b.zt=1 and b.px=1 and not exists (select 1 from [dbo].[OR_ApplyInfo_Expand] b2 where b2.Applyno=b.applyno and b2.OrganizeId=b.OrganizeId and b2.px=1 and b2.zt=1 and (isnull(b2.CreateTime,'1900-01-01')>isnull(b.CreateTime,'1900-01-01') or (isnull(b2.CreateTime,'1900-01-01')=isnull(b.CreateTime,'1900-01-01') and b2.Id>b.Id)))
    where a.zt='1' and a.[OrganizeId]=@orgId ";
            if (!string.IsNullOrWhiteSpace(zyh))
            {
                sql += " and a.zyh=@zyh ";
            }

            if (!string.IsNullOrWhiteSpace(sqlx))
            {
                sql += " and a.sqzt=@sqlx ";
            }

            sql += " order by isnull(a.LastModifyTime,a.CreateTime) desc  ";

            return this.FindList<ORApplyInfoEntity>(sql, new SugarParameter[] {
                new SugarParameter("@orgId",orgId),
                new SugarParameter("@zyh",zyh==null?"":zyh),
                new SugarParameter("@sqlx",sqlx==null?"":sqlx)
            });
        }
        public OpApplySubmitDTO GetOpApplybyApplyNo(string applyNo, string orgId)
        {
            var ety = _ORApplyInfoRepo.FindEntity(p => p.Applyno == applyNo && p.OrganizeId == orgId && p.zt == "1");
            if (ety == null)
            {
                throw new FailedException("Không tìm thấy thông tin đơn phẫu thuật hợp lệ!");
            }
            var applyInfo = ety.MapperTo<ORApplyInfoEntity, OpApplySubmitDTO>();
            // dot-1657: DTO bqmc/bedcode/zdmc không cùng tên trường
            // entity (bq/ch/zd) nên MapperTo same-name bỏ qua, payload
            // GetFormJson luôn null 3 trường và dòng Khu bệnh/Số
            // giường/Chẩn đoán ở chi tiết đơn không bao giờ hiện.
            // Writer gốc: ety.bq=pat.WardCode (MÃ khu — FE join tên
            // qua Getbqlist, không coi bqmc là tên sẵn), ety.ch=
            // pat.ch (BedCode; nhánh NewApplyInfo pat.cwmc, giữ
            // nguyên văn như cột ch dot-1623), ety.zd=pat.zdmc (tên
            // chẩn đoán). Chỉ điền khi đọc, payload ghi không đổi.
            applyInfo.bqmc = ety.bq;
            applyInfo.bedcode = ety.ch;
            applyInfo.zdmc = ety.zd;
            applyInfo.ssdm = new string[] { ety.ssdm };
            applyInfo.ssmcn = new string[] { ety.ssmcn };
            var ssEty = _ORApplyInfoExpandRepo.getApplyExtendByApplyno(orgId, applyNo);
            if (ssEty != null && ssEty.Count > 0)
            {
                applyInfo.ssdm = ssEty.Select(p => p.ssdm).ToArray();
                // dot-1384: ten MOI phau thuat expand (chinh + kem theo) theo
                // dung index ssdm; dong goc bi comment vi entity khong co
                // ssmcn (truong ten la ssmc). ssmcn[0] = ssmc px nho nhat =
                // ten phau thuat chinh nhu truoc (SubmitApplyForm ghi
                // ety.ssmcn va expand[0].ssmc cung cong thuc dto.ssmcn[0]).
                applyInfo.ssmcn = ssEty.Select(p => p.ssmc).ToArray();
            }
            if (!string.IsNullOrWhiteSpace(applyInfo.mzys) && string.IsNullOrWhiteSpace(applyInfo.mzysxm))
            {
                applyInfo.mzysxm = _SysStaffRepo.GetNameByGh(applyInfo.mzys, orgId);
            }
            return applyInfo;
        }
        /// <summary>
        /// Gửi thông tin đơn đăng ký
        /// </summary>
        /// <param name="dto"></param>
        /// <param name="keyValue"></param>
        /// <returns></returns>
        /// <exception cref="FailedException"></exception>
        public string SubmitApplyForm(OpApplySubmitDTO dto, string keyValue)
        {
            var pat = GetPatInfobyzyh(dto.zyh, dto.staffgh, dto.OrganizeId);
            if (pat == null)
            {
                throw new FailedException("Thông tin bệnh nhân bất thường!");
            }
            if (string.IsNullOrWhiteSpace(dto.ysgh))
            {
                throw new FailedException("Bác sĩ mổ chính không được để trống!");
            }
            string ysxm = _SysStaffRepo.GetNameByGh(dto.ysgh, dto.OrganizeId);
            if (!string.IsNullOrWhiteSpace(ysxm))
            {
                dto.ysxm = ysxm;
            }
            // G23: kiem tra mang phau thuat TRUOC khi tao so don (va truoc
            // transaction) — tranh NRE o dto.ssdm[0]/dto.ssmcn[0] va tranh
            // dot so don khi tao that bai; ssmcn phai du dai cho ssdm de
            // tranh IndexOutOfRange o ORApplyInfoExpandCreate.
            if (dto.ssdm == null || dto.ssdm.Length == 0)
            {
                throw new FailedException("Vui lòng chọn phẫu thuật");
            }
            if (dto.ssmcn == null || dto.ssmcn.Length == 0)
            {
                throw new FailedException("Vui lòng chọn phẫu thuật");
            }
            if (dto.ssmcn.Length < dto.ssdm.Length)
            {
                throw new FailedException("Danh sách phẫu thuật phụ không khớp danh sách phẫu thuật chính");
            }
            ORApplyInfoEntity ety = new ORApplyInfoEntity();
            var db = OrDb.GetConnection();
            db.Ado.BeginTran();
            try
            {
                if (!string.IsNullOrWhiteSpace(keyValue))
                {
                    //Thay đổi thông tin
                    ety = _ORApplyInfoRepo.FindEntity(p => p.Applyno == keyValue && p.zt == "1" && p.OrganizeId == dto.OrganizeId);
                    // G23: phan biet khong tim thay (khoa ao/khac co so) voi
                    // don doi trang thai — truoc day ca hai cung bao "Trang
                    // thai don phau thuat da thay doi".
                    if (ety == null)
                    {
                        throw new FailedException("Không tìm thấy đơn phẫu thuật hợp lệ!");
                    }
                    if (ety.sqzt == ((int)EnumSqzt.dsh).ToString())
                    {
                        ety.ssdm = dto.ssdm[0];
                        ety.ssmcn = dto.ssmcn[0].Replace(ety.ssdm, string.Empty).Trim();
                        ety.sssj = dto.sssj;
                        ety.ysgh = dto.ysgh;
                        ety.ysxm = dto.ysxm;
                        ety.AnesCode = dto.AnesCode;
                        ety.isgl = dto.isgl;
                        ety.ssbw = dto.ssbw;
                        ety.mzys = dto.mzys;
                        EntityHelper.Modify(ety, ety.Id);
                        db.Updateable(ety).ExecuteCommand();

                        //Xóa phẫu thuật phụ trợ
                        _ORApplyInfoExpandRepo.Delete(p => p.Applyno == ety.Applyno && p.OrganizeId == ety.OrganizeId && p.zt == "1");
                    }
                    else
                    {
                        throw new FailedException("Trạng thái đơn phẫu thuật đã thay đổi, không thể sửa!");
                    }
                }
                else
                {
                    ety = ApplyInfoEntityCreate(dto, pat);
                    db.Insertable(ety).ExecuteCommand();
                }
                dto.Applyno = ety.Applyno;
                #region Phẫu thuật phụ trợ
                var opList = ORApplyInfoExpandCreate(dto);
                if (opList != null && opList.Count > 0)
                {
                    db.Insertable(opList).ExecuteCommand();
                }
                #endregion
                db.Ado.CommitTran();
            }
            catch
            {
                db.Ado.RollbackTran();
                throw;
            }

            return ety.Applyno;
        }
        public string SubmitApplyForm(OpApplyDTO dto, string keyValue, string datas)
        {
            if (dto != null)
            {
                if (!string.IsNullOrWhiteSpace(dto.sq_zyh))
                {
                    var pat = GetPatInfobyzyh(dto.sq_zyh, dto.staffgh, dto.organizeid);


                    if (pat != null)
                    {
                        // G23: bac si mo chinh la bat buoc (nhu overload DTO)
                        // — truoc day thieu ysgh van tao don voi ysgh rong.
                        if (string.IsNullOrWhiteSpace(dto.ysgh))
                        {
                            throw new FailedException("Bác sĩ mổ chính không được để trống!");
                        }
                        string ysxm = _SysStaffRepo.GetNameByGh(dto.ysgh, dto.organizeid);
                        if (!string.IsNullOrWhiteSpace(ysxm))
                        {
                            dto.ysxm = ysxm;
                        }

                        ORApplyInfoEntity ety = new ORApplyInfoEntity();
                        if (!string.IsNullOrWhiteSpace(keyValue))
                        {
                            ety = _ORApplyInfoRepo.FindEntity(p => p.Applyno == keyValue && p.zt == "1" && p.OrganizeId == dto.organizeid);
                            // G23: phan biet khong tim thay / don da huy / don
                            // doi trang thai; chi cho sua don cho duyet (dsh).
                            // Truoc day sua don da huy van chay (FindEntity
                            // thay zt=1) va sua don da xep lich khong bi chan.
                            if (ety == null)
                            {
                                throw new FailedException("Không tìm thấy đơn phẫu thuật hợp lệ!");
                            }
                            if (ety.sqzt == ((int)EnumSqzt.yqx).ToString())
                            {
                                throw new FailedException("Đơn phẫu thuật đã bị hủy bỏ!");
                            }
                            if (ety.sqzt != ((int)EnumSqzt.dsh).ToString())
                            {
                                throw new FailedException("Trạng thái đơn phẫu thuật đã thay đổi, không thể sửa!");
                            }
                            {
                                ety.ssmcn = dto.ssmcn;
                                ety.ssdm = dto.ssdm;
                                ety.sssj = dto.sssj;
                                ety.ysgh = dto.ysgh;
                                ety.ysxm = dto.ysxm;
                                ety.AnesCode = dto.AnesCode;
                                ety.isgl = dto.isgl;
                                ety.ssbw = dto.ssbw;
                                ety.mzys = dto.mzys;
                                _ORApplyInfoRepo.SubmitForm(ety, ety.Id);

                                return ety.Applyno;
                            }
                        }
                        else
                        {
                            var newapplyinfo = NewApplyInfo(dto, pat);

                            #region Chèn vàoCIS bảng y lệnh
                            //JObject json = JObject.Parse(datas);
                            //Temporary_ordersEntity toe = new Temporary_ordersEntity();
                            //toe.OrganizeId = dto.organizeid;
                            //toe.WardCode = pat.WardCode;
                            //toe.DeptCode = pat.DeptCode;
                            //toe.ysgh = dto.ysgh;
                            //toe.pcCode = "00";
                            //toe.zxcs = 1;
                            //toe.zxzq = 1;
                            //toe.zxzqdw = 1;
                            //toe.zdm = "";
                            //toe.xmdm = dto.ssdm;//Mã phẫu thuật
                            //toe.xmmc = dto.ssmcn;
                            //toe.yzzt = 0;//Không rõ
                            //toe.dw = "";
                            //toe.zbbz = 0;
                            //toe.sl = 0;//Số lượng
                            //toe.dwlb = 0;
                            //toe.yzlx = 3;//Loại y lệnh
                            //toe.sssj = dto.sssj;
                            //var cjsj = DateTime.Parse(DateTime.Now.ToString());
                            //toe.kssj = cjsj;
                            //toe.zxr = dto.ysgh;//Người thực hiện bằng mã nhân viên bác sĩ
                            //string time = cjsj.ToString("yyyy-MM-dd");
                            //toe.yznr = dto.ssmcn + "  " + cjsj + "  " + time + "  ST";//Nội dung y lệnh=Tên phẫu thuật+Thời gian phẫu thuật+Tên bác sĩ+ST
                            //toe.zxksdm = "";//Khoa thực hiện
                            //toe.CreateTime = cjsj;
                            //toe.CreatorCode = pat.CreatorCode;
                            //toe.zt = pat.zt;
                            //toe.hzxm = json["xm"].ToString();
                            //toe.zyh = dto.sq_zyh;
                            //toe.LastModifyTime = DateTime.Parse(DateTime.Now.ToString());
                            //toe.zh = null;
                            //toe.sqdh = newapplyinfo;

                            //_ITemporary_ordersERepo.Submitlsyz(toe, keyValue);



                            #endregion



                            return newapplyinfo;
                        }


                    }
                    else
                    {
                        throw new FailedException("Thông tin bệnh nhân bất thường!");
                    }
                }
                else
                {
                    throw new FailedException("Thông tin bệnh nhân bất thường!");
                }
            }
            else
                throw new FailedException("Thông tin quan trọng không được để trống!");


        }

        private ORApplyInfoEntity ApplyInfoEntityCreate(OpApplySubmitDTO dto, PatListVO pat)
        {
            dto.Applyno = EFDBBaseFuncHelper.GetOPApplyNo(pat.OrganizeId);
            var ety = dto.MapperTo<OpApplySubmitDTO, ORApplyInfoEntity>();
            ety.sqzt = ((int)EnumSqzt.dsh).ToString();
            #region Thông tin bệnh nhân
            ety.zyh = pat.zyh;
            ety.xm = pat.xm;
            ety.xb = pat.sex;
            ety.csrq = pat.birth == null ? null : Convert.ToDateTime(pat.birth.ToString()).ToString("yyyy-MM-dd");
            ety.sfz = pat.sfzh;
            ety.ks = pat.DeptCode;
            ety.bq = pat.WardCode;
            ety.ch = pat.ch;
            ety.ryrq = pat.ryrq;
            ety.zd = pat.zdmc;
            #endregion
            ety.ssdm = dto.ssdm.Length == 0 ? throw new FailedException("Vui lòng chọn phẫu thuật") : dto.ssdm[0];
            // G23: phan tu mang co the null khi model-binding thua (vd chi
            // gui ssmcn[1]) — dung chuoi rong thay vi NRE o .Replace.
            ety.ssmcn = dto.ssmcn.Length == 0 ? throw new FailedException("Vui lòng chọn phẫu thuật") : (dto.ssmcn[0] ?? string.Empty).Replace(dto.ssdm[0] ?? string.Empty, string.Empty).Trim();
            EntityHelper.Create(ety, true);
            return ety;
        }

        private List<ORApplyInfoExpandEntity> ORApplyInfoExpandCreate(OpApplySubmitDTO dto)
        {
            var exList = new List<ORApplyInfoExpandEntity>();
            if (dto.ssdm.Length > 0)
            {
                //Thêm phẫu thuật phụ trợ
                for (int i = 0; i < dto.ssdm.Length; i++)
                {
                    if (!string.IsNullOrWhiteSpace(dto.ssdm[i]))
                    {
                        var ssObj = new ORApplyInfoExpandEntity();
                        ssObj.OrganizeId = !string.IsNullOrWhiteSpace(dto.OrganizeId) ? dto.OrganizeId : throw new FailedException("Thông tin cơ sở không được để trống");
                        ssObj.Applyno = !string.IsNullOrWhiteSpace(dto.Applyno) ? dto.Applyno : throw new FailedException("Số thứ tự đơn không được để trống");
                        ssObj.zyh = !string.IsNullOrWhiteSpace(dto.zyh) ? dto.zyh : throw new FailedException("Số nhập viện không được để trống"); ;
                        // G23: phong khi ssmcn ngan hon ssdm / phan tu null
                        // (model-binding thua) — dung chuoi rong thay vi
                        // IndexOutOfRange/NRE.
                        ssObj.ssmc = (dto.ssmcn != null && i < dto.ssmcn.Length && dto.ssmcn[i] != null) ? dto.ssmcn[i].Replace(dto.ssdm[0] ?? string.Empty, string.Empty).Trim() : string.Empty;
                        ssObj.ssdm = dto.ssdm[i];
                        ssObj.px = i + 1;
                        EntityHelper.Create(ssObj, true);
                        exList.Add(ssObj);
                    }
                }
            }
            return exList;
        }

        private string NewApplyInfo(OpApplyDTO dto, PatListVO pat)
        {
            ORApplyInfoEntity ety = new ORApplyInfoEntity();
            ety.OrganizeId = dto.organizeid;
            ety.Id = Guid.NewGuid().ToString();
            ety.Applyno = EFDBBaseFuncHelper.GetOPApplyNo(pat.OrganizeId);
            ety.zyh = pat.zyh;
            ety.xm = pat.xm;
            ety.xb = pat.sex;
            ety.csrq = pat.birth == null ? null : Convert.ToDateTime(pat.birth.ToString()).ToString("yyyy-MM-dd");
            ety.sfz = pat.sfzh;
            ety.ks = pat.DeptCode;
            ety.bq = pat.WardCode;
            ety.ch = pat.cwmc;
            ety.ryrq = pat.ryrq;
            ety.zd = pat.zdmc;
            ety.sqzt = ((int)EnumSqzt.dsh).ToString();
            ety.ssmcn = dto.ssmcn;
            ety.ssdm = dto.ssdm;
            ety.sssj = dto.sssj;
            ety.ysgh = dto.ysgh;
            ety.ysxm = dto.ysxm;
            ety.AnesCode = dto.AnesCode;
            ety.mzys = dto.mzys;
            ety.isgl = dto.isgl;
            ety.ssbw = dto.ssbw;

            _ORApplyInfoRepo.SubmitForm(ety, null);

            return ety.Applyno;
        }
    }
}

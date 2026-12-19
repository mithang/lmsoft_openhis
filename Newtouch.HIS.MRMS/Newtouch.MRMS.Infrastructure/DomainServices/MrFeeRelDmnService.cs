using Newtouch.MR.ManageSystem.Domain.Entity;
using Newtouch.MR.ManageSystem.Domain.IDomainServices;
using Newtouch.MR.ManageSystem.Domain.ValueObjects;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

using System;
using System.Collections.Generic;
using System.Linq;
using System.Linq.Expressions;
using SqlSugar;
using NewtouchHIS.Lib.Base;
using NewtouchHIS.Lib.Base.Exceptions;
using NewtouchHIS.Lib.Base.Extension;
using NewtouchHIS.Lib.Base.Model;
using NewtouchHIS.Lib.Base.Utilities;
using NewtouchHIS.Lib.Framework.Filter;
using NewtouchHIS.Lib.Framework.Operator;
using Newtouch.MR.ManageSystem.Infrastructure;

namespace Newtouch.MR.ManageSystem.DomainServices
{
    public class MrFeeRelDmnService : DmnServiceBase, IMrFeeRelDmnService
    {
        public MrFeeRelDmnService()
               
        {

        }


        /// <summary>
        /// Lấy danh sách thực thể phân trang
        /// </summary>
        /// <param name="pagination">Phân trang</param>
        /// <param name="keyword">Từ khóa lọc</param>
        public IList<bafeeRelVO> GetPagintionList(Pagination pagination, string keyword, string organizeId,string code)
        {
            var sql = new StringBuilder();
            sql.Append("select  a.*,b.name from [dbo].[mr_dic_sfxmrel] a  left join mr_dic_bafeetype b on a.feetypecode = b.code where a.zt != 0 ");
            List<SugarParameter> pars = null;
            if (!string.IsNullOrWhiteSpace(organizeId))
            {
                pars = pars ?? new List<SugarParameter>();
                sql.Append(" and a.organizeid = @organizeId");
                pars.Add(new SugarParameter("@organizeId", organizeId));
            }
            if (!string.IsNullOrWhiteSpace(code))
            {
                pars = pars ?? new List<SugarParameter>();
                sql.Append(" and b.code = @code");
                pars.Add(new SugarParameter("@code", code));
            }
            if (!string.IsNullOrWhiteSpace(keyword))
            {
                pars = pars ?? new List<SugarParameter>();
                sql.Append(" and(1 = 2");
                sql.Append(" or sfxm like @keyword");
                sql.Append(" or sfxmmc like @keyword");
                sql.Append(" or feetypecode like @keyword");
                sql.Append(" or b.name like @keyword");
                sql.Append(")");
                pars.Add(new SugarParameter("@keyword", "%" + keyword.Trim() + "%"));
            }
            return this.QueryWithPage<bafeeRelVO>(sql.ToString(), pagination, pars == null ? null : pars.ToArray());
        }

        /// <summary>
        /// Lấy cấp 2 cấp 3Nhóm thu phí lớn
        /// </summary>
        /// <param name="orgId"></param>
        /// <returns></returns>
        public IList<feeSelVO> GetFeeSel(string orgId)
        {
            string sql = @"select code,name from mr_dic_bafeetype with(nolock)
where zt='1'  and organizeid=@orgId and  Lev!=1";

            return this.FindList<feeSelVO>(sql, new SugarParameter[] {
                new SugarParameter("@orgId",orgId)
            });
        }

        public bafeeRelVO GetFormJson(string keyValue,string organizeId)
        {
            string sql = "select  a.*,b.name from [dbo].[mr_dic_sfxmrel] a  left join mr_dic_bafeetype b on a.feetypecode = b.code where 1 = 1 ";
            sql += "and a.zt=1 ";
            if (!string.IsNullOrWhiteSpace(organizeId))
            {
                sql += " and a.organizeId = @organizeId";
            }
            if (!string.IsNullOrWhiteSpace(keyValue))
            {
                sql += " and a.id=@id";
            }
            var para = new List<SugarParameter>();
           
            para.Add(new SugarParameter("@id", keyValue));
            para.Add(new SugarParameter("@organizeid", organizeId));
            return this.FindList<bafeeRelVO>(sql, para.ToArray()).FirstOrDefault();
        }


        /// <summary>
        /// Lưu biểu mẫu(Thêm mới, Sửa)
        /// </summary>
        /// <param name="entity">Đối tượng thực thể</param>
        /// <param name="keyValue">Giá trị khóa chính</param>
        public int SubmitForm(bafeeRelVO entity)
        {
                // G21: Id rong -> UPDATE id='' anh huong 0 row nhung controller cu van
                // Success gia; feetypecode rong -> ghi '' vao DB. Chan ngay tu dau,
                // controller kiem tra so row tra ve (0 row = khong tim thay).
                if (string.IsNullOrWhiteSpace(entity.Id))
                {
                    throw new FailedException("Không tìm thấy thông tin quan hệ thu phí.");
                }
                if (string.IsNullOrWhiteSpace(entity.feetypecode))
                {
                    throw new FailedException("Nhóm thu phí bệnh án không được để trống");
                }
                //Mã khoa HIS đã tồn tại Cập nhật
                string sql = "update [mr_dic_sfxmrel] set feetypecode=@feetypecode ,zt='1' ,LastModifyTime=@LastModifyTime ,LastModifierCode=@LastModifierCode where id = @id and organizeId=@organizeId";
                SugarParameter[] para ={
                new SugarParameter("@feetypecode",entity.feetypecode?? ""),
                new SugarParameter("@LastModifyTime",entity.CreateTime),
                new SugarParameter("@LastModifierCode",entity.CreatorCode ?? ""),
                new SugarParameter("@id",entity.Id ?? ""),
                new SugarParameter("@organizeId",entity.OrganizeId ?? ""),
                };
                return this.ExecuteSqlCommand(sql, para);
           
        }

		public int SaveForm(bafeeRelVO entity)
		{
			
			string sql = "  insert into mr_dic_sfxmrel values(@id,@organizeId,@sfxm,@sfxmmc,@feetypecode,@zt,@CreateTime,@CreatorCode,@LastModifyTime,@LastModifierCode)";
			SugarParameter[] para ={
				new SugarParameter("@feetypecode",entity.feetypecode?? ""),
				new SugarParameter("@LastModifyTime",entity.CreateTime),
				new SugarParameter("@LastModifierCode",entity.CreatorCode ?? ""),
				new SugarParameter("@id",entity.Id ?? ""),
				new SugarParameter("@organizeId",entity.OrganizeId ?? ""),
				new SugarParameter("@sfxm",entity.sfxm?? ""),
				new SugarParameter("@sfxmmc",entity.sfxmmc?? ""),
				new SugarParameter("@zt",entity.zt?? ""),
				new SugarParameter("@CreateTime",entity.CreateTime),
				new SugarParameter("@CreatorCode",entity.CreatorCode?? ""),
				};
			return this.ExecuteSqlCommand(sql, para);

		}

		//Hiển thị danh sách mục chọn đơn theo cây
		public IList<bafeeRelVO> GetPagintionListById(Pagination pagination, string organizeId, string id)
		{
			var sql = new StringBuilder();
			sql.Append("select a.id,b.name,a.OrganizeId,sfxm,a.sfxmmc,a.feetypecode,a.zt,a.CreateTime,a.CreatorCode,a.LastModifyTime,a.LastModifierCode from [dbo].[mr_dic_sfxmrel] a  left join mr_dic_bafeetype b on a.feetypecode = b.code where a.zt != 0 ");
			List<SugarParameter> pars = null;
			if (!string.IsNullOrWhiteSpace(organizeId))
			{
				pars = pars ?? new List<SugarParameter>();
				sql.Append(" and a.organizeid = @organizeId");
				pars.Add(new SugarParameter("@organizeId", organizeId));
			}
			if (!string.IsNullOrWhiteSpace(id))
			{
				pars = pars ?? new List<SugarParameter>();
				sql.Append(" and b.id =@id");
				pars.Add(new SugarParameter("@id", id));
			}
			return this.QueryWithPage<bafeeRelVO>(sql.ToString(), pagination, pars == null ? null : pars.ToArray());
		}

		//Hiển thị danh sách mục chọn nhiều theo cây
		public IList<bafeeRelVO> GetPagintionListByCodes(Pagination pagination, string organizeId, string ids)
		{
			ids = confirmEnding(ids, ",");
			//ids = "";
			//ids += "523b9c37-4453-41bf-93f2-6252f18384df" + ",";
			//ids += "D868C70A-3E4B-4618-B5FB-4E7B801543F9";
			//ids = "'523b9c37-4453-41bf-93f2-6252f18384df','D868C70A-3E4B-4618-B5FB-4E7B801543F9'";
			//ids = "'3F536F13 - 683C - 4D87 - 8E8E - F07097F81E12,00DA04CF - AB99 - 4219 - 9F8E-C1D4B86C4401','748DA7CB - 22A7 - 4506 - 8F2A - EBC394C791C7','862C772C - 86F1 - 443D - A90F - 6C407BE44A7D,523b9c37 - 4453 - 41bf - 93f2 - 6252f18384df','E17CC469 - 5419 - 4F92 - 972A - 2F3089D86C3C','70DBE0C5 - 1DBF - 4E6C - BF42 - DB50630195C2','C76DCEF8 - A93B - 4A62 - 8B9B - D524BA6A1662','D10C6D55 - 7D91 - 4A72 - 9067 - C1EC3C239828'";
			var sql = new StringBuilder();
			sql.Append("select b.id,b.name,a.OrganizeId,sfxm,a.sfxmmc,a.feetypecode,a.zt,a.CreateTime,a.CreatorCode,a.LastModifyTime,a.LastModifierCode from [dbo].[mr_dic_sfxmrel] a  left join mr_dic_bafeetype b on a.feetypecode = b.code where  a.zt != 0");
			List<SugarParameter> pars = null;
			if (!string.IsNullOrWhiteSpace(organizeId))
			{
				pars = pars ?? new List<SugarParameter>();
				sql.Append(" and a.organizeid = @organizeId");
				pars.Add(new SugarParameter("@organizeId", organizeId));
			}
			if (!string.IsNullOrWhiteSpace(ids))
			{
				pars = pars ?? new List<SugarParameter>();
				var idList = ids.Split(new[] { ',' }, StringSplitOptions.RemoveEmptyEntries)
					.Select(s => s.Trim())
					.Where(s => s.Length > 0)
					.ToList();
				if (idList.Count == 0)
				{
					sql.Append(" and 1=0");
				}
				else
				{
					var inNames = new List<string>();
					for (int i = 0; i < idList.Count; i++)
					{
						string pname = "@id" + i;
						inNames.Add(pname);
						pars.Add(new SugarParameter(pname, idList[i]));
					}
					sql.Append(" and b.id in (" + string.Join(",", inNames) + ")");
				}
			}
			return this.QueryWithPage<bafeeRelVO>(sql.ToString(), pagination, pars == null ? null : pars.ToArray());
		}

		public string confirmEnding(string str, string target)
		{
			if (string.IsNullOrEmpty(str))
			{
				return str;
			}
			if (str.EndsWith(target))
			{
				return str.Substring(0, str.Length-target.Length);
			}
			else
			{
				return str;
			}
			//if (str.Length >= target.Length)
			//{
			//	var start = str.Length - target.Length;
			//	var arr = str.Substring(start, target.Length);
			//	if (arr == target)
			//	{
			//		return str.Replace(target, "");
			//	}
			//	return str;
			//}
			//else {
			//	return str;
			//}

		}

		//Hiển thị danh sách mục chưa phân loại
		public IList<itemEntity> GetPagintionItem(Pagination pagination, string organizeId, string keyword,string hissfdl,string code)
		{
			var sql = new StringBuilder();
            var sqlyp = new StringBuilder();
            string strwhere = "";
            sql.Append(@"select sfxmCode, sfxmmc,sfdlCode,py
from  [NewtouchHIS_Base].[dbo].[V_S_xt_sfxm]  
where organizeId=@orgId  and sfxmcode not in (
	select  a.sfxm 
	from Newtouch_MRMS.dbo.[mr_dic_sfxmrel] a 
	where a.zt !=0  ");
            sqlyp.Append(@"select ypCode,ypmc,dlCode,py
from [NewtouchHIS_Base].[dbo].V_C_xt_yp 
where organizeId=@orgId  and ypCode not in (
	select  a.sfxm 
	from Newtouch_MRMS.dbo.[mr_dic_sfxmrel] a 
	where a.zt !=0 ");

            List<SugarParameter> pars = new List<SugarParameter>();
            if (!string.IsNullOrWhiteSpace(code))
            {
                sql.Append(" and feetypecode=@code ) ");
                sqlyp.Append(" and feetypecode=@code ) ");
                pars.Add(new SugarParameter("@code",  code));

            }
            else
            {
                sql.Append(" ) ");
                sqlyp.Append(" ) ");
            }
            if (!string.IsNullOrWhiteSpace(keyword))
			{				
				sql.Append(" and(sfxmCode like @keyword or sfxmmc like @keyword )");
                sqlyp.Append(" and(ypCode like @keyword or ypmc like @keyword )");
                pars.Add(new SugarParameter("@keyword", "%" + keyword.Trim() + "%"));
            }
            if (!string.IsNullOrWhiteSpace(hissfdl))
            {
                sql.Append(" and sfdlCode=@hissfdl ");
                sqlyp.Append("  and dlCode=@hissfdl ");
                pars.Add(new SugarParameter("@hissfdl", hissfdl ?? ""));
            }

            pars.Add(new SugarParameter("@orgId", organizeId));
            
            sql.Append(strwhere);
            sql.Append(" union all " + sqlyp);

			return this.QueryWithPage<itemEntity>(sql.ToString(), pagination, pars.ToArray());
		}

        public void SaveRelbyHissfdl(string code,string hissfdl,string user,string orgId)
        {
            if (!string.IsNullOrWhiteSpace(code) && !string.IsNullOrWhiteSpace(hissfdl))
            {
                // G21: hissfdl la thi 0 row khop -> loi sach thay vi Success gia;
                // chay lai chi insert row chua co (NOT EXISTS, gioi han theo org +
                // feetypecode hien tai) -> idempotent, chay lai khong tao trung.
                var matched = this.FindScalarList<int>(
                    "select count(*) from [NewtouchHIS_Base].[dbo].[V_S_xt_sfxm] with(nolock) where sfdlcode=@sfdl and OrganizeId=@orgId",
                    new SugarParameter("@sfdl", hissfdl),
                    new SugarParameter("@orgId", orgId)).FirstOrDefault();
                if (matched == 0)
                {
                    throw new FailedException("Không tìm thấy khoản thu HIS thuộc nhóm " + hissfdl + ".");
                }
                try
                {
                    string sql = @"insert into mr_dic_sfxmrel(Id,OrganizeId,sfxm,sfxmmc,feetypecode,zt,CreateTime,CreatorCode)
select newid(),OrganizeId,sfxmCode,sfxmmc,@code,'1',getdate(),@user 
from  [NewtouchHIS_Base].[dbo].[V_S_xt_sfxm] a with(nolock)
where sfdlcode=@sfdl and OrganizeId=@orgId 
and not exists(select 1 from mr_dic_sfxmrel b with(nolock) where a.sfxmCode=b.sfxm and b.zt='1' and b.OrganizeId=@orgId and b.feetypecode=@code)
";
                    int cnt = this.ExecuteSqlCommand(sql, new SugarParameter[] {
                        new SugarParameter("@code",code),
                        new SugarParameter("@sfdl",hissfdl),
                        new SugarParameter("@user",user),
                        new SugarParameter("@orgId",orgId)
                    });
                    // cnt == 0: tat ca da duoc phan loai truoc do -> Success idempotent.
                }
                catch (FailedException)
                {
                    throw;
                }
                catch (Exception)
                {
                    // G21: khong de lo ex.Message (co the chua text SQL / ten kieu
                    // exception mac dinh) nhu "Bất thường:..." cu.
                    throw new FailedException("Đồng bộ khoản thu HIS thất bại, vui lòng thử lại.");
                }
            }
            else
            {
                throw new FailedException("Nhóm thu phí bệnh án và nhóm thu phí HIS không được để trống!");
            }
        }
        public void SaveRelbyhissfxm(string code, string ids, string user, string orgId)
        {
            if (!string.IsNullOrWhiteSpace(code) &&!string.IsNullOrWhiteSpace(ids))
            {
                // G21: loc id rong TRUOC try (ids=",,," truoc day roi nhanh guard trong
                // try roi bi catch goi lai thanh "Bất thường:Exception of type ...").
                // FailedException chi set Msg (khong set Message) nen catch cu dung
                // ex.Message se de lo ten kieu exception mac dinh.
                // dot-483: dedupe khong phan biet hoa/thuong (collation SQL) de
                // so distinct ids yeu cau voi so ma khop; ids trung trong
                // request van la success hop le nhu cu.
                var idList = ids.Split(new[] { ',' }, StringSplitOptions.RemoveEmptyEntries)
                    .Select(s => s.Trim())
                    .Where(s => s.Length > 0)
                    .Distinct(StringComparer.OrdinalIgnoreCase)
                    .ToList();
                if (idList.Count == 0)
                {
                    throw new FailedException("Nhóm thu phí bệnh án và nhóm thu phí HIS không được để trống!");
                }
                var inNames = new List<string>();
                var pars = new List<SugarParameter>
                {
                    new SugarParameter("@code",code),
                    new SugarParameter("@user",user),
                    new SugarParameter("@orgId",orgId)
                };
                for (int i = 0; i < idList.Count; i++)
                {
                    string pname = "@id" + i;
                    inNames.Add(pname);
                    pars.Add(new SugarParameter(pname, idList[i]));
                }
                var countPars = new List<SugarParameter>
                {
                    new SugarParameter("@orgId",orgId)
                };
                for (int i = 0; i < idList.Count; i++)
                {
                    countPars.Add(new SugarParameter("@id" + i, idList[i]));
                }
                // dot-483: count(distinct sfxmCode) thay count(*) (view trung
                // dong mot ma co the che ma khac bi thieu). Partial
                // 0<matched<distinct truoc day insert tap con roi SUCCESS im
                // lang; nay fail ro TRUOC insert, khong ghi mot phan.
                var matched = this.FindScalarList<int>(
                    string.Format("select count(distinct sfxmCode) from [NewtouchHIS_Base].[dbo].[V_S_xt_sfxm] with(nolock) where sfxmCode in({0}) and OrganizeId=@orgId", string.Join(",", inNames)),
                    countPars.ToArray()).FirstOrDefault();
                if (matched == 0)
                {
                    throw new FailedException("Không tìm thấy khoản thu HIS tương ứng.");
                }
                if (matched < idList.Count)
                {
                    throw new FailedException("Chỉ tìm thấy " + matched + "/" + idList.Count + " khoản thu HIS tương ứng, chưa lưu khoản nào. Vui lòng kiểm tra lại danh sách đã chọn.");
                }
                try
                {
                    string sql = @"insert into mr_dic_sfxmrel(Id,OrganizeId,sfxm,sfxmmc,feetypecode,zt,CreateTime,CreatorCode)
select newid(),OrganizeId,sfxmCode,sfxmmc,@code,'1',getdate(),@user 
from  [NewtouchHIS_Base].[dbo].[V_S_xt_sfxm] a with(nolock)
where sfxmCode in({0}) and OrganizeId=@orgId 
and not exists(select 1 from mr_dic_sfxmrel b with(nolock) where a.sfxmCode=b.sfxm and b.zt='1' and b.OrganizeId=@orgId and b.feetypecode=@code)
";
                    sql = string.Format(sql, string.Join(",", inNames));
                    int cnt = this.ExecuteSqlCommand(sql, pars.ToArray());
                    // cnt == 0: tat ca da duoc phan loai truoc do -> Success idempotent.
                }
                catch (FailedException)
                {
                    throw;
                }
                catch (Exception)
                {
                    throw new FailedException("Đồng bộ khoản thu HIS thất bại, vui lòng thử lại.");
                }
            }
            else
            {
                throw new FailedException("Nhóm thu phí bệnh án và nhóm thu phí HIS không được để trống!");
            }
        }
    }
}

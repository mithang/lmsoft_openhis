
using Newtouch.CIS.Repository;
using NewtouchHIS.Lib.Base.Model;
using Newtouch.Domain.Entity;
using Newtouch.Domain.IRepository;
using System;
using Newtouch.CIS.Compat;
using System.Collections.Generic;
using System.Data.Common;
using System.Data.SqlClient;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Newtouch.Repository
{
    public class SysMedicineProfitLossReasonRepo : RepositoryBase<SysMedicineProfitLossReasonEntity>, ISysMedicineProfitLossReasonRepo
    {
        public SysMedicineProfitLossReasonRepo() : base()
        {
        }

        /// <summary>
        /// Theo lãi lỗ Loại Tra cứu nguyên nhân lãi lỗ
        /// </summary>
        /// <returns></returns>
        public List<SysMedicineProfitLossReasonEntity> GetLossProfitReasonListByType(string sylx)
        {
            // dot-149: entity map xt_ksbysyyy (không tồn tại ở DB demo nào) trong
            // khi SQL gốc ngay dưới (GetPagintionList) đọc xt_ypsyyy và bảng thật
            // nằm ở DB PDS (cột khớp entity, có dữ liệu). Đọc cross-DB đúng bảng
            // thật thay vì lỗi Invalid object name trên demo.
            var sql = "SELECT [syyyId],[syyy],[sybz],[zt],[px],[CreatorCode],[CreateTime],[LastModifyTime],[LastModifierCode] FROM "
                + DbConfigHelper.DbNames.Name("PdsDb", "NewtouchHIS_PDS") + ".[dbo].[xt_ypsyyy](nolock) WHERE zt='1'";
            if (!string.IsNullOrEmpty(sylx))
            {
                return this.SqlQuery(sql + " AND sybz IN (@sylx,'-1')",
                    new SqlSugar.SugarParameter("@sylx", sylx));
            }
            return this.SqlQuery(sql);
        }

        /// <summary>
        /// Lấy phút trang thực thể danh sách
        /// </summary>
        /// <param name="pagination"></param>
        /// <param name="keyword"></param>
        /// <returns></returns>
        public IList<SysMedicineProfitLossReasonEntity> GetPagintionList(Pagination pagination, string keyword)
        {
            var sql = new StringBuilder(string.Format(@"
            SELECT [syyyId]
                  ,[syyy]
                  ,[sybz]
                  ,[zt]
                  ,[px]
                  ,[CreatorCode]
                  ,[CreateTime]
                  ,[LastModifyTime]
                  ,[LastModifierCode]
              FROM {0}.[dbo].[xt_ypsyyy](nolock) where 1=1
            ", DbConfigHelper.DbNames.Name("PdsDb", "NewtouchHIS_PDS")));
            var pars = new List<DbParameter>();
            if (!string.IsNullOrWhiteSpace(keyword))
            {
                sql.Append(" and(1 = 2");
                sql.Append(" or syyy like @keyword");
                sql.Append(")");
                pars.Add(new SqlParameter("@keyword", "%" + keyword.Trim() + "%"));
            }
            return QueryWithPage<SysMedicineProfitLossReasonEntity>(sql.ToString(), pagination, pars.ToArray());
        }

        public void SubmitForm(SysMedicineProfitLossReasonEntity SyyyDTO, string keyValue)
        {
            var entity = new SysMedicineProfitLossReasonEntity
            {
                syyy = SyyyDTO.syyy,
                sybz = SyyyDTO.sybz,
                px = SyyyDTO.px,
                zt = SyyyDTO.zt == "true" ? "1" : "0"
            };
            if (!string.IsNullOrEmpty(keyValue))
            {
                // FIX-2B (B-CIS-03, cung mau AuxiliaryDictionary): SubmitForm sua
                // dung entity moi chi co 4 field + full-column Update nen se ghi
                // NULL de len CreatorCode/CreateTime goc. Nap ban goc de giu lai
                // khi phia post trong. (Bang xt_ksbysyyy khong co tren STG nen
                // chi kiem chung bang code, khong co bang chung live.)
                var oldEntity = FindEntity(keyValue);
                entity.Modify();
                entity.syyyId = keyValue;
                if (oldEntity != null)
                {
                    if (string.IsNullOrWhiteSpace(entity.CreatorCode))
                        entity.CreatorCode = oldEntity.CreatorCode;
                    if (entity.CreateTime == default)
                        entity.CreateTime = oldEntity.CreateTime;
                }
                Update(entity);
            }
            else
            {
                entity.Create(true);
                Insert(entity);
            }
        }
        public void DeleteForm(string keyValue)
        {
            Delete(p => p.syyyId == keyValue);
        }
    }
}

using Newtouch.OR.ManageSystem.Domain.Entity;
using Newtouch.OR.ManageSystem.Domain.IRepository;
using Newtouch.OR.ManageSystem.Infrastructure;
using System.Linq;
using NewtouchHIS.Lib.Base.Exceptions;
using NewtouchHIS.Lib.Base.Model;
using System.Collections.Generic;
using System.Text;
using SqlSugar;

namespace Newtouch.OR.ManageSystem.Repository
{
    /// <summary>
    /// Tạo bởi:chl
    /// Ngày:2019-11-06 10:22
    /// Mô tả:Hồ sơ xếp lịch phẫu thuật
    /// </summary>
    public class ORArrangementRepo : RepositoryBase<ORArrangementEntity>, IORArrangementRepo
    {
        /// <summary>
        /// Hàm tạo mặc định
        /// </summary>
        /// <param name="databaseFactory">EFFactory ngữ cảnh</param>
        public ORArrangementRepo()
        {
            
        }

        /// <summary>
        /// Lưu biểu mẫu(Thêm mới,Sửa)
        /// </summary>
        /// <param name="entity">Đối tượng thực thể</param>
        /// <param name="keyValue">Giá trị khóa chính</param>
        public int SubmitForm(ORArrangementEntity entity, string ApplyId,string ArrangeId)
        {
			if (!string.IsNullOrEmpty(ArrangeId))
			{
				var dbEntity = this.FindEntity(ArrangeId);
				// G23: lich khong ton tai -> loi ro rang thay vi NRE.
				if (dbEntity == null)
				{
					throw new FailedException("Không tìm thấy lịch xếp phẫu thuật");
				}
				// G23 merge-skip-null (G2): form chi gui cac truong da sua;
				// truong khong gui (null) giu nguyen gia tri cu thay vi bi
				// wipe ve null (ke ca zt NOT NULL). ApplyId/sqzt/zt do repo
				// tu dat, khong lay tu form.
				var ignoreProps = new List<string>() { "Id", "OrganizeId", "CreateTime", "CreatorCode", "LastModifyTime", "LastModifierCode", "ApplyId", "sqzt", "zt" };
				entity.MapperToSkipNull(dbEntity, ignoreProps);
				dbEntity.ApplyId = ApplyId;
				dbEntity.sqzt = "2";
				EntityHelper.Modify(dbEntity, ArrangeId);
				return Update(dbEntity);
			}
			else
			{
				// G23: dup-check them dieu kien co so (mot don chi co mot
				// lich hieu luc trong cung co so).
				if (this.IQueryable().Any(p => p.ApplyId == ApplyId && p.zt == "1" && p.OrganizeId == entity.OrganizeId))
				{
					throw new FailedException("Mã đơn đăng ký không được trùng lặp");
				}
				else
				{
					entity.ApplyId = ApplyId;
					entity.sqzt = "2";
					EntityHelper.Create(entity, true);
					return Insert(entity);
				}
			}
		}

        /// <summary>
        /// Xóa dữ liệu
        /// </summary>
        /// <param name="keyValue">Giá trị khóa chính</param>
        public int DeleteForm(string keyValue)
        {
            // G23: lich khong ton tai -> loi ro rang thay vi NRE.
            var dbEntity = this.FindEntity(keyValue);
            if (dbEntity == null)
            {
                throw new FailedException("Không tìm thấy lịch xếp phẫu thuật");
            }
            //properties
            dbEntity.sqzt = "3";
            EntityHelper.Modify(dbEntity, keyValue);
            return Update(dbEntity);
        }


        /// <summary>
        /// Trang đăng ký phẫu thuật,Lấy danh sách xếp lịch phẫu thuật ở trạng thái đã xếp lịch, đã đăng ký
        /// </summary>
        /// <param name="pagination"></param>
        /// <param name="keyword"></param>
        /// <returns></returns>
        public IList<ORArrangementEntity> GetPagintionListForRegistration(Pagination pagination, string keyword, string bq,string OrganizeId)
        {
            // dot-1725: OrganizeId rong truoc day bo loc co so nen doc
            // lich benh nhan (xm/zyh) moi co so; fail-closed nhu
            // OPRegister GetPagintionList dot-1718. Chi doc.
            if (string.IsNullOrWhiteSpace(OrganizeId))
            {
                if (pagination != null) pagination.records = 0;
                return new List<ORArrangementEntity>();
            }
            var sql = new StringBuilder();
            sql.Append("select * from OR_Arrangement(nolock) where  zt != 0");
            sql.Append(" and sqzt in(2,4)");
            List<SugarParameter> pars = null;
            if (!string.IsNullOrWhiteSpace(keyword))
            {
                pars = pars ?? new List<SugarParameter>();
                sql.Append(" and(1 = 2");
                sql.Append(" or xm like @keyword");
                sql.Append(" or zyh like @keyword");
                sql.Append(")");
                pars.Add(new SugarParameter("@keyword", "%" + keyword.Trim() + "%"));
			}
			if (!string.IsNullOrWhiteSpace(OrganizeId))
			{
				// dot-1725: keyword rong thi pars con null -> pars.Add
				// NRE; khoi tao nhu block keyword o tren.
				pars = pars ?? new List<SugarParameter>();
				sql.Append(" and OrganizeId=@OrganizeId");
				pars.Add(new SugarParameter("@OrganizeId", OrganizeId.Trim()));
			}
			if (!string.IsNullOrWhiteSpace(bq))
            {
                pars = pars ?? new List<SugarParameter>();
                sql.Append(" and bq=@bq");
                pars.Add(new SugarParameter("@bq", bq.Trim()));
            }
            return this.QueryWithPage<ORArrangementEntity>(sql.ToString(), pagination, pars == null ? null : pars.ToArray());
        }


        /// <summary>
        /// Trang đăng ký sau phẫu thuật,Sửa trạng thái xếp lịch(Lưu:Đã đăng ký Hủy:Đã xếp lịch)
        /// </summary>
        /// <param name="keyValue">Giá trị khóa chính</param>
        public int UpdateSqzt(string keyValue,string value)
        {
            // G23: lich khong ton tai -> loi ro rang thay vi NRE.
            var dbEntity = this.FindEntity(keyValue);
            if (dbEntity == null)
            {
                throw new FailedException("Không tìm thấy lịch xếp phẫu thuật");
            }
            //properties
            dbEntity.sqzt = value;
            EntityHelper.Modify(dbEntity, keyValue);
            return Update(dbEntity);
        }
    }
}
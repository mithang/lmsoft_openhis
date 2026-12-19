using Newtouch.Sett.Domain;
using Newtouch.Sett.Domain.Entity;
using Newtouch.Sett.Infrastructure;
using Newtouch.Sett.Repository;
using System;
using System.Linq;
using NewtouchHIS.Lib.Base.Exceptions;

namespace Newtouch.Sett.Repository
{
    public class OrderPayInfoRepo : RepositoryBase<OrderPayInfoEntity>, IOrderPayInfoRepo
    {
        public void SubmitInfo(OrderPayInfoEntity entity, string keyValue = null)
        {
            if (!string.IsNullOrWhiteSpace(keyValue))
            {
                var ety = Db.Queryable<OrderPayInfoEntity>().Where(p => p.Id == keyValue).ToList().FirstOrDefault();
                // dot-490: keyValue chi dinh ban ghi can sua; khong ton tai
                // -> fail ro (truoc day no-op im lang). Gan Id = keyValue
                // de update dung dong da kiem tra, rows=0 -> fail ro.
                // Khong doi money logic/payload success hop le.
                if (ety == null)
                {
                    throw new FailedException("Không tìm thấy bản ghi thanh toán cần sửa.");
                }
                entity.Id = keyValue;
                if (Db.Updateable(entity).ExecuteCommand() == 0)
                {
                    throw new FailedException("Không tìm thấy bản ghi thanh toán cần sửa.");
                }
            }
            else
            {
                entity.Id = Guid.NewGuid().ToString();
                entity.CreateTime = DateTime.Now;
                Db.Insertable(entity).ExecuteCommand();
            }
        }

        public OrderPayInfoEntity GetSuccessRecordByOutTradeNo(string outTradeNo)
        {
            var success = (int)Newtouch.Sett.Infrastructure.EnumPayStatus.Success;
            return IQueryable().Where(p => p.OutTradeNo == outTradeNo && p.PayStatus == success).ToList().FirstOrDefault();
        }
    }

    public class OrderRefundInfoRepo : RepositoryBase<OrderRefundInfoEntity>, IOrderRefundInfoRepo
    {
        public void SubmitInfo(OrderRefundInfoEntity entity, string keyValue)
        {
            if (!string.IsNullOrWhiteSpace(keyValue))
            {
                var ety = Db.Queryable<OrderRefundInfoEntity>().Where(p => p.Id == keyValue).ToList().FirstOrDefault();
                // dot-490: nhu OrderPayInfoRepo.SubmitInfo — khong ton tai /
                // update 0 row -> fail ro, khong no-op im lang.
                if (ety == null)
                {
                    throw new FailedException("Không tìm thấy bản ghi hoàn tiền cần sửa.");
                }
                entity.Id = keyValue;
                if (Db.Updateable(entity).ExecuteCommand() == 0)
                {
                    throw new FailedException("Không tìm thấy bản ghi hoàn tiền cần sửa.");
                }
            }
            else
            {
                entity.Id = Guid.NewGuid().ToString();
                entity.CreateTime = DateTime.Now;
                Db.Insertable(entity).ExecuteCommand();
            }
        }

        public decimal GetRefundedSumByOutTradeNo(string outTradeNo)
        {
            var success = (int)Newtouch.Sett.Infrastructure.EnumRefundStatus.Success;
            var unknown = (int)Newtouch.Sett.Infrastructure.EnumRefundStatus.UnKnown;
            return IQueryable().Where(p => p.OutTradeNo == outTradeNo && (p.RefundStatus == success || p.RefundStatus == unknown))
                .Select(p => p.Amount).ToList().Sum();
        }
    }
}

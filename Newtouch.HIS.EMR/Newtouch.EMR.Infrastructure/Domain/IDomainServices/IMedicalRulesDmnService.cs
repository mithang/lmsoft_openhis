using Newtouch.EMR.Domain.ValueObjects;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using Newtouch.EMR.Domain.IRepository;

namespace Newtouch.EMR.Domain.IDomainServices
{
    public interface IMedicalRulesDmnService
    {
        void SubmitForm(RulesEntityVo entity);
        // dot-145: overload cho EMR.API (không có session web/OperatorProvider)
        // — org/user truyền tường minh từ identity BFF đã kiểm chứng.
        // Method cũ giữ nguyên cho web.
        void SubmitForm(RulesEntityVo entity, string organizeId, string userCode);
    }
}

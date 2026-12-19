using Microsoft.AspNetCore.Mvc.Filters;

namespace NewtouchHIS.Lib.Framework.Filter
{
    /// <summary>
    /// MVC lớp cơ sở bộ lọc
    /// </summary>
    public abstract class ActionFilterAttributeBase : ActionFilterAttribute
    {
        /// <summary>
        /// hàm khởi tạo
        /// </summary>
        public ActionFilterAttributeBase()
        {

        }

        /// <summary>
        /// đối tượng yêu cầu
        /// </summary>
        //public HttpRequest request
        //{
        //    get
        //    {
        //        return request;
        //    }
        //}

        /// <summary>
        /// giá trị định tuyến
        /// </summary>
        //public RouteValueDictionary routeValues
        //{
        //    get
        //    {
        //        return this.routeValues;

        //    }
        //}

        /// <summary>
        /// lấy trong định tuyến Int giá trị
        /// </summary>
        /// <param name="name"></param>
        /// <param name="dftVal">giá trị mặc định0</param>
        /// <returns></returns>
        public int GetRouteIntVal(string name, int dftVal = 0)
        {
            if (string.IsNullOrEmpty(name)) return dftVal;
            // dot-496: ban port truoc day tu goi lai chinh no (de quy vo han ->
            // StackOverflow, chet process) vi phan tra cuu route/request chua port
            // (base khong giu HttpContext). Tra gia tri mac dinh nhu fallback trong
            // code goc da comment ben duoi, thay vi crash.
            return dftVal;
            //object rVal = null;
            //if (rVal == null)
            //    rVal = this.request.Params[name];
            //if (rVal == null)
            //    rVal = this.GetRouteIntVal[name];
            //if (rVal != null)
            //{
            //    int.TryParse(rVal.ToString(), out dftVal);
            //}
            //return dftVal;
        }

        /// <summary>
        /// lấy trong định tuyến String giá trị
        /// </summary>
        /// <param name="name"></param>
        /// <param name="dftVal">giá trị mặc định null</param>
        /// <returns></returns>
        public string GetRouteStringVal(string name, string dftVal = null)
        {
            // dot-496: nhu GetRouteIntVal - ban port tu goi lai chinh no (de quy
            // vo han). Tra gia tri mac dinh thay vi crash.
            return dftVal;
            //if (string.IsNullOrEmpty(name)) return (dftVal ?? string.Empty);
            //object rVal = null;
            //if (rVal == null)
            //    rVal = request.Params[name];
            //if (rVal == null)
            //    rVal = routeValues[name];
            //if (rVal != null)
            //{
            //    return rVal.ToString();
            //}
            //return dftVal;
        }

    }
}

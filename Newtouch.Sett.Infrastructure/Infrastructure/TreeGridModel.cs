using Newtonsoft.Json.Linq;

namespace Newtouch.Sett.Infrastructure
{
    /// <summary>
    /// jqGrid tree-grid row model. Re-implemented for the Core port
    /// (the original lived in the Framework-only Newtouch.Common binary).
    /// </summary>
    public class TreeGridModel
    {
        public string id { get; set; }
        public bool isLeaf { get; set; }
        public string parentId { get; set; }
        public bool expanded { get; set; }
        public string entityJson { get; set; }
    }

    public static class TreeGridExtensions
    {
        /// <summary>
        /// Builds the treegrid JSON payload: { rows: [ merged entity fields + tree meta ] }.
        /// entityJson, when valid JSON, is merged into the row so the grid columns bind.
        /// </summary>
        public static string TreeGridJson(this System.Collections.Generic.List<TreeGridModel> treeList, object _ = null)
        {
            var rows = new JArray();
            if (treeList != null)
            {
                var byId = new System.Collections.Generic.Dictionary<string, TreeGridModel>();
                foreach (var m in treeList)
                {
                    if (!string.IsNullOrWhiteSpace(m.id) && !byId.ContainsKey(m.id)) byId[m.id] = m;
                }
                foreach (var item in treeList)
                {
                    JObject row;
                    try
                    {
                        row = string.IsNullOrWhiteSpace(item.entityJson)
                            ? new JObject()
                            : JObject.Parse(item.entityJson);
                    }
                    catch
                    {
                        row = new JObject();
                        row["entityJson"] = item.entityJson;
                    }
                    row["id"] = item.id;
                    row["parentId"] = item.parentId;
                    row["parent"] = item.parentId;
                    row["isLeaf"] = item.isLeaf;
                    row["expanded"] = item.expanded;
                    int level = 0;
                    var pid = item.parentId;
                    var guard = 0;
                    while (!string.IsNullOrWhiteSpace(pid) && pid != "0"
                        && byId.TryGetValue(pid, out var parent) && guard++ < 1000)
                    {
                        level++;
                        pid = parent.parentId;
                    }
                    row["treeLevel"] = level;
                    // dot-239 (nhu dot-238 Herp): entity co the co "level" nghiep vu;
                    // do sau cay khong duoc ghi de.
                    if (row["level"] == null) row["level"] = level;
                    rows.Add(row);
                }
            }
            return new JObject { ["rows"] = rows }.ToString();
        }
    }
}

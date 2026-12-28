using System;
using System.Collections.Generic;
using System.Linq;

// 島：どの行動（＝仲間）がどの島にいるか。いまは1つ目だけ。2つ目からは、ここに足していく。
namespace Otetsudai.Core
{
    public class IslandDef
    {
        public string name;
        /// <summary>この島の仲間の行動 ID（仲間は "c_"＋行動 ID）</summary>
        public string[] actionIds;
    }

    public static class Islands
    {
        public static readonly IslandDef[] All =
        {
            new IslandDef
            {
                name = "はじまりの しま",
                actionIds = new[] { "A01", "A02", "A03", "A04", "A05", "H01", "H02", "H03", "K01", "K03", "K05", "X01" },
            },
        };

        public static IslandDef Get(int index) => All[Math.Max(0, Math.Min(All.Length - 1, index))];

        public static List<ActionDef> Actions(ContentData content, int island) =>
            Get(island).actionIds.Select(content.Action).ToList();
    }
}

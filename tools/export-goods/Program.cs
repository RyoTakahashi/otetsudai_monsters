using System;
using System.Linq;
using System.Text.Json;
using Otetsudai.Core;
using Otetsudai.Village;

// 部品1つ = [形, x, y, z, 幅, 高さ, 奥行, 回転x, y, z, 色, 光る(1/0), ゆれる(1/0)]
static class Program
{
    static double R(float v) => Math.Round(v, 3);

    static void Main()
    {
        var rows = Goods.All.SelectMany(g => Enumerable.Range(0, g.colors).Select(c =>
        {
            var s = GoodsShapes.Build(g.id, c);
            return JsonSerializer.Serialize(new
            {
                key = g.id + ":" + c,
                name = Goods.FullName(g, c),
                g.small,
                g.tier,
                radius = R(g.radius),
                sway = new[] { R(s.pivotY), R(s.swayAngle), R(s.swaySpeed), s.swayX ? 1 : 0 },
                parts = s.parts.Select(p => new object[] { (int)p.shape, R(p.x), R(p.y), R(p.z), R(p.sx), R(p.sy), R(p.sz), R(p.rx), R(p.ry), R(p.rz), p.color, p.glow ? 1 : 0, p.moving ? 1 : 0 }),
            }, new JsonSerializerOptions { Encoder = System.Text.Encodings.Web.JavaScriptEncoder.UnsafeRelaxedJsonEscaping });
        }));
        Console.WriteLine("[\n" + string.Join(",\n", rows) + "\n]");
    }
}

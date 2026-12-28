using System;
using System.Collections.Generic;

// 家具・小物の形。部品（箱・玉・筒…）の並びだけを持つ（UnityEngine に依存しない）。組み立ては GoodsFactory。
// 向き：正面は -z（カメラのほう）。大きさの目安：分身の背が 1.6、仲間が 1 くらい。
namespace Otetsudai.Village
{
    public enum PartShape { Box, Ball, Soft, Cyl, Cone, Ring }

    /// <summary>部品1つ。位置は中心、大きさは直径・高さ</summary>
    public class Part
    {
        public PartShape shape;
        public float x, y, z, sx, sy, sz, rx, ry, rz;
        public string color;
        public float gloss;
        /// <summary>夜に光る</summary>
        public bool glow;
        /// <summary>ゆれる部品（ブランコの座るところなど）</summary>
        public bool moving;
    }

    public class GoodsShape
    {
        public readonly List<Part> parts = new List<Part>();
        /// <summary>ゆれの支点の高さ・角度・1秒の速さ。向きは swayX なら前後、そうでなければ左右</summary>
        public float pivotY, swayAngle, swaySpeed;
        public bool swayX;

        bool moving;

        public GoodsShape Moving(bool on) { moving = on; return this; }

        public Part Add(PartShape shape, float x, float y, float z, float sx, float sy, float sz, string color, float rx = 0, float ry = 0, float rz = 0)
        {
            var p = new Part { shape = shape, x = x, y = y, z = z, sx = sx, sy = sy, sz = sz, color = color, rx = rx, ry = ry, rz = rz, moving = moving };
            parts.Add(p);
            return p;
        }

        public Part Box(float x, float y, float z, float sx, float sy, float sz, string c, float rx = 0, float ry = 0, float rz = 0) => Add(PartShape.Box, x, y, z, sx, sy, sz, c, rx, ry, rz);
        public Part Ball(float x, float y, float z, float d, string c) => Add(PartShape.Ball, x, y, z, d, d, d, c);
        public Part Oval(float x, float y, float z, float sx, float sy, float sz, string c, float rx = 0, float ry = 0, float rz = 0) => Add(PartShape.Ball, x, y, z, sx, sy, sz, c, rx, ry, rz);
        public Part Soft(float x, float y, float z, float sx, float sy, float sz, string c, float rx = 0, float ry = 0, float rz = 0) => Add(PartShape.Soft, x, y, z, sx, sy, sz, c, rx, ry, rz);
        public Part Cyl(float x, float y, float z, float d, float h, string c, float rx = 0, float ry = 0, float rz = 0) => Add(PartShape.Cyl, x, y, z, d, h, d, c, rx, ry, rz);
        public Part Cone(float x, float y, float z, float d, float h, string c, float rx = 0, float ry = 0, float rz = 0) => Add(PartShape.Cone, x, y, z, d, h, d, c, rx, ry, rz);
        public Part Ring(float x, float y, float z, float d, string c, float rx = 0, float ry = 0, float rz = 0) => Add(PartShape.Ring, x, y, z, d, d, d, c, rx, ry, rz);
    }

    public static class GoodsShapes
    {
        // 色ちがい（Goods.ColorNames の順：ももいろ・そらいろ・きいろ・みどり）
        static readonly string[] Main = { "#f590ae", "#74b3ea", "#f6cb4c", "#7fc98a" };
        static readonly string[] Light = { "#fcd3de", "#cbe4f8", "#fdeeb8", "#cfeed2" };
        static readonly string[] Dark = { "#d96c8e", "#4f8fcb", "#dba62c", "#57a565" };

        const string Wood = "#b98a5c", WoodDark = "#8f6642", WoodLight = "#ddb98a", White = "#fdf8ee", Stone = "#c3c0b8", StoneDark = "#a5a29a";
        const string Leaf = "#5fae5c", LeafLight = "#86c76c", Soil = "#8a6244", Water = "#6ec3ee", Foam = "#e6f6ff", Lamp = "#ffe08a", Yellow = "#f8d35a", Red = "#e8685f";

        public static GoodsShape Build(string id, int color)
        {
            string m = Main[color % 4], l = Light[color % 4], d = Dark[color % 4];
            var s = new GoodsShape();
            switch (id)
            {
                case "chair":
                    foreach (int i in new[] { -1, 1 }) foreach (int k in new[] { -1, 1 }) s.Cyl(i * 0.3f, 0.2f, k * 0.27f, 0.12f, 0.4f, Wood);
                    s.Box(0, 0.44f, 0, 0.85f, 0.14f, 0.78f, m);
                    s.Soft(0, 0.55f, -0.03f, 0.7f, 0.18f, 0.62f, l);
                    s.Box(0, 0.88f, 0.33f, 0.85f, 0.82f, 0.14f, m);
                    s.Soft(0, 0.92f, 0.24f, 0.56f, 0.5f, 0.14f, l);
                    s.Ball(-0.36f, 1.3f, 0.33f, 0.17f, d);
                    s.Ball(0.36f, 1.3f, 0.33f, 0.17f, d);
                    break;
                case "table":
                    s.Cyl(0, 0.05f, 0, 0.75f, 0.1f, WoodDark);
                    s.Cyl(0, 0.33f, 0, 0.2f, 0.56f, Wood);
                    s.Cyl(0, 0.64f, 0, 1.5f, 0.12f, m);
                    s.Cyl(0, 0.71f, 0, 1.2f, 0.04f, l);
                    // コップと おかし
                    s.Cyl(-0.28f, 0.82f, -0.1f, 0.2f, 0.2f, White);
                    s.Ring(-0.41f, 0.82f, -0.1f, 0.13f, White);
                    s.Cyl(0.25f, 0.75f, 0.05f, 0.46f, 0.04f, White);
                    s.Oval(0.17f, 0.82f, 0.02f, 0.17f, 0.12f, 0.17f, "#d9a05b");
                    s.Oval(0.34f, 0.82f, 0.04f, 0.17f, 0.12f, 0.17f, "#c98a4a");
                    s.Oval(0.25f, 0.9f, 0.06f, 0.17f, 0.12f, 0.17f, "#e0ad6c");
                    break;
                case "bench":
                    foreach (int i in new[] { -1, 1 })
                    {
                        s.Box(i * 0.68f, 0.22f, 0, 0.14f, 0.44f, 0.6f, WoodDark);
                        s.Box(i * 0.68f, 0.72f, 0.27f, 0.12f, 0.7f, 0.12f, WoodDark, -8f);
                    }
                    s.Box(0, 0.47f, -0.18f, 1.75f, 0.1f, 0.24f, m);
                    s.Box(0, 0.47f, 0.1f, 1.75f, 0.1f, 0.24f, m);
                    s.Box(0, 0.76f, 0.21f, 1.75f, 0.2f, 0.1f, m, -8f);
                    s.Box(0, 1.02f, 0.25f, 1.75f, 0.2f, 0.1f, m, -8f);
                    s.Soft(-0.5f, 0.64f, 0.02f, 0.4f, 0.36f, 0.2f, l, -15f, 0, 12f);
                    break;
                case "flowerbed":
                    s.Box(0, 0.17f, -0.42f, 1.7f, 0.34f, 0.14f, m);
                    s.Box(0, 0.17f, 0.42f, 1.7f, 0.34f, 0.14f, m);
                    s.Box(-0.8f, 0.17f, 0, 0.14f, 0.34f, 0.84f, m);
                    s.Box(0.8f, 0.17f, 0, 0.14f, 0.34f, 0.84f, m);
                    s.Box(0, 0.16f, 0, 1.56f, 0.26f, 0.78f, Soil);
                    for (int i = 0; i < 4; i++)
                    {
                        Flower(s, -0.57f + i * 0.38f, 0.28f, 0.17f, 0.42f, i % 2 == 0 ? m : White, 0.13f);
                        Flower(s, -0.57f + i * 0.38f, 0.28f, -0.2f, 0.24f, i % 2 == 0 ? Yellow : l, 0.11f);
                    }
                    break;
                case "lamp":
                    s.Cyl(0, 0.06f, 0, 0.5f, 0.12f, WoodDark);
                    s.Cyl(0, 0.85f, 0, 0.12f, 1.5f, Wood);
                    s.Ball(0, 1.72f, 0, 0.5f, Lamp).glow = true;
                    s.Cone(0, 2.06f, 0, 0.82f, 0.42f, m);
                    s.Cyl(0, 1.86f, 0, 0.82f, 0.05f, l);
                    s.Ball(0, 2.3f, 0, 0.13f, d);
                    break;
                case "mailbox":
                    s.Cyl(0, 0.35f, 0, 0.16f, 0.7f, Wood);
                    s.Box(0, 0.92f, 0, 0.62f, 0.5f, 0.72f, m);
                    s.Cyl(0, 1.14f, 0, 0.62f, 0.72f, m, 90f);
                    s.Box(0, 1.08f, -0.37f, 0.38f, 0.07f, 0.04f, d);
                    s.Box(0, 0.86f, -0.37f, 0.3f, 0.2f, 0.04f, White);
                    s.Ball(0, 0.87f, -0.4f, 0.09f, Red);
                    s.Cyl(0.35f, 1.12f, 0.1f, 0.05f, 0.4f, WoodDark);
                    s.Box(0.35f, 1.36f, -0.02f, 0.05f, 0.18f, 0.28f, Yellow);
                    break;
                case "swing":
                    foreach (int i in new[] { -1, 1 })
                    {
                        s.Cyl(i * 1.0f, 1.0f, -0.36f, 0.14f, 2.15f, Wood, 20f);
                        s.Cyl(i * 1.0f, 1.0f, 0.36f, 0.14f, 2.15f, Wood, -20f);
                        s.Ball(i * 1.0f, 2.0f, 0, 0.28f, m);
                    }
                    s.Cyl(0, 2.0f, 0, 0.15f, 2.0f, m, 0, 0, 90f);
                    s.pivotY = 2.0f; s.swayAngle = 14f; s.swaySpeed = 1.6f; s.swayX = true;
                    s.Moving(true);
                    foreach (int i in new[] { -1, 1 }) s.Cyl(i * 0.42f, 1.23f, 0, 0.05f, 1.5f, WoodLight);
                    s.Box(0, 0.48f, 0, 1.05f, 0.12f, 0.46f, m);
                    s.Soft(0, 0.58f, 0, 0.78f, 0.16f, 0.4f, l);
                    s.Moving(false);
                    break;
                case "fountain":
                    s.Cyl(0, 0.2f, 0, 2.6f, 0.4f, Stone);
                    s.Cyl(0, 0.41f, 0, 2.25f, 0.04f, Water);
                    for (int i = 0; i < 10; i++)
                    {
                        float a = i * (float)Math.PI / 5f;
                        s.Oval((float)Math.Cos(a) * 1.23f, 0.42f, (float)Math.Sin(a) * 1.23f, 0.42f, 0.24f, 0.42f, i % 2 == 0 ? m : White);
                    }
                    s.Cyl(0, 0.75f, 0, 0.34f, 0.75f, Stone);
                    s.Soft(0, 1.12f, 0, 1.15f, 0.36f, 1.15f, m);
                    s.Cyl(0, 1.27f, 0, 0.92f, 0.05f, Water);
                    s.Cyl(0, 1.42f, 0, 0.14f, 0.35f, White);
                    s.pivotY = 0f; s.swayAngle = 3f; s.swaySpeed = 5f;
                    s.Moving(true);
                    s.Oval(0, 1.78f, 0, 0.26f, 0.5f, 0.26f, Foam);
                    for (int i = 0; i < 6; i++)
                    {
                        float a = i * (float)Math.PI / 3f;
                        float cx = (float)Math.Cos(a), cz = (float)Math.Sin(a);
                        s.Ball(cx * 0.2f, 1.86f, cz * 0.2f, 0.17f, Foam);
                        s.Ball(cx * 0.38f, 1.68f, cz * 0.38f, 0.14f, Water);
                        s.Ball(cx * 0.62f, 1.0f, cz * 0.62f, 0.13f, Foam);
                        s.Ball(cx * 0.7f, 0.72f, cz * 0.7f, 0.13f, Water);
                    }
                    s.Moving(false);
                    break;
                case "tent":
                    s.Cyl(0, 0.03f, -0.1f, 2.75f, 0.06f, l);
                    s.Cone(0, 1.05f, 0, 2.4f, 2.05f, m);
                    // てっぺんと 入口
                    s.Cone(0, 1.78f, 0, 0.8f, 0.66f, l);
                    s.Add(PartShape.Cone, 0, 0.68f, -0.72f, 1.2f, 1.36f, 0.9f, l);
                    s.Add(PartShape.Cone, 0, 0.58f, -0.86f, 0.92f, 1.1f, 0.8f, "#6b4a3c");
                    s.Cyl(0, 2.2f, 0, 0.06f, 0.5f, Wood);
                    s.Box(0.17f, 2.33f, 0, 0.32f, 0.22f, 0.04f, Red);
                    s.Soft(0.85f, 0.18f, -0.85f, 0.46f, 0.3f, 0.36f, d, 0, 30f);
                    break;
                case "seesaw":
                    s.Cone(0, 0.3f, 0, 0.75f, 0.62f, d);
                    s.Cyl(0, 0.52f, 0, 0.2f, 0.5f, White, 90f);
                    s.pivotY = 0.55f; s.swayAngle = 13f; s.swaySpeed = 1.3f;
                    s.Moving(true);
                    s.Box(0, 0.6f, 0, 2.6f, 0.12f, 0.42f, m);
                    foreach (int i in new[] { -1, 1 })
                    {
                        s.Soft(i * 1.05f, 0.7f, 0, 0.44f, 0.18f, 0.44f, l);
                        s.Cyl(i * 0.7f, 0.84f, 0, 0.07f, 0.4f, Wood);
                        s.Cyl(i * 0.7f, 1.02f, 0, 0.08f, 0.42f, Wood, 90f);
                    }
                    s.Moving(false);
                    break;

                case "flower":
                    Flower(s, 0, 0, 0, 0.46f, m, 0.2f);
                    break;
                case "tulip":
                    s.Cyl(0, 0.22f, 0, 0.05f, 0.44f, Leaf);
                    s.Oval(-0.1f, 0.2f, 0, 0.09f, 0.36f, 0.05f, LeafLight, 0, 0, 22f);
                    s.Oval(0.1f, 0.18f, 0, 0.09f, 0.32f, 0.05f, LeafLight, 0, 0, -22f);
                    s.Oval(0, 0.54f, 0.03f, 0.2f, 0.32f, 0.2f, d);
                    s.Oval(-0.08f, 0.55f, -0.03f, 0.18f, 0.32f, 0.18f, m, 0, 0, 10f);
                    s.Oval(0.08f, 0.55f, -0.03f, 0.18f, 0.32f, 0.18f, m, 0, 0, -10f);
                    break;
                case "mushroom":
                    s.Soft(0, 0.17f, 0, 0.24f, 0.36f, 0.24f, White);
                    s.Oval(0, 0.36f, 0, 0.52f, 0.34f, 0.52f, m);
                    s.Oval(0, 0.31f, 0, 0.46f, 0.12f, 0.46f, White);
                    s.Oval(-0.1f, 0.46f, -0.14f, 0.12f, 0.08f, 0.1f, White, -40f);
                    s.Oval(0.13f, 0.43f, -0.15f, 0.09f, 0.07f, 0.08f, White, -45f);
                    s.Oval(0.04f, 0.525f, 0.02f, 0.13f, 0.05f, 0.13f, White);
                    s.Soft(0.24f, 0.08f, -0.1f, 0.1f, 0.18f, 0.1f, White);
                    s.Oval(0.24f, 0.17f, -0.1f, 0.2f, 0.14f, 0.2f, m);
                    break;
                case "fence":
                    foreach (int i in new[] { -1, 0, 1 })
                    {
                        s.Box(i * 0.34f, 0.32f, 0, 0.2f, 0.62f, 0.09f, m);
                        s.Cone(i * 0.34f, 0.69f, 0, 0.19f, 0.14f, m);
                    }
                    s.Box(0, 0.2f, 0.06f, 1.04f, 0.09f, 0.06f, White);
                    s.Box(0, 0.46f, 0.06f, 1.04f, 0.09f, 0.06f, White);
                    break;
                case "shell":
                    for (int i = -2; i <= 2; i++)
                    {
                        float a = i * 27f;
                        float r = a * (float)Math.PI / 180f;
                        s.Oval((float)Math.Sin(r) * 0.15f, 0.08f + (float)Math.Cos(r) * 0.16f, 0.02f, 0.13f, 0.32f, 0.12f, i % 2 == 0 ? m : l, 0, 0, -a);
                    }
                    s.Oval(0, 0.06f, -0.01f, 0.2f, 0.12f, 0.14f, d);
                    break;
                case "stone":
                    s.Soft(-0.03f, 0.13f, 0.03f, 0.46f, 0.3f, 0.4f, Stone, 0, 20f);
                    s.Soft(0.19f, 0.07f, -0.13f, 0.24f, 0.17f, 0.22f, StoneDark, 0, -15f);
                    s.Oval(-0.1f, 0.27f, 0.02f, 0.18f, 0.05f, 0.14f, LeafLight);
                    break;
                case "step":
                    s.Cyl(0, 0.025f, 0, 0.68f, 0.05f, StoneDark);
                    s.Cyl(-0.01f, 0.045f, 0.01f, 0.58f, 0.05f, Stone);
                    s.Oval(0.24f, 0.05f, -0.2f, 0.14f, 0.07f, 0.12f, LeafLight);
                    break;
                case "bush":
                    s.Soft(-0.2f, 0.24f, 0.03f, 0.5f, 0.5f, 0.46f, Leaf);
                    s.Soft(0.2f, 0.22f, 0.04f, 0.48f, 0.46f, 0.44f, Leaf);
                    s.Soft(0, 0.36f, 0, 0.52f, 0.54f, 0.48f, LeafLight);
                    s.Ball(-0.2f, 0.3f, -0.2f, 0.09f, Red);
                    s.Ball(0.08f, 0.42f, -0.22f, 0.09f, Red);
                    s.Ball(0.26f, 0.22f, -0.18f, 0.09f, Red);
                    break;
                case "stump":
                    s.Cyl(0, 0.2f, 0, 0.62f, 0.4f, WoodDark);
                    s.Cyl(0, 0.41f, 0, 0.55f, 0.04f, WoodLight);
                    s.Cyl(0, 0.425f, 0, 0.36f, 0.03f, Wood);
                    s.Cyl(0, 0.435f, 0, 0.27f, 0.03f, WoodLight);
                    s.Oval(0.3f, 0.07f, -0.15f, 0.26f, 0.14f, 0.2f, WoodDark, 0, 25f);
                    s.Oval(-0.29f, 0.07f, -0.16f, 0.26f, 0.14f, 0.2f, WoodDark, 0, -25f);
                    s.Cyl(-0.22f, 0.3f, -0.3f, 0.04f, 0.14f, Leaf);
                    s.Oval(-0.18f, 0.4f, -0.3f, 0.15f, 0.07f, 0.08f, LeafLight, 0, 0, 25f);
                    break;
                case "pumpkin":
                    for (int i = 0; i < 6; i++)
                    {
                        float a = i * (float)Math.PI / 3f;
                        s.Oval((float)Math.Cos(a) * 0.15f, 0.21f, (float)Math.Sin(a) * 0.15f, 0.34f, 0.42f, 0.34f, i % 2 == 0 ? "#f0923c" : "#f7a750");
                    }
                    s.Cyl(0.02f, 0.46f, 0, 0.09f, 0.16f, Leaf, 0, 0, -14f);
                    s.Oval(0.15f, 0.43f, -0.05f, 0.24f, 0.05f, 0.15f, LeafLight, 0, 25f, -12f);
                    break;
                default:
                    s.Soft(0, 0.3f, 0, 0.6f, 0.6f, 0.6f, m);
                    break;
            }
            return s;
        }

        /// <summary>花1つ（5まいの花びら）。h＝くきの高さ、size＝花びらの大きさ。花は少し上を向く</summary>
        static void Flower(GoodsShape s, float x, float y, float z, float h, string petal, float size)
        {
            s.Cyl(x, y + h / 2f, z, size * 0.25f, h, Leaf);
            s.Oval(x + size * 0.5f, y + h * 0.35f, z, size * 0.9f, size * 0.28f, size * 0.5f, LeafLight, 0, 0, 28f);
            const double tilt = 35 * Math.PI / 180;
            for (int i = 0; i < 5; i++)
            {
                double a = i * 2 * Math.PI / 5 + Math.PI / 2;
                double px = Math.Cos(a) * size * 0.62, py = Math.Sin(a) * size * 0.62;
                s.Oval(x + (float)px, y + h + (float)(py * Math.Cos(tilt)), z + (float)(py * Math.Sin(tilt)), size * 0.85f, size * 0.85f, size * 0.42f, petal, 35f);
            }
            float n = size * 0.2f;
            s.Oval(x, y + h + n * (float)Math.Sin(tilt), z - n * (float)Math.Cos(tilt), size * 0.55f, size * 0.55f, size * 0.4f, petal == Yellow || petal == Main[2] ? White : Yellow, 35f);
        }
    }
}

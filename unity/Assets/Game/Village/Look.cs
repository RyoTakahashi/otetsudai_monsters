using System.Collections.Generic;
using UnityEngine;

namespace Otetsudai.Village
{
    /// <summary>色・素材・形の小さな道具（仮の絵はすべてプリミティブで組む。あとで glTF／FBX のモデルに差し替える）</summary>
    public static class Look
    {
        static Shader shader;
        static readonly Dictionary<string, Material> cache = new Dictionary<string, Material>();

        static Shader Shader
        {
            get
            {
                if (shader == null) shader = Shader.Find("Otetsudai/CurvedToon");
                if (shader == null) shader = Shader.Find("Standard");
                return shader;
            }
        }

        /// <summary>同じ色は同じ素材を使い回す</summary>
        public static Material Mat(Color c, Color emission = default)
        {
            string key = ColorUtility.ToHtmlStringRGBA(c) + ColorUtility.ToHtmlStringRGBA(emission);
            if (cache.TryGetValue(key, out var m) && m != null) return m;
            m = new Material(Shader) { name = "mat_" + key };
            m.SetColor("_Color", c);
            if (emission != default) m.SetColor("_Emission", emission);
            cache[key] = m;
            return m;
        }

        static Shader plush;

        /// <summary>ぬいぐるみの素材（起毛のふち明かり・布目）。gloss を上げるとボタンのようなつや</summary>
        public static Material Plush(Color c, float gloss = 0f, Color emission = default, float rim = 0.5f)
        {
            string key = "plush" + ColorUtility.ToHtmlStringRGBA(c) + ColorUtility.ToHtmlStringRGBA(emission) + gloss.ToString("F2") + rim.ToString("F2");
            if (cache.TryGetValue(key, out var m) && m != null) return m;
            if (plush == null) plush = Shader.Find("Otetsudai/Plush");
            m = new Material(plush != null ? plush : Shader) { name = key };
            m.SetColor("_Color", c);
            m.SetColor("_Emission", emission);
            m.SetFloat("_Gloss", gloss);
            m.SetFloat("_Rim", rim);
            cache[key] = m;
            return m;
        }

        /// <summary>光り方を変える素材（夜の灯りなど）は使い回さない</summary>
        public static Material UniqueMat(Color c)
        {
            var m = new Material(Shader);
            m.SetColor("_Color", c);
            return m;
        }

        public static Color Hex(string hex)
        {
            return ColorUtility.TryParseHtmlString(hex, out var c) ? c : Color.magenta;
        }

        /// <summary>プリミティブを作る。当たり判定は付けない（必要なところだけ別に付ける）</summary>
        public static GameObject Prim(PrimitiveType type, Transform parent, Vector3 localPos, Vector3 localScale, Color color, float yaw = 0f)
        {
            var go = GameObject.CreatePrimitive(type);
            var col = go.GetComponent<Collider>();
            if (col != null) Object.Destroy(col);
            go.transform.SetParent(parent, false);
            go.transform.localPosition = localPos;
            go.transform.localScale = localScale;
            go.transform.localRotation = Quaternion.Euler(0f, yaw, 0f);
            go.GetComponent<Renderer>().sharedMaterial = Mat(color);
            return go;
        }

        public static GameObject Group(string name, Transform parent, Vector3 pos, float yaw = 0f)
        {
            var go = new GameObject(name);
            go.transform.SetParent(parent, false);
            go.transform.localPosition = pos;
            go.transform.localRotation = Quaternion.Euler(0f, yaw, 0f);
            return go;
        }

        // ---- 色 ----
        public static readonly Color Grass = new Color(0.55f, 0.80f, 0.42f);
        public static readonly Color GrassDark = new Color(0.43f, 0.69f, 0.35f);
        public static readonly Color Dirt = new Color(0.86f, 0.74f, 0.52f);
        public static readonly Color Soil = new Color(0.55f, 0.38f, 0.24f);
        public static readonly Color Wood = new Color(0.66f, 0.47f, 0.30f);
        public static readonly Color WoodDark = new Color(0.48f, 0.33f, 0.21f);
        public static readonly Color Leaf = new Color(0.30f, 0.62f, 0.33f);
        public static readonly Color LeafLight = new Color(0.46f, 0.74f, 0.36f);
        public static readonly Color Stone = new Color(0.78f, 0.78f, 0.74f);
        public static readonly Color Water = new Color(0.38f, 0.70f, 0.92f);
        public static readonly Color Roof = new Color(0.86f, 0.42f, 0.36f);
        public static readonly Color Wall = new Color(0.98f, 0.94f, 0.84f);
        public static readonly Color Eye = new Color(0.15f, 0.12f, 0.12f);
        public static readonly Color Cheek = new Color(1.00f, 0.62f, 0.62f);
        public static readonly Color Lamp = new Color(1.00f, 0.86f, 0.45f);

        // ---- 分身（きせかえ）の色と名前 ----
        public static readonly Color[] Shirts =
        {
            Hex("#f2736b"), Hex("#f7a541"), Hex("#f5d348"), Hex("#7cc576"),
            Hex("#5aa9e6"), Hex("#9b84e0"), Hex("#f59bbf"), Hex("#f4f1ea"),
        };
        public static readonly Color[] Pants = { Hex("#4f6fa8"), Hex("#6b8f4e"), Hex("#a0714f"), Hex("#e08aa8"), Hex("#58585f"), Hex("#d9c49a") };
        public static readonly Color[] Shoes = { Hex("#e85d5d"), Hex("#4e7fd6"), Hex("#f2c94c"), Hex("#ffffff"), Hex("#6a4b3a"), Hex("#62b37a") };
        public static readonly Color[] Hairs = { Hex("#4a3226"), Hex("#8a5a3b"), Hex("#25222a"), Hex("#e7c46a"), Hex("#d9693f"), Hex("#ef8fb6") };
        public static readonly Color[] Skins = { Hex("#ffe3cc"), Hex("#f6d0b1"), Hex("#e3b08a"), Hex("#c48a64"), Hex("#8d5d42") };

        /// <summary>ステータスの3色（Rules.StatGroup の順：みどり・あお・ももいろ）</summary>
        public static readonly Color[] StatGroupColors = { Hex("#7cc47a"), Hex("#6fa8e0"), Hex("#f29bb5") };
        public static Color StatColor(int stat) => StatGroupColors[Otetsudai.Core.Rules.StatGroup(stat)];

        /// <summary>そざいの色（Rules.MaterialNames の順：きのみ・しずく・ぬのきれ・はっぱ・こいし・どんぐり・リボン）</summary>
        public static readonly Color[] MaterialColors = { Hex("#e86a6a"), Hex("#6fc3ee"), Hex("#f2b84b"), Hex("#6cbf5a"), Hex("#b9b2a6"), Hex("#a8794e"), Hex("#f29bb5") };

        public static readonly string[] HairStyleNames = { "みじかい", "ながい", "ボブ", "ふたつむすび", "おだんご", "くるくる" };
        public static readonly string[] OutfitNames = { "Tシャツ", "ワンピース", "オーバーオール" };
        public static readonly string[] HatNames = { "なし", "キャップ", "リボン", "めがね", "おはな", "ニットぼう" };

    }
}

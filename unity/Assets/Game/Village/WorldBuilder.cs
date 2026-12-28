using System.Collections.Generic;
using Otetsudai.Core;
using UnityEngine;

namespace Otetsudai.Village
{
    /// <summary>
    /// 島（箱庭）を組み立てる。7つの場所は領域の順（Rules.PlaceNames と同じ順）。
    /// 仮の絵：プリミティブの組み合わせ。あとで場所ごとのモデル（glTF／FBX）に差し替える。
    /// </summary>
    public class WorldBuilder : MonoBehaviour
    {
        public const float VillageRadius = 25f;

        /// <summary>場所の中心（領域の順：たべる, みず・でんき, ごみ・モノ, いきもの, でかける, まもる, かぞく・まち）</summary>
        public static readonly Vector3[] PlaceCenters =
        {
            new Vector3(-14f, 0f, 8f),   // はたけ
            new Vector3(14f, 0f, 8f),    // いずみと かざぐるま
            new Vector3(-16f, 0f, -6f),  // なおしや
            new Vector3(0f, 0f, 17f),    // もり
            new Vector3(15f, 0f, -8f),   // みち と バスてい
            new Vector3(-6f, 0f, -16f),  // みはりだい
            new Vector3(0f, 0f, 0f),     // ひろば
        };

        public Transform BoardTransform { get; private set; }
        public readonly List<NightLamp> Lamps = new List<NightLamp>();
        /// <summary>建物や木があって、家具を置けない所</summary>
        public readonly List<Circle> Blocked = new List<Circle>();

        void Solid(Transform t, Vector3 local, float radius)
        {
            var p = t.TransformPoint(local);
            Blocked.Add(new Circle(p.x, p.z, radius));
        }

        public void Build()
        {
            BuildGround();
            for (int i = 0; i < PlaceCenters.Length - 1; i++) BuildPath(PlaceCenters[Rules.PlazaIndex], PlaceCenters[i]);
            BuildField(PlaceCenters[0]);
            BuildSpring(PlaceCenters[1]);
            BuildWorkshop(PlaceCenters[2]);
            BuildForest(PlaceCenters[3]);
            BuildBusStop(PlaceCenters[4]);
            BuildTower(PlaceCenters[5]);
            BuildPlaza(PlaceCenters[6]);
            BuildBorder();
        }

        /// <summary>いちばん近い場所（範囲内なら番号、外なら -1）</summary>
        public static int PlaceAt(Vector3 p, float radius = 6f)
        {
            int best = -1;
            float bestD = radius;
            for (int i = 0; i < PlaceCenters.Length; i++)
            {
                float d = Vector3.Distance(new Vector3(p.x, 0f, p.z), PlaceCenters[i]);
                if (d < bestD) { bestD = d; best = i; }
            }
            return best;
        }

        // ---------- 地面 ----------

        void BuildGround()
        {
            // 島：草 → 砂浜 → 海。曲げがなめらかに見えるよう、細かい輪に分ける
            float shore(float a) => 1f + 0.02f * Mathf.Sin(3f * a) + 0.014f * Mathf.Sin(5f * a + 1f);
            Ground("Grass", MeshKit.Disc(0.01f, 28f, 0f, 0f, 28, 96, shore), Look.Grass);
            Ground("Sand", MeshKit.Disc(28f, 33f, 0f, -1f, 6, 96, shore), Look.Sand);
            Ground("Foam", MeshKit.Disc(30f, 31f, -0.44f, -0.44f, 1, 96, shore), Look.Foam);
            Ground("Sea", MeshKit.Disc(29f, 95f, -0.5f, -0.5f, 60, 96, shore), Look.Sea);

            // 草のまだら（少し濃い円）
            for (int i = 0; i < 26; i++)
            {
                float a = i * 2.39996f;
                float r = 4f + (i * 7.3f) % 22f;
                var p = new Vector3(Mathf.Cos(a) * r, 0.01f, Mathf.Sin(a) * r);
                Look.Prim(PrimitiveType.Cylinder, transform, p, new Vector3(2.4f, 0.005f, 1.8f), Look.GrassDark, a * 40f);
            }
        }

        void Ground(string name, Mesh mesh, Color color)
        {
            var go = MeshKit.Put(name, mesh, Look.Mat(color), transform, Vector3.zero, Vector3.one);
            go.GetComponent<MeshRenderer>().shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
        }

        void BuildPath(Vector3 from, Vector3 to)
        {
            var dir = to - from;
            var mid = from + dir * 0.5f;
            float yaw = Mathf.Atan2(dir.x, dir.z) * Mathf.Rad2Deg;
            Look.Prim(PrimitiveType.Cube, transform, mid + Vector3.up * 0.015f, new Vector3(2.2f, 0.02f, dir.magnitude), Look.Dirt, yaw);
        }

        static void Block(GameObject go, Vector3 size, Vector3 center = default)
        {
            var box = go.AddComponent<BoxCollider>();
            box.size = size;
            box.center = center;
        }

        // ---------- 7つの場所 ----------

        void BuildField(Vector3 c)
        {
            var g = Look.Group("はたけ", transform, c).transform;
            for (int row = 0; row < 3; row++)
                for (int col = 0; col < 2; col++)
                {
                    var p = new Vector3(-2.2f + col * 4.4f, 0.12f, -2.6f + row * 2.6f);
                    Look.Prim(PrimitiveType.Cube, g, p, new Vector3(3.6f, 0.24f, 1.6f), Look.Soil);
                    for (int k = 0; k < 4; k++)
                        Look.Prim(PrimitiveType.Sphere, g, p + new Vector3(-1.2f + k * 0.8f, 0.3f, 0f), Vector3.one * 0.45f, k % 2 == 0 ? Look.LeafLight : Look.Leaf);
                }
            foreach (int i in new[] { -1, 1 }) foreach (int k in new[] { -1, 0, 1 }) { Solid(g, new Vector3(i * 1.4f, 0f, k * 2.6f), 1.0f); Solid(g, new Vector3(i * 3f, 0f, k * 2.6f), 1.0f); }
            Solid(g, new Vector3(0f, 0f, 3.6f), 0.6f);
            // かかし（仮）
            var s = Look.Group("かかし", g, new Vector3(0f, 0f, 3.6f)).transform;
            Look.Prim(PrimitiveType.Cylinder, s, new Vector3(0f, 0.8f, 0f), new Vector3(0.12f, 0.8f, 0.12f), Look.WoodDark);
            Look.Prim(PrimitiveType.Cube, s, new Vector3(0f, 1.2f, 0f), new Vector3(1.4f, 0.12f, 0.12f), Look.WoodDark);
            Look.Prim(PrimitiveType.Sphere, s, new Vector3(0f, 1.75f, 0f), Vector3.one * 0.5f, new Color(0.95f, 0.85f, 0.55f));
            Look.Prim(PrimitiveType.Cylinder, s, new Vector3(0f, 2.0f, 0f), new Vector3(0.8f, 0.05f, 0.8f), new Color(0.9f, 0.75f, 0.35f));
        }

        void BuildSpring(Vector3 c)
        {
            var g = Look.Group("いずみ", transform, c).transform;
            Look.Prim(PrimitiveType.Cylinder, g, new Vector3(-1.5f, 0.03f, 0f), new Vector3(6.5f, 0.03f, 5f), Look.Stone);
            Look.Prim(PrimitiveType.Cylinder, g, new Vector3(-1.5f, 0.05f, 0f), new Vector3(5.6f, 0.03f, 4.2f), Look.Water);
            Solid(g, new Vector3(-1.5f, 0f, 0f), 2.6f);
            Solid(g, new Vector3(-3.2f, 0f, 0f), 1.7f);
            Solid(g, new Vector3(0.2f, 0f, 0f), 1.7f);
            Solid(g, new Vector3(3.2f, 0f, 1.5f), 1.1f);
            // かざぐるま
            var mill = Look.Group("かざぐるま", g, new Vector3(3.2f, 0f, 1.5f)).transform;
            var tower = Look.Prim(PrimitiveType.Cylinder, mill, new Vector3(0f, 2f, 0f), new Vector3(1.2f, 2f, 1.2f), Look.Wall);
            Look.Prim(PrimitiveType.Cylinder, mill, new Vector3(0f, 4.3f, 0f), new Vector3(1.5f, 0.3f, 1.5f), Look.Roof);
            Block(mill.gameObject, new Vector3(1.4f, 4f, 1.4f), new Vector3(0f, 2f, 0f));
            var hub = Look.Group("はね", mill, new Vector3(0f, 3.4f, -0.7f)).transform;
            Look.Prim(PrimitiveType.Sphere, hub, Vector3.zero, Vector3.one * 0.35f, Look.WoodDark);
            for (int i = 0; i < 4; i++)
            {
                var blade = Look.Group("blade", hub, Vector3.zero).transform;
                blade.localRotation = Quaternion.Euler(0f, 0f, i * 90f);
                Look.Prim(PrimitiveType.Cube, blade, new Vector3(0f, 1.1f, 0f), new Vector3(0.45f, 1.8f, 0.06f), Color.white);
            }
            hub.gameObject.AddComponent<Spinner>().degreesPerSecond = new Vector3(0f, 0f, 40f);
            _ = tower;
        }

        void BuildWorkshop(Vector3 c)
        {
            var g = Look.Group("なおしや", transform, c, 20f).transform;
            Look.Prim(PrimitiveType.Cube, g, new Vector3(0f, 1.3f, 0f), new Vector3(4.5f, 2.6f, 3.6f), Look.Wall);
            var roof = Look.Prim(PrimitiveType.Cube, g, new Vector3(0f, 2.9f, 0f), new Vector3(3.4f, 3.4f, 4.0f), Look.Roof);
            roof.transform.localRotation = Quaternion.Euler(0f, 0f, 45f);
            roof.transform.localScale = new Vector3(3.3f, 3.3f, 4.0f);
            Look.Prim(PrimitiveType.Cube, g, new Vector3(0f, 0.8f, -1.81f), new Vector3(1.1f, 1.6f, 0.05f), Look.WoodDark);
            Look.Prim(PrimitiveType.Cube, g, new Vector3(1.4f, 1.6f, -1.81f), new Vector3(0.8f, 0.7f, 0.05f), new Color(0.55f, 0.78f, 0.95f));
            Solid(g, new Vector3(-1.1f, 0f, 0f), 2.1f);
            Solid(g, new Vector3(1.1f, 0f, 0f), 2.1f);
            Solid(g, new Vector3(-0.8f, 0f, -3.2f), 1.2f);
            // しごとだい
            Look.Prim(PrimitiveType.Cube, g, new Vector3(-0.8f, 0.45f, -3.2f), new Vector3(2.2f, 0.12f, 1.0f), Look.Wood);
            Look.Prim(PrimitiveType.Cube, g, new Vector3(-1.7f, 0.2f, -3.2f), new Vector3(0.15f, 0.4f, 0.8f), Look.WoodDark);
            Look.Prim(PrimitiveType.Cube, g, new Vector3(0.1f, 0.2f, -3.2f), new Vector3(0.15f, 0.4f, 0.8f), Look.WoodDark);
            Block(g.gameObject, new Vector3(4.6f, 3f, 3.7f), new Vector3(0f, 1.5f, 0f));
            var window = Look.Prim(PrimitiveType.Cube, g, new Vector3(-1.4f, 1.6f, -1.82f), new Vector3(0.8f, 0.7f, 0.05f), Look.Lamp);
            Lamps.Add(NightLamp.Attach(window, null));
        }

        void BuildForest(Vector3 c)
        {
            var g = Look.Group("もり", transform, c).transform;
            var spots = new[] { new Vector3(-4f, 0f, 1f), new Vector3(-1.5f, 0f, 3.5f), new Vector3(2f, 0f, 2.8f), new Vector3(4.5f, 0f, 0.5f), new Vector3(-3f, 0f, -2.5f), new Vector3(3.5f, 0f, -2.8f) };
            for (int i = 0; i < spots.Length; i++) Tree(g, spots[i], 0.9f + (i % 3) * 0.2f, i % 2 == 0);
            Solid(g, new Vector3(0.6f, 0f, -0.5f), 0.3f);
            // きのこ
            Look.Prim(PrimitiveType.Cylinder, g, new Vector3(0.6f, 0.15f, -0.5f), new Vector3(0.12f, 0.15f, 0.12f), Look.Wall);
            Look.Prim(PrimitiveType.Sphere, g, new Vector3(0.6f, 0.32f, -0.5f), new Vector3(0.4f, 0.22f, 0.4f), Look.Roof);
        }

        void Tree(Transform parent, Vector3 p, float size, bool round)
        {
            var t = Look.Group("き", parent, p).transform;
            Look.Prim(PrimitiveType.Cylinder, t, new Vector3(0f, 0.8f * size, 0f), new Vector3(0.35f, 0.8f, 0.35f) * size, Look.Wood);
            if (round)
            {
                Look.Prim(PrimitiveType.Sphere, t, new Vector3(0f, 2.2f * size, 0f), Vector3.one * 2.1f * size, Look.Leaf);
                Look.Prim(PrimitiveType.Sphere, t, new Vector3(0.4f, 2.7f * size, -0.3f), Vector3.one * 1.3f * size, Look.LeafLight);
            }
            else
            {
                Look.Prim(PrimitiveType.Sphere, t, new Vector3(0f, 2.0f * size, 0f), new Vector3(1.8f, 1.4f, 1.8f) * size, Look.Leaf);
                Look.Prim(PrimitiveType.Sphere, t, new Vector3(0f, 2.9f * size, 0f), new Vector3(1.2f, 1.1f, 1.2f) * size, Look.LeafLight);
            }
            Solid(t, Vector3.zero, 0.6f * size);
            var cap = t.gameObject.AddComponent<CapsuleCollider>();
            cap.radius = 0.35f * size;
            cap.height = 2f;
            cap.center = new Vector3(0f, 1f, 0f);
        }

        void BuildBusStop(Vector3 c)
        {
            var g = Look.Group("バスてい", transform, c, -30f).transform;
            Look.Prim(PrimitiveType.Cylinder, g, new Vector3(-1.8f, 1.1f, 0f), new Vector3(0.12f, 1.1f, 0.12f), Look.Stone);
            Look.Prim(PrimitiveType.Cylinder, g, new Vector3(-1.8f, 2.3f, 0f), new Vector3(0.8f, 0.06f, 0.8f), new Color(0.35f, 0.6f, 0.9f));
            Solid(g, new Vector3(-1.8f, 0f, 0f), 0.5f);
            Solid(g, new Vector3(0.2f, 0f, 1f), 1.0f);
            Solid(g, new Vector3(1.8f, 0f, 1f), 1.0f);
            // こや
            Look.Prim(PrimitiveType.Cube, g, new Vector3(1f, 1.2f, 0.8f), new Vector3(3f, 0.12f, 1.6f), Look.Roof);
            Look.Prim(PrimitiveType.Cube, g, new Vector3(1f, 0.6f, 1.5f), new Vector3(3f, 1.2f, 0.12f), Look.Wood);
            Look.Prim(PrimitiveType.Cube, g, new Vector3(1f, 0.35f, 1.1f), new Vector3(2.4f, 0.1f, 0.6f), Look.WoodDark);
            Block(g.gameObject, new Vector3(3f, 1.3f, 0.4f), new Vector3(1f, 0.6f, 1.5f));
            // まちへつづく道
            Look.Prim(PrimitiveType.Cube, g, new Vector3(0f, 0.014f, -4f), new Vector3(3f, 0.02f, 8f), Look.Dirt);
        }

        void BuildTower(Vector3 c)
        {
            var g = Look.Group("みはりだい", transform, c).transform;
            for (int i = 0; i < 4; i++)
            {
                var p = new Vector3(i % 2 == 0 ? -1f : 1f, 1.5f, i < 2 ? -1f : 1f);
                Look.Prim(PrimitiveType.Cube, g, p, new Vector3(0.22f, 3f, 0.22f), Look.WoodDark);
            }
            Look.Prim(PrimitiveType.Cube, g, new Vector3(0f, 3.05f, 0f), new Vector3(2.6f, 0.18f, 2.6f), Look.Wood);
            var roof = Look.Prim(PrimitiveType.Cylinder, g, new Vector3(0f, 4.5f, 0f), new Vector3(2.4f, 0.25f, 2.4f), Look.Roof);
            _ = roof;
            for (int i = 0; i < 4; i++)
            {
                var p = new Vector3(i % 2 == 0 ? -1f : 1f, 3.8f, i < 2 ? -1f : 1f);
                Look.Prim(PrimitiveType.Cube, g, p, new Vector3(0.12f, 1.3f, 0.12f), Look.WoodDark);
            }
            var lamp = Look.Prim(PrimitiveType.Sphere, g, new Vector3(0f, 3.6f, 0f), Vector3.one * 0.6f, Look.Lamp);
            var light = new GameObject("灯り").AddComponent<Light>();
            light.transform.SetParent(g, false);
            light.transform.localPosition = new Vector3(0f, 3.6f, 0f);
            light.type = LightType.Point;
            light.range = 12f;
            light.color = Look.Lamp;
            Lamps.Add(NightLamp.Attach(lamp, light));
            Solid(g, Vector3.zero, 1.7f);
            Block(g.gameObject, new Vector3(2.4f, 3f, 2.4f), new Vector3(0f, 1.5f, 0f));
        }

        void BuildPlaza(Vector3 c)
        {
            var g = Look.Group("ひろば", transform, c).transform;
            Look.Prim(PrimitiveType.Cylinder, g, new Vector3(0f, 0.02f, 0f), new Vector3(9f, 0.02f, 9f), Look.Dirt);
            // けいじばん（きょうのおねがい）
            var b = Look.Group("けいじばん", g, new Vector3(3.2f, 0f, 2.4f), -35f).transform;
            Look.Prim(PrimitiveType.Cube, b, new Vector3(-0.9f, 0.8f, 0f), new Vector3(0.15f, 1.6f, 0.15f), Look.WoodDark);
            Look.Prim(PrimitiveType.Cube, b, new Vector3(0.9f, 0.8f, 0f), new Vector3(0.15f, 1.6f, 0.15f), Look.WoodDark);
            Look.Prim(PrimitiveType.Cube, b, new Vector3(0f, 1.3f, 0f), new Vector3(2.2f, 1.2f, 0.1f), Look.Wood);
            for (int i = 0; i < Rules.BoardRequestCount; i++)
                Look.Prim(PrimitiveType.Cube, b, new Vector3(-0.65f + i * 0.65f, 1.28f + (i % 2) * 0.1f, -0.06f), new Vector3(0.5f, 0.6f, 0.02f), Color.white);
            Look.Prim(PrimitiveType.Cube, b, new Vector3(0f, 2.05f, 0f), new Vector3(2.5f, 0.12f, 0.5f), Look.Roof);
            Block(b.gameObject, new Vector3(2.2f, 2f, 0.4f), new Vector3(0f, 1f, 0f));
            BoardTransform = b;
            Solid(b, new Vector3(0f, 0f, 0f), 1.2f);
            Solid(b, new Vector3(0f, 0f, -1.6f), 0.9f); // 見に来る人が立つ所
            Solid(g, new Vector3(-3.4f, 0f, 2f), 1.0f);
            Solid(g, new Vector3(-2.5f, 0f, -2.5f), 0.4f);
            // ベンチと花
            Look.Prim(PrimitiveType.Cube, g, new Vector3(-3.4f, 0.35f, 2f), new Vector3(1.8f, 0.12f, 0.6f), Look.Wood);
            for (int i = 0; i < 8; i++)
            {
                float a = i * Mathf.PI / 4f + 0.2f;
                var p = new Vector3(Mathf.Cos(a) * 4.6f, 0.2f, Mathf.Sin(a) * 4.6f);
                Look.Prim(PrimitiveType.Sphere, g, p, Vector3.one * 0.35f, i % 2 == 0 ? new Color(1f, 0.75f, 0.3f) : new Color(1f, 0.55f, 0.7f));
            }
            // ひろばの街灯
            var post = Look.Prim(PrimitiveType.Cylinder, g, new Vector3(-2.5f, 1.2f, -2.5f), new Vector3(0.12f, 1.2f, 0.12f), Look.WoodDark);
            _ = post;
            var bulb = Look.Prim(PrimitiveType.Sphere, g, new Vector3(-2.5f, 2.5f, -2.5f), Vector3.one * 0.45f, Look.Lamp);
            var light = new GameObject("街灯").AddComponent<Light>();
            light.transform.SetParent(g, false);
            light.transform.localPosition = new Vector3(-2.5f, 2.5f, -2.5f);
            light.type = LightType.Point;
            light.range = 10f;
            light.color = Look.Lamp;
            Lamps.Add(NightLamp.Attach(bulb, light));
        }

        void BuildBorder()
        {
            // 岸の手前に、間をあけて木を並べる（木の間から海が見える）
            int count = 26;
            for (int i = 0; i < count; i++)
            {
                if (i % 5 == 4) continue;
                float a = i * Mathf.PI * 2f / count;
                float r = VillageRadius + 1.2f + (i % 3) * 0.35f;
                var p = new Vector3(Mathf.Cos(a) * r, 0f, Mathf.Sin(a) * r);
                Tree(transform, p, 0.9f + (i % 4) * 0.12f, i % 2 == 0);
            }
        }
    }

    public class Spinner : MonoBehaviour
    {
        public Vector3 degreesPerSecond;
        void Update() => transform.Rotate(degreesPerSecond * Time.deltaTime, Space.Self);
    }

    /// <summary>夜にともる灯り</summary>
    public class NightLamp : MonoBehaviour
    {
        Renderer rend;
        Light lightSource;
        Material mat;

        public static NightLamp Attach(GameObject go, Light light)
        {
            var lamp = go.AddComponent<NightLamp>();
            lamp.rend = go.GetComponent<Renderer>();
            lamp.mat = Look.UniqueMat(Look.Lamp);
            lamp.rend.sharedMaterial = lamp.mat;
            lamp.lightSource = light;
            lamp.SetOn(0f);
            return lamp;
        }

        /// <summary>0＝昼（消えている）〜1＝夜（ともっている）</summary>
        public void SetOn(float amount)
        {
            mat.SetColor("_Color", Color.Lerp(new Color(0.85f, 0.8f, 0.65f), Look.Lamp, amount));
            mat.SetColor("_Emission", Look.Lamp * amount * 0.9f);
            if (lightSource != null)
            {
                lightSource.enabled = amount > 0.05f;
                lightSource.intensity = 1.6f * amount;
            }
        }
    }
}

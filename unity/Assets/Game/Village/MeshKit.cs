using System.Collections.Generic;
using UnityEngine;

namespace Otetsudai.Village
{
    /// <summary>
    /// ぬいぐるみの部品になる、なめらかなメッシュをその場で作る（同じ形は使い回す）。
    /// ・Blob：ふくらんだ玉。底を平らにしたり（すわっている感じ）、下をふくらませたり（洋なし形）できる
    /// ・Torus：輪（めがね・マフラー・口の線）
    /// </summary>
    public static class MeshKit
    {
        static readonly Dictionary<string, Mesh> cache = new Dictionary<string, Mesh>();

        /// <param name="flatBottom">0〜1。下側を平らにつぶす量</param>
        /// <param name="pear">0〜1。下へいくほど横に広がる量</param>
        public static Mesh Blob(float flatBottom = 0f, float pear = 0f, float topPinch = 0f)
        {
            string key = $"blob:{flatBottom:F2}:{pear:F2}:{topPinch:F2}";
            if (cache.TryGetValue(key, out var m) && m != null) return m;

            const int lat = 18, lon = 28;
            var verts = new List<Vector3>();
            var tris = new List<int>();
            verts.Add(Shape(Vector3.up, flatBottom, pear, topPinch));
            for (int i = 1; i < lat; i++)
            {
                float theta = Mathf.PI * i / lat;
                for (int j = 0; j < lon; j++)
                {
                    float phi = 2f * Mathf.PI * j / lon;
                    var d = new Vector3(Mathf.Sin(theta) * Mathf.Cos(phi), Mathf.Cos(theta), Mathf.Sin(theta) * Mathf.Sin(phi));
                    verts.Add(Shape(d, flatBottom, pear, topPinch));
                }
            }
            verts.Add(Shape(Vector3.down, flatBottom, pear, topPinch));
            int bottom = verts.Count - 1;
            for (int j = 0; j < lon; j++)
            {
                int a = 1 + j, b = 1 + (j + 1) % lon;
                tris.Add(0); tris.Add(b); tris.Add(a);
            }
            for (int i = 0; i < lat - 2; i++)
                for (int j = 0; j < lon; j++)
                {
                    int a = 1 + i * lon + j;
                    int b = 1 + i * lon + (j + 1) % lon;
                    int c = a + lon;
                    int d = b + lon;
                    tris.Add(a); tris.Add(b); tris.Add(c);
                    tris.Add(b); tris.Add(d); tris.Add(c);
                }
            int last = 1 + (lat - 2) * lon;
            for (int j = 0; j < lon; j++)
            {
                int a = last + j, b = last + (j + 1) % lon;
                tris.Add(bottom); tris.Add(a); tris.Add(b);
            }
            m = new Mesh { name = key };
            m.SetVertices(verts);
            m.SetTriangles(tris, 0);
            m.RecalculateNormals();
            m.RecalculateBounds();
            cache[key] = m;
            return m;
        }

        static Vector3 Shape(Vector3 d, float flatBottom, float pear, float topPinch)
        {
            var p = d * 0.5f;
            // 下へいくほど広がる
            float widen = 1f + pear * Mathf.Clamp01(-d.y + 0.2f) * 0.6f;
            // 上をすこしすぼめる（しずく形）
            float pinch = 1f - topPinch * Mathf.Clamp01(d.y) * Mathf.Clamp01(d.y) * 0.85f;
            p.x *= widen * pinch;
            p.z *= widen * pinch;
            if (topPinch > 0f && d.y > 0f) p.y *= 1f + topPinch * d.y * d.y * 0.6f;
            // 底を平らに（すわっているぬいぐるみ）
            float floor = -0.5f + 0.5f * flatBottom * 0.6f;
            if (p.y < floor) p.y = Mathf.Lerp(p.y, floor, 0.85f);
            return p;
        }

        /// <summary>角のまるい箱（1×1×1）。round：小さいほど四角い</summary>
        public static Mesh SoftBox(float round = 0.22f)
        {
            string key = $"softbox:{round:F2}";
            if (cache.TryGetValue(key, out var m) && m != null) return m;
            const int lat = 20, lon = 32;
            var verts = new List<Vector3>();
            var tris = new List<int>();
            for (int i = 0; i <= lat; i++)
            {
                float t = Mathf.PI * i / lat - Mathf.PI / 2f;
                for (int j = 0; j < lon; j++)
                {
                    float u = 2f * Mathf.PI * (j + 0.5f) / lon;
                    float c = Pow(Mathf.Cos(t), round);
                    verts.Add(new Vector3(c * Pow(Mathf.Cos(u), round), Pow(Mathf.Sin(t), round), c * Pow(Mathf.Sin(u), round)) * 0.5f);
                }
            }
            for (int i = 0; i < lat; i++)
                for (int j = 0; j < lon; j++)
                {
                    int a = i * lon + j, b = i * lon + (j + 1) % lon, c = a + lon, d = b + lon;
                    tris.Add(a); tris.Add(c); tris.Add(b);
                    tris.Add(b); tris.Add(c); tris.Add(d);
                }
            return Finish(key, verts, tris);
        }

        static float Pow(float v, float e) => Mathf.Sign(v) * Mathf.Pow(Mathf.Abs(v), e);

        /// <summary>とんがり（直径1・高さ1、中心が原点）</summary>
        public static Mesh Cone()
        {
            const string key = "cone";
            if (cache.TryGetValue(key, out var m) && m != null) return m;
            const int n = 28;
            var verts = new List<Vector3>();
            var tris = new List<int>();
            // 側面（先の点は面ごとに分けて、なめらかに見せる）
            for (int i = 0; i < n; i++)
            {
                float a = 2f * Mathf.PI * i / n;
                verts.Add(new Vector3(Mathf.Cos(a) * 0.5f, -0.5f, Mathf.Sin(a) * 0.5f));
            }
            for (int i = 0; i < n; i++) verts.Add(new Vector3(0f, 0.5f, 0f));
            for (int i = 0; i < n; i++) { tris.Add(i); tris.Add(n + i); tris.Add((i + 1) % n); }
            // 底
            int c0 = verts.Count;
            verts.Add(new Vector3(0f, -0.5f, 0f));
            for (int i = 0; i < n; i++) verts.Add(verts[i]);
            for (int i = 0; i < n; i++) { tris.Add(c0); tris.Add(c0 + 1 + i); tris.Add(c0 + 1 + (i + 1) % n); }
            return Finish(key, verts, tris);
        }

        /// <summary>島の地面や海：半径 r0〜r1 の輪（円）。外へ行くほど y0→y1。wobble で岸の形をゆらす</summary>
        public static Mesh Disc(float r0, float r1, float y0, float y1, int rings, int segments, System.Func<float, float> wobble)
        {
            var verts = new List<Vector3>();
            var tris = new List<int>();
            for (int i = 0; i <= rings; i++)
            {
                float t = i / (float)rings, r = Mathf.Lerp(r0, r1, t), y = Mathf.Lerp(y0, y1, t);
                for (int j = 0; j < segments; j++)
                {
                    float a = 2f * Mathf.PI * j / segments;
                    float w = r * wobble(a);
                    verts.Add(new Vector3(Mathf.Cos(a) * w, y, Mathf.Sin(a) * w));
                }
            }
            for (int i = 0; i < rings; i++)
                for (int j = 0; j < segments; j++)
                {
                    int a = i * segments + j, b = i * segments + (j + 1) % segments, c = a + segments, d = b + segments;
                    tris.Add(a); tris.Add(b); tris.Add(c);
                    tris.Add(c); tris.Add(b); tris.Add(d);
                }
            var m = new Mesh { name = "disc" };
            m.SetVertices(verts);
            m.SetTriangles(tris, 0);
            m.RecalculateNormals();
            m.RecalculateBounds();
            return m;
        }

        static Mesh Finish(string key, List<Vector3> verts, List<int> tris)
        {
            var m = new Mesh { name = key };
            m.SetVertices(verts);
            m.SetTriangles(tris, 0);
            m.RecalculateNormals();
            m.RecalculateBounds();
            cache[key] = m;
            return m;
        }

        /// <summary>輪。arcDegrees が 360 未満なら弧（口の線など）</summary>
        public static Mesh Torus(float radius, float thickness, float arcDegrees = 360f)
        {
            string key = $"torus:{radius:F3}:{thickness:F3}:{arcDegrees:F0}";
            if (cache.TryGetValue(key, out var m) && m != null) return m;
            const int seg = 32, side = 10;
            bool closed = arcDegrees >= 359f;
            int ringCount = closed ? seg : seg + 1;
            var verts = new List<Vector3>();
            var tris = new List<int>();
            float arc = arcDegrees * Mathf.Deg2Rad;
            float start = -arc / 2f - Mathf.PI / 2f;
            for (int i = 0; i < ringCount; i++)
            {
                float u = start + arc * i / seg;
                var center = new Vector3(Mathf.Cos(u) * radius, Mathf.Sin(u) * radius, 0f);
                var outward = new Vector3(Mathf.Cos(u), Mathf.Sin(u), 0f);
                for (int k = 0; k < side; k++)
                {
                    float v = 2f * Mathf.PI * k / side;
                    verts.Add(center + (outward * Mathf.Cos(v) + Vector3.forward * Mathf.Sin(v)) * thickness);
                }
            }
            for (int i = 0; i < seg; i++)
            {
                int i2 = closed ? (i + 1) % seg : i + 1;
                for (int k = 0; k < side; k++)
                {
                    int k2 = (k + 1) % side;
                    int a = i * side + k, b = i2 * side + k, c = i * side + k2, d = i2 * side + k2;
                    tris.Add(a); tris.Add(b); tris.Add(c);
                    tris.Add(b); tris.Add(d); tris.Add(c);
                }
            }
            m = new Mesh { name = key };
            m.SetVertices(verts);
            m.SetTriangles(tris, 0);
            m.RecalculateNormals();
            m.RecalculateBounds();
            cache[key] = m;
            return m;
        }

        /// <summary>メッシュを置く（当たり判定なし）</summary>
        public static GameObject Put(string name, Mesh mesh, Material mat, Transform parent, Vector3 pos, Vector3 scale, Vector3 euler = default)
        {
            var go = new GameObject(name);
            go.transform.SetParent(parent, false);
            go.transform.localPosition = pos;
            go.transform.localScale = scale;
            go.transform.localRotation = Quaternion.Euler(euler);
            go.AddComponent<MeshFilter>().sharedMesh = mesh;
            var mr = go.AddComponent<MeshRenderer>();
            mr.sharedMaterial = mat;
            return go;
        }
    }
}

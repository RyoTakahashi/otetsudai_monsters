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

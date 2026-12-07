using UnityEngine;

namespace Otetsudai.Village
{
    /// <summary>
    /// 奥の地面が丸く下がって見える曲げ。見た目だけを曲げる（当たり判定や位置は平らなまま）。
    /// タップ位置や頭上の印は、ここの式で見た目の位置に合わせる。式はシェーダー（CurvedToon.shader）と同じ。
    /// </summary>
    public static class CurvedWorld
    {
        public static float Strength = 0.0045f;
        public static Vector3 Origin;

        static readonly int StrengthId = Shader.PropertyToID("_CurveStrength");
        static readonly int OriginId = Shader.PropertyToID("_CurveOrigin");

        public static void Apply(Vector3 origin)
        {
            Origin = origin;
            Shader.SetGlobalFloat(StrengthId, Strength);
            Shader.SetGlobalVector(OriginId, origin);
        }

        /// <summary>平らな世界の点 → 見た目の高さのずれ（下がる量はマイナス）</summary>
        public static float Drop(Vector3 p)
        {
            float dz = p.z - Origin.z;
            float dx = p.x - Origin.x;
            return -(dz * dz + dx * dx * 0.35f) * Strength;
        }

        public static Vector3 Visual(Vector3 p) => new Vector3(p.x, p.y + Drop(p), p.z);

        /// <summary>画面のタップ → 曲がった地面のどこか（地面は y=0）。光線を少しずつ進めて交わる所をさがす</summary>
        public static bool RaycastGround(Ray ray, out Vector3 hit, float maxDistance = 120f)
        {
            hit = default;
            float prevT = 0f;
            float prevGap = ray.origin.y - Drop(ray.origin);
            const float step = 0.5f;
            for (float t = step; t <= maxDistance; t += step)
            {
                var p = ray.GetPoint(t);
                float gap = p.y - Drop(p);
                if (gap <= 0f)
                {
                    float k = prevGap / (prevGap - gap);
                    var q = ray.GetPoint(Mathf.Lerp(prevT, t, k));
                    hit = new Vector3(q.x, 0f, q.z);
                    return true;
                }
                prevT = t;
                prevGap = gap;
            }
            return false;
        }
    }
}

using UnityEngine;

namespace Otetsudai.Village
{
    /// <summary>うれしいときの小さな演出（ハートが浮かぶ）</summary>
    public static class Effects
    {
        static readonly Color Pink = new Color(0.98f, 0.5f, 0.62f);

        /// <summary>ふっくらしたハート（ぬいぐるみの素材）</summary>
        public static Transform Heart(Transform parent, float size, Color color)
        {
            var g = new GameObject("Heart").transform;
            g.SetParent(parent, false);
            var mat = Look.Plush(color, 0.3f, color * 0.25f, 0.4f);
            MeshKit.Put("l", MeshKit.Blob(), mat, g, new Vector3(-0.27f, 0.12f, 0f) * size, new Vector3(0.62f, 0.62f, 0.4f) * size);
            MeshKit.Put("r", MeshKit.Blob(), mat, g, new Vector3(0.27f, 0.12f, 0f) * size, new Vector3(0.62f, 0.62f, 0.4f) * size);
            MeshKit.Put("v", MeshKit.Blob(0f, 0f, 1f), mat, g, new Vector3(0f, -0.2f, 0f) * size, new Vector3(0.7f, 0.7f, 0.4f) * size, new Vector3(0f, 0f, 180f));
            return g;
        }

        /// <summary>頭の上から、ハートがいくつか ふわっと浮かぶ</summary>
        public static void Hearts(Vector3 at, int count = 5)
        {
            for (int i = 0; i < count; i++)
            {
                var h = Heart(null, 0.32f, Pink);
                h.position = at + new Vector3(Random.Range(-0.5f, 0.5f), 0f, Random.Range(-0.2f, 0.2f));
                var f = h.gameObject.AddComponent<FloatUp>();
                f.Delay = i * 0.12f;
            }
        }
    }

    /// <summary>上へ浮かびながら小さくなって消える</summary>
    public class FloatUp : MonoBehaviour
    {
        public float Delay;
        float t;
        Vector3 start;
        Vector3 baseScale;

        void Start()
        {
            start = transform.position;
            baseScale = Vector3.one;
            transform.localScale = Vector3.zero;
        }

        void Update()
        {
            if (Delay > 0f) { Delay -= Time.deltaTime; return; }
            t += Time.deltaTime / 1.3f;
            transform.position = start + Vector3.up * (t * 1.6f) + Vector3.right * Mathf.Sin(t * 9f) * 0.12f;
            float s = t < 0.2f ? t / 0.2f : 1f - Mathf.Clamp01((t - 0.6f) / 0.4f);
            transform.localScale = baseScale * s;
            if (t >= 1f) Destroy(gameObject);
        }
    }
}

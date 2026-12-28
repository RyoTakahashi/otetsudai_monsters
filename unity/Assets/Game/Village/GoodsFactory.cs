using System.Collections.Generic;
using Otetsudai.Core;
using UnityEngine;

namespace Otetsudai.Village
{
    /// <summary>家具・小物を、部品の並び（GoodsShapes）から組み立てる</summary>
    public static class GoodsFactory
    {
        static Mesh cylinder;

        static Mesh MeshOf(PartShape s)
        {
            switch (s)
            {
                case PartShape.Box: return MeshKit.SoftBox();
                case PartShape.Ball: return MeshKit.Blob();
                case PartShape.Soft: return MeshKit.Blob(0.3f);
                case PartShape.Cone: return MeshKit.Cone();
                case PartShape.Ring: return MeshKit.Torus(0.42f, 0.09f);
                default:
                    if (cylinder == null)
                    {
                        var tmp = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
                        cylinder = tmp.GetComponent<MeshFilter>().sharedMesh;
                        tmp.SetActive(false);
                        Object.Destroy(tmp);
                    }
                    return cylinder;
            }
        }

        /// <param name="lamps">夜に光る部品があれば、ここへ足す（絵を撮るだけなら null）</param>
        public static GameObject Build(string goodsId, int color, Transform parent, List<NightLamp> lamps = null)
        {
            var shape = GoodsShapes.Build(goodsId, color);
            var root = Look.Group("もの:" + goodsId, parent, Vector3.zero);
            Transform moving = null;
            foreach (var p in shape.parts)
            {
                var holder = root.transform;
                var pos = new Vector3(p.x, p.y, p.z);
                if (p.moving)
                {
                    if (moving == null)
                    {
                        moving = Look.Group("ゆれる", root.transform, new Vector3(0f, shape.pivotY, 0f)).transform;
                        var sway = moving.gameObject.AddComponent<Sway>();
                        sway.Angle = shape.swayAngle;
                        sway.Speed = shape.swaySpeed;
                        sway.ForwardBack = shape.swayX;
                    }
                    holder = moving;
                    pos.y -= shape.pivotY;
                }
                // 筒のもとの形は高さ2なので、半分にする
                var scale = new Vector3(p.sx, p.shape == PartShape.Cyl ? p.sy * 0.5f : p.sy, p.sz);
                var go = MeshKit.Put(p.shape.ToString(), MeshOf(p.shape), Look.Mat(Look.Hex(p.color)), holder, pos, scale, new Vector3(p.rx, p.ry, p.rz));
                if (p.glow && lamps != null)
                {
                    var light = new GameObject("灯り").AddComponent<Light>();
                    light.transform.SetParent(root.transform, false);
                    light.transform.localPosition = pos;
                    light.type = LightType.Point;
                    light.range = 7f;
                    light.color = Look.Lamp;
                    lamps.Add(NightLamp.Attach(go, light));
                }
            }
            return root;
        }
    }

    /// <summary>ブランコやシーソーの、ゆっくりしたゆれ</summary>
    public class Sway : MonoBehaviour
    {
        public float Angle, Speed;
        public bool ForwardBack;

        void Update()
        {
            float a = Mathf.Sin(Time.time * Speed) * Angle;
            transform.localRotation = ForwardBack ? Quaternion.Euler(a, 0f, 0f) : Quaternion.Euler(0f, 0f, a);
        }
    }

    /// <summary>置いた時・さわった時に、ぽよんと弾む</summary>
    public class Bounce : MonoBehaviour
    {
        float t = 1f;

        public static void Play(GameObject go)
        {
            var b = go.GetComponent<Bounce>();
            if (b == null) b = go.AddComponent<Bounce>();
            b.t = 0f;
        }

        void Update()
        {
            if (t >= 1f) return;
            t = Mathf.Min(1f, t + Time.unscaledDeltaTime / 0.5f);
            float k = Mathf.Sin(t * Mathf.PI * 3f) * (1f - t) * 0.22f;
            transform.localScale = new Vector3(1f - k, 1f + k, 1f - k);
        }
    }
}

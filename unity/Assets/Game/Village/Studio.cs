using System;
using System.Collections.Generic;
using Otetsudai.Core;
using UnityEngine;
using UnityEngine.Rendering;

namespace Otetsudai.Village
{
    /// <summary>
    /// 画面（けいじばん・かばん）に出す、仲間や家具の絵。島のはるか下に置いて1枚だけ撮り、絵として使い回す。
    /// 時刻に関係なく明るく見えるよう、撮る間だけ光を昼にする。
    /// </summary>
    public static class Studio
    {
        const int Size = 256;
        static readonly Vector3 Place = new Vector3(0f, -300f, 0f);
        static readonly Dictionary<string, RenderTexture> cache = new Dictionary<string, RenderTexture>();
        static Camera cam;

        public static Texture OfGoods(string goodsId, int color) =>
            Shoot("goods:" + goodsId + ":" + color, new Vector3(18f, -24f, 0f), t => GoodsFactory.Build(goodsId, color, t));

        public static Texture OfCharacter(CharacterDef def, Color color, int stage) =>
            Shoot("chara:" + def.id + ":" + stage, new Vector3(6f, -12f, 0f), t => CharacterFactory.BuildResident(def, color, stage, t));

        static Texture Shoot(string key, Vector3 view, Action<Transform> build)
        {
            if (cache.TryGetValue(key, out var done) && done != null && done.IsCreated()) return done;
            if (done != null) done.Release();

            var stage = new GameObject("Studio");
            stage.transform.position = Place;
            build(stage.transform);

            // 写っているものがちょうど収まる距離
            var bounds = new Bounds(Place, Vector3.zero);
            bool first = true;
            foreach (var r in stage.GetComponentsInChildren<Renderer>())
            {
                if (first) { bounds = r.bounds; first = false; }
                else bounds.Encapsulate(r.bounds);
            }

            if (cam == null)
            {
                cam = new GameObject("StudioCamera").AddComponent<Camera>();
                cam.enabled = false; // 自分で Render() を呼んだときだけ撮る
                cam.clearFlags = CameraClearFlags.SolidColor;
                cam.backgroundColor = new Color(1f, 1f, 1f, 0f);
                cam.fieldOfView = 25f;
                cam.nearClipPlane = 0.1f;
                cam.farClipPlane = 60f;
                cam.allowHDR = false;
            }
            var rt = new RenderTexture(Size, Size, 24, RenderTextureFormat.ARGB32) { antiAliasing = 4, name = key };
            cam.targetTexture = rt;
            cam.transform.rotation = Quaternion.Euler(view);
            float dist = Mathf.Max(0.3f, bounds.extents.magnitude) / Mathf.Sin(12.5f * Mathf.Deg2Rad);
            cam.transform.position = bounds.center - cam.transform.forward * dist;

            var sun = RenderSettings.sun;
            var origin = CurvedWorld.Origin;
            bool fog = RenderSettings.fog;
            var ambient = RenderSettings.ambientLight;
            var sunColor = sun != null ? sun.color : Color.white;
            float sunPower = sun != null ? sun.intensity : 1f;
            var sunShadows = sun != null ? sun.shadows : LightShadows.None;
            var sunRot = sun != null ? sun.transform.rotation : Quaternion.identity;
            try
            {
                RenderSettings.fog = false;
                RenderSettings.ambientMode = AmbientMode.Flat;
                RenderSettings.ambientLight = new Color(0.77f, 0.83f, 0.89f);
                if (sun != null)
                {
                    sun.color = Color.white;
                    sun.intensity = 1.1f;
                    sun.shadows = LightShadows.None;
                    sun.transform.rotation = Quaternion.Euler(45f, 30f, 0f);
                }
                CurvedWorld.Apply(Place);
                cam.Render();
            }
            finally
            {
                RenderSettings.fog = fog;
                RenderSettings.ambientLight = ambient;
                if (sun != null)
                {
                    sun.color = sunColor;
                    sun.intensity = sunPower;
                    sun.shadows = sunShadows;
                    sun.transform.rotation = sunRot;
                }
                CurvedWorld.Apply(origin);
                cam.targetTexture = null;
                stage.SetActive(false);
                UnityEngine.Object.Destroy(stage);
            }
            cache[key] = rt;
            return rt;
        }
    }
}

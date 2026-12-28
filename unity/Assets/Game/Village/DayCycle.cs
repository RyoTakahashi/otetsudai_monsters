using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;

namespace Otetsudai.Village
{
    /// <summary>
    /// 実際の時刻で、島の朝・昼・夕・夜を変える（太陽の向きと色、空の色、夜の灯り）。
    /// 確認用に、エディタのメニュー「Otetsudai/時刻」で時刻を固定できる（PlayerPrefs の otetsudai.debugHour）。
    /// </summary>
    public class DayCycle : MonoBehaviour
    {
        public const string DebugHourKey = "otetsudai.debugHour";

        /// <summary>確認用：何日すすめるか</summary>
        public const string DebugDayKey = "otetsudai.debugDay";

        public Light Sun;
        public Camera Cam;
        public List<NightLamp> Lamps = new List<NightLamp>();

        struct Key
        {
            public float hour;
            public Color sun;
            public float intensity;
            public Color ambient;
            public Color sky;
            public float elevation;
            public float night;
            public Key(float hour, string sun, float intensity, string ambient, string sky, float elevation, float night)
            {
                this.hour = hour;
                this.sun = Look.Hex(sun);
                this.intensity = intensity;
                this.ambient = Look.Hex(ambient);
                this.sky = Look.Hex(sky);
                this.elevation = elevation;
                this.night = night;
            }
        }

        // 時刻ごとの見え方。間はなめらかにつなぐ
        static readonly Key[] Keys =
        {
            new Key(0f,  "#7d8cc4", 0.35f, "#2c3458", "#141c3a", 40f, 1f),
            new Key(4.5f,"#7d8cc4", 0.35f, "#2c3458", "#1b2448", 35f, 1f),
            new Key(6f,  "#ffb98a", 0.8f,  "#8c86a6", "#f6b89a", 12f, 0.4f),
            new Key(8f,  "#fff1d6", 1.05f, "#b8c6d8", "#a8dcf4", 35f, 0f),
            new Key(12f, "#ffffff", 1.15f, "#c4d4e2", "#8fd3f5", 60f, 0f),
            new Key(16f, "#fff0d0", 1.05f, "#c0c4cc", "#9ed6ef", 38f, 0f),
            new Key(17.5f,"#ffa36b", 0.85f, "#a88c90", "#f7a87e", 15f, 0.3f),
            new Key(19f, "#9a86c8", 0.45f, "#4a4470", "#3a3468", 20f, 0.9f),
            new Key(21f, "#7d8cc4", 0.35f, "#2c3458", "#141c3a", 40f, 1f),
            new Key(24f, "#7d8cc4", 0.35f, "#2c3458", "#141c3a", 40f, 1f),
        };

        public float Hour { get; private set; }

        public static DateTime Now()
        {
            var now = DateTime.Now;
            if (Application.isEditor || Debug.isDebugBuild)
            {
                now = now.AddDays(PlayerPrefs.GetInt(DebugDayKey, 0));
                float h = PlayerPrefs.GetFloat(DebugHourKey, -1f);
                if (h >= 0f) return now.Date.AddHours(h);
            }
            return now;
        }

        void Start()
        {
            RenderSettings.ambientMode = AmbientMode.Flat;
            RenderSettings.fog = true;
            RenderSettings.fogMode = FogMode.Linear;
            RenderSettings.fogStartDistance = 30f;
            RenderSettings.fogEndDistance = 70f;
            Cam.clearFlags = CameraClearFlags.SolidColor;
            Apply();
        }

        float nextUpdate;
        void Update()
        {
            if (Time.unscaledTime < nextUpdate) return;
            nextUpdate = Time.unscaledTime + 1f;
            Apply();
        }

        public void Apply()
        {
            var now = Now();
            Hour = (float)now.TimeOfDay.TotalHours;
            int i = 0;
            while (i < Keys.Length - 2 && Keys[i + 1].hour <= Hour) i++;
            var a = Keys[i];
            var b = Keys[i + 1];
            float t = Mathf.InverseLerp(a.hour, b.hour, Hour);
            t = t * t * (3f - 2f * t);

            Sun.color = Color.Lerp(a.sun, b.sun, t);
            Sun.intensity = Mathf.Lerp(a.intensity, b.intensity, t);
            float elevation = Mathf.Lerp(a.elevation, b.elevation, t);
            // 太陽は1日でぐるっと回る（夜は月の向き）
            float azimuth = Mathf.Repeat((Hour - 6f) / 12f * 180f, 360f) - 90f;
            Sun.transform.rotation = Quaternion.Euler(elevation, azimuth, 0f);
            RenderSettings.ambientLight = Color.Lerp(a.ambient, b.ambient, t);
            var sky = Color.Lerp(a.sky, b.sky, t);
            Cam.backgroundColor = sky;
            RenderSettings.fogColor = sky;
            float night = Mathf.Lerp(a.night, b.night, t);
            foreach (var lamp in Lamps) if (lamp != null) lamp.SetOn(night);
        }
    }
}

// むら全体に使う、やわらかい2段階の陰影＋奥の地面が丸く下がって見える頂点の曲げ。
// 曲げの強さと中心は CurvedWorld.cs が毎フレーム全体に設定する。
// Built-in レンダーパイプライン用（Resources に置いているのでビルドにも必ず入る）。
Shader "Otetsudai/CurvedToon"
{
    Properties
    {
        _Color ("Color", Color) = (1,1,1,1)
        _Emission ("Emission", Color) = (0,0,0,0)
    }
    SubShader
    {
        Tags { "RenderType"="Opaque" }
        LOD 200

        CGPROGRAM
        #pragma surface surf Toon vertex:vert addshadow fullforwardshadows
        #pragma target 3.0

        fixed4 _Color;
        fixed4 _Emission;
        float _CurveStrength;
        float4 _CurveOrigin;

        struct Input { float3 worldPos; };

        void vert (inout appdata_full v)
        {
            float4 wp = mul(unity_ObjectToWorld, v.vertex);
            float dz = wp.z - _CurveOrigin.z;
            float dx = wp.x - _CurveOrigin.x;
            wp.y -= (dz * dz + dx * dx * 0.35) * _CurveStrength;
            v.vertex = mul(unity_WorldToObject, wp);
        }

        half4 LightingToon (SurfaceOutput s, half3 lightDir, half atten)
        {
            half nl = dot(s.Normal, lightDir) * 0.5 + 0.5;
            half band = smoothstep(0.42, 0.58, nl);
            half shadow = smoothstep(0.3, 0.7, atten);
            half3 c = s.Albedo * _LightColor0.rgb * lerp(0.45, 1.0, band * shadow);
            return half4(c, 1);
        }

        void surf (Input IN, inout SurfaceOutput o)
        {
            o.Albedo = _Color.rgb;
            o.Emission = _Emission.rgb;
        }
        ENDCG
    }
    FallBack "Diffuse"
}

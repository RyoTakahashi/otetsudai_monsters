// ぬいぐるみの質感：光が回りこむやわらかい陰影、ふちがほんのり明るい（起毛の感じ）、布の細かいざらつき。
// _Gloss を上げると、ボタンの目のようなつやが出る。むらの丸み（頂点の曲げ）は CurvedToon と同じ。
Shader "Otetsudai/Plush"
{
    Properties
    {
        _Color ("Color", Color) = (1,1,1,1)
        _Emission ("Emission", Color) = (0,0,0,0)
        _Rim ("Rim (fuzz light)", Range(0,1)) = 0.5
        _Grain ("Fabric grain", Range(0,1)) = 0.5
        _Gloss ("Gloss (button)", Range(0,1)) = 0
    }
    SubShader
    {
        Tags { "RenderType"="Opaque" }
        LOD 200

        CGPROGRAM
        #pragma surface surf Plush vertex:vert addshadow fullforwardshadows
        #pragma target 3.0

        fixed4 _Color;
        fixed4 _Emission;
        half _Rim;
        half _Grain;
        half _Gloss;
        float _CurveStrength;
        float4 _CurveOrigin;

        struct Input
        {
            float3 viewDir;
            float3 worldNormal;
            float3 objPos;
        };

        void vert (inout appdata_full v, out Input o)
        {
            UNITY_INITIALIZE_OUTPUT(Input, o);
            o.objPos = v.vertex.xyz;
            float4 wp = mul(unity_ObjectToWorld, v.vertex);
            float dz = wp.z - _CurveOrigin.z;
            float dx = wp.x - _CurveOrigin.x;
            wp.y -= (dz * dz + dx * dx * 0.35) * _CurveStrength;
            v.vertex = mul(unity_WorldToObject, wp);
        }

        float hash3 (float3 p)
        {
            return frac(sin(dot(p, float3(12.9898, 78.233, 37.719))) * 43758.5453);
        }

        half4 LightingPlush (SurfaceOutput s, half3 lightDir, half3 viewDir, half atten)
        {
            half nl = dot(s.Normal, lightDir) * 0.5 + 0.5;
            half wrap = smoothstep(0.2, 0.9, nl);
            half shadow = smoothstep(0.3, 0.7, atten);
            half3 c = s.Albedo * _LightColor0.rgb * lerp(0.55, 1.05, wrap * shadow);
            half3 h = normalize(lightDir + viewDir);
            half spec = pow(saturate(dot(s.Normal, h)), 70.0) * s.Gloss * shadow;
            c += spec * _LightColor0.rgb * 1.4;
            return half4(c, 1);
        }

        void surf (Input IN, inout SurfaceOutput o)
        {
            // 布目：物体の中の位置で決まる細かいざらつき（動いても模様が流れない）
            float g = hash3(floor(IN.objPos * 140.0));
            half3 albedo = _Color.rgb * (1.0 - _Grain * 0.09 * g);
            half rim = 1.0 - saturate(dot(normalize(IN.viewDir), normalize(IN.worldNormal)));
            o.Albedo = albedo;
            o.Emission = _Emission.rgb + lerp(_Color.rgb, half3(1,1,1), 0.35) * pow(rim, 3.0) * _Rim * 0.55;
            o.Gloss = _Gloss;
            o.Specular = 0.5;
        }
        ENDCG
    }
    FallBack "Diffuse"
}

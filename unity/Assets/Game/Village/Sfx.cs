using UnityEngine;

namespace Otetsudai.Village
{
    /// <summary>仮の効果音。五音音階の短い音をその場で作る（あとで本番の音に差し替える）</summary>
    public class Sfx : MonoBehaviour
    {
        AudioSource source;
        AudioClip tap, stamp, thanks, moveIn;

        static readonly float[] Penta = { 523.25f, 587.33f, 659.25f, 783.99f, 880f, 1046.5f, 1174.66f };

        void Awake()
        {
            source = gameObject.AddComponent<AudioSource>();
            source.playOnAwake = false;
            tap = Make("tap", new[] { 4 }, 0.08f);
            stamp = Make("stamp", new[] { 0, 2, 4 }, 0.12f, true);
            thanks = Make("thanks", new[] { 2, 3, 4, 5 }, 0.11f);
            moveIn = Make("moveIn", new[] { 0, 2, 3, 4, 5, 6 }, 0.12f);
        }

        static AudioClip Make(string name, int[] notes, float noteSeconds, bool chord = false)
        {
            const int rate = 44100;
            int noteLen = (int)(rate * noteSeconds);
            int total = chord ? noteLen * 3 : noteLen * notes.Length + rate / 10;
            var data = new float[total];
            for (int n = 0; n < notes.Length; n++)
            {
                int start = chord ? 0 : n * noteLen;
                int len = chord ? total : noteLen + rate / 10;
                float f = Penta[notes[n]];
                for (int i = 0; i < len && start + i < total; i++)
                {
                    float t = i / (float)rate;
                    float env = Mathf.Min(1f, t * 200f) * Mathf.Exp(-t * 9f);
                    data[start + i] += (Mathf.Sin(2f * Mathf.PI * f * t) + 0.3f * Mathf.Sin(4f * Mathf.PI * f * t)) * env * 0.18f;
                }
            }
            var clip = AudioClip.Create(name, total, 1, rate, false);
            clip.SetData(data, 0);
            return clip;
        }

        public void Tap() => source.PlayOneShot(tap);
        public void Stamp() => source.PlayOneShot(stamp);
        public void Thanks() => source.PlayOneShot(thanks);
        public void MoveIn() => source.PlayOneShot(moveIn);

        /// <summary>ぶるっと（スマホのみ）</summary>
        public static void Buzz()
        {
#if UNITY_IOS || UNITY_ANDROID
            Handheld.Vibrate();
#endif
        }
    }
}

using System.Collections.Generic;
using UnityEngine;

namespace NotFound
{
    public enum Sound { Click, Score, BotScore, Win, Lose, Pop, Turn }

    /// <summary>Tiny synthesizer: every sound effect is generated at startup.</summary>
    public static class Sfx
    {
        const int Rate = 44100;
        static AudioSource src;
        static readonly Dictionary<Sound, AudioClip> clips = new Dictionary<Sound, AudioClip>();

        public static void Init(GameObject host)
        {
            if (src != null) return;
            src = host.AddComponent<AudioSource>();
            src.playOnAwake = false;
            src.volume = 0.6f;

            clips[Sound.Click] = Make("click", (0.035f, 880f, 1320f));
            clips[Sound.Pop] = Make("pop", (0.07f, 520f, 1040f));
            clips[Sound.Turn] = Make("turn", (0.025f, 600f, 700f));
            clips[Sound.Score] = Make("score", (0.07f, 660f, 660f), (0.07f, 880f, 880f), (0.14f, 1320f, 1320f));
            clips[Sound.BotScore] = Make("bot", (0.09f, 330f, 300f), (0.14f, 260f, 220f));
            clips[Sound.Win] = Make("win", (0.1f, 523f, 523f), (0.1f, 659f, 659f), (0.1f, 784f, 784f), (0.35f, 1046f, 1046f));
            clips[Sound.Lose] = Make("lose", (0.16f, 392f, 380f), (0.16f, 330f, 320f), (0.4f, 262f, 220f));
        }

        public static void Play(Sound s)
        {
            if (src == null || !Prefs.Sound) return;
            if (clips.TryGetValue(s, out var c)) src.PlayOneShot(c);
        }

        /// <summary>Sequence of notes (duration, start Hz, end Hz) with a soft square-ish tone.</summary>
        static AudioClip Make(string name, params (float dur, float f0, float f1)[] notes)
        {
            int total = 0;
            foreach (var n in notes) total += (int)(n.dur * Rate);
            var data = new float[total];
            int o = 0;
            foreach (var n in notes)
            {
                int len = (int)(n.dur * Rate);
                double phase = 0;
                for (int i = 0; i < len; i++)
                {
                    float t = (float)i / len;
                    float f = Mathf.Lerp(n.f0, n.f1, t);
                    phase += 2 * Mathf.PI * f / Rate;
                    float s = Mathf.Sin((float)phase) + 0.3f * Mathf.Sin((float)phase * 3f) + 0.12f * Mathf.Sin((float)phase * 5f);
                    float env = Mathf.Min(1f, i / (0.004f * Rate)) * Mathf.Pow(1f - t, 1.6f);
                    data[o + i] = s * env * 0.32f;
                }
                o += len;
            }
            var clip = AudioClip.Create(name, total, 1, Rate, false);
            clip.SetData(data, 0);
            return clip;
        }
    }

    public static class Haptics
    {
        public static void Buzz()
        {
            if (!Prefs.Vibration) return;
#if (UNITY_ANDROID || UNITY_IOS) && !UNITY_EDITOR
            Handheld.Vibrate();
#endif
        }
    }
}

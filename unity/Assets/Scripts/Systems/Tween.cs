using System;
using System.Collections;
using UnityEngine;

namespace NotFound
{
    /// <summary>Minimal coroutine tweens (unscaled time). Stops silently if the owner is destroyed.</summary>
    public sealed class Tween : MonoBehaviour
    {
        static Tween host;

        static Tween Host
        {
            get
            {
                if (host == null)
                {
                    var go = new GameObject("Tween");
                    DontDestroyOnLoad(go);
                    host = go.AddComponent<Tween>();
                }
                return host;
            }
        }

        public static Coroutine Run(UnityEngine.Object owner, float duration, Action<float> step, Action done = null, float delay = 0f)
        {
            return Host.StartCoroutine(Co(owner, duration, step, done, delay));
        }

        public static void Stop(Coroutine c)
        {
            if (c != null && host != null) host.StopCoroutine(c);
        }

        static IEnumerator Co(UnityEngine.Object owner, float duration, Action<float> step, Action done, float delay)
        {
            if (delay > 0f) yield return new WaitForSecondsRealtime(delay);
            float t = 0f;
            while (t < duration)
            {
                if (owner == null) yield break;
                step(t / duration);
                yield return null;
                t += Time.unscaledDeltaTime;
            }
            if (owner == null) yield break;
            step(1f);
            done?.Invoke();
        }

        public static float OutBack(float t)
        {
            const float c1 = 1.70158f, c3 = c1 + 1f;
            return 1f + c3 * Mathf.Pow(t - 1f, 3) + c1 * Mathf.Pow(t - 1f, 2);
        }

        public static float OutCubic(float t) => 1f - Mathf.Pow(1f - t, 3);
        public static float InCubic(float t) => t * t * t;
    }
}

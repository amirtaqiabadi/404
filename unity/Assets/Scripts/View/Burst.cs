using UnityEngine;

namespace NotFound
{
    /// <summary>Confetti burst made of tiny sprites; destroys itself when done.</summary>
    public sealed class Burst : MonoBehaviour
    {
        Transform[] parts;
        Vector3[] vel;
        SpriteRenderer[] srs;
        float age;
        const float Life = 0.9f;

        public static void Spawn(Vector3 at, Color main, int count = 18)
        {
            var go = new GameObject("burst");
            go.transform.position = at;
            go.AddComponent<Burst>().Build(main, count);
        }

        void Build(Color main, int count)
        {
            Color[] palette = { main, GameConfig.Yellow, Color.white, GameConfig.House, GameConfig.Green };
            parts = new Transform[count];
            vel = new Vector3[count];
            srs = new SpriteRenderer[count];
            for (int i = 0; i < count; i++)
            {
                var sr = new GameObject("p").AddComponent<SpriteRenderer>();
                sr.sprite = (i % 3 == 0) ? Art.StarIcon : Art.Circle;
                sr.color = palette[i % palette.Length];
                sr.sortingOrder = 30;
                sr.transform.SetParent(transform, false);
                sr.transform.localScale = Vector3.one * Random.Range(0.12f, 0.24f);
                float a = Random.Range(0f, Mathf.PI * 2f);
                float sp = Random.Range(3f, 7f);
                vel[i] = new Vector3(Mathf.Cos(a) * sp, Mathf.Sin(a) * sp + 3f, 0);
                parts[i] = sr.transform;
                srs[i] = sr;
            }
        }

        void Update()
        {
            float dt = Time.deltaTime;
            age += dt;
            float k = age / Life;
            for (int i = 0; i < parts.Length; i++)
            {
                vel[i] += Vector3.down * 14f * dt;
                vel[i] *= 1f - 2f * dt;
                parts[i].localPosition += vel[i] * dt;
                parts[i].localRotation = Quaternion.Euler(0, 0, age * 360f * (i % 2 == 0 ? 1 : -1));
                var c = srs[i].color;
                c.a = 1f - k * k;
                srs[i].color = c;
            }
            if (age >= Life) Destroy(gameObject);
        }
    }
}

using UnityEngine;

namespace NotFound
{
    /// <summary>The purple map-pin house with a pulsing ring and a pop-in animation.</summary>
    public sealed class HouseView : MonoBehaviour
    {
        Transform pin, ring;
        SpriteRenderer ringSr;
        int shownVersion = -1;
        float appear = 1f;

        public void Init()
        {
            var shadow = new GameObject("shadow").AddComponent<SpriteRenderer>();
            shadow.transform.SetParent(transform, false);
            shadow.sprite = Art.Shadow;
            shadow.sortingOrder = 4;
            shadow.transform.localPosition = new Vector3(0, -0.42f, 0);
            shadow.transform.localScale = new Vector3(0.9f, 0.6f, 1);

            ringSr = new GameObject("ring").AddComponent<SpriteRenderer>();
            ring = ringSr.transform;
            ring.SetParent(transform, false);
            ringSr.sprite = Art.HouseRing;
            ringSr.sortingOrder = 3;

            var p = new GameObject("pin").AddComponent<SpriteRenderer>();
            pin = p.transform;
            pin.SetParent(transform, false);
            p.sprite = Art.HousePin;
            p.sortingOrder = 20;
        }

        public void Sync(GameSession s, float time)
        {
            if (s.TargetVersion != shownVersion)
            {
                shownVersion = s.TargetVersion;
                appear = 0f;
            }
            appear = Mathf.Min(1f, appear + Time.deltaTime * 2.6f);

            transform.position = WorldView.ToWorld(s.Target);
            float pop = Tween.OutBack(appear);
            float hover = Mathf.Sin(time * 3f) * 0.06f;
            pin.localPosition = new Vector3(0, -0.4f + hover + (1f - appear) * 1.2f, 0);
            pin.localScale = new Vector3(pop, pop, 1);

            float pulse = (time % 1.4f) / 1.4f;
            ring.localPosition = new Vector3(0, 0.66f, 0);
            ring.localScale = Vector3.one * (1.1f + pulse * 1.9f);
            ringSr.color = GameConfig.WithAlpha(GameConfig.House, 0.55f * (1f - pulse));
        }
    }
}

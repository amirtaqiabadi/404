using UnityEngine;

namespace NotFound
{
    /// <summary>Visual for the player (Pac) or a bot (ghost). Pure presentation.</summary>
    public sealed class EntityView : MonoBehaviour
    {
        Entity entity;
        SpriteRenderer body;
        Transform bodyT, pupilL, pupilR;
        float bobPhase;
        float punch;

        public static EntityView Create(Transform parent, Entity e)
        {
            var go = new GameObject(e.Info.Name);
            go.transform.SetParent(parent, false);
            var v = go.AddComponent<EntityView>();
            v.Build(e);
            return v;
        }

        void Build(Entity e)
        {
            entity = e;
            bobPhase = e.Index * 1.7f;

            var shadow = new GameObject("shadow").AddComponent<SpriteRenderer>();
            shadow.transform.SetParent(transform, false);
            shadow.sprite = Art.Shadow;
            shadow.sortingOrder = 5;
            shadow.transform.localPosition = new Vector3(0, -0.36f, 0);
            shadow.transform.localScale = new Vector3(0.8f, 0.6f, 1);

            body = new GameObject("body").AddComponent<SpriteRenderer>();
            bodyT = body.transform;
            bodyT.SetParent(transform, false);
            body.sortingOrder = e.IsPlayer ? 12 : 10;

            if (e.IsPlayer)
            {
                body.sprite = Art.PacFrames[0];
            }
            else
            {
                body.sprite = Art.GhostBodies[e.Info.Kind];
                MakeEye(-0.17f, out pupilL);
                MakeEye(0.17f, out pupilR);
            }
        }

        void MakeEye(float x, out Transform pupil)
        {
            var white = new GameObject("eye").AddComponent<SpriteRenderer>();
            white.transform.SetParent(bodyT, false);
            white.sprite = Art.Circle;
            white.sortingOrder = body.sortingOrder + 1;
            white.transform.localPosition = new Vector3(x, 0.07f, 0);
            white.transform.localScale = Vector3.one * 0.27f;

            var p = new GameObject("pupil").AddComponent<SpriteRenderer>();
            p.transform.SetParent(bodyT, false);
            p.sprite = Art.Circle;
            p.color = GameConfig.Ink;
            p.sortingOrder = body.sortingOrder + 2;
            p.transform.localScale = Vector3.one * 0.13f;
            pupil = p.transform;
            pupil.localPosition = new Vector3(x, 0.07f, 0);
        }

        public void Punch() => punch = 1f;

        public void Sync(GameSession s, float time)
        {
            transform.position = WorldView.ToWorld(s.VisualCell(entity));
            var d = entity.Dir;
            punch = Mathf.MoveTowards(punch, 0f, Time.deltaTime * 4f);
            float scale = 1f + 0.35f * Mathf.Sin(punch * Mathf.PI);

            if (entity.IsPlayer)
            {
                float k = Mathf.Abs(Mathf.Sin(entity.Chomp / 0.11f));
                body.sprite = Art.PacFrames[Mathf.Clamp(Mathf.RoundToInt(k * (Art.PacFrames.Length - 1)), 0, Art.PacFrames.Length - 1)];
                // cell Y is down, world Y is up
                if (d.x < 0) { body.flipX = true; bodyT.localRotation = Quaternion.identity; }
                else
                {
                    body.flipX = false;
                    float ang = d.y > 0 ? -90f : d.y < 0 ? 90f : 0f;
                    bodyT.localRotation = Quaternion.Euler(0, 0, ang);
                }
                bodyT.localScale = Vector3.one * scale;
            }
            else
            {
                bodyT.localPosition = new Vector3(0, Mathf.Sin(time * 7f + bobPhase) * 0.045f, 0);
                bodyT.localScale = new Vector3(scale, scale * (1f + Mathf.Sin(time * 14f + bobPhase) * 0.03f), 1);
                var look = new Vector3(d.x, -d.y, 0) * 0.055f;
                pupilL.localPosition = new Vector3(-0.17f, 0.07f, 0) + look;
                pupilR.localPosition = new Vector3(0.17f, 0.07f, 0) + look;
            }
        }
    }
}

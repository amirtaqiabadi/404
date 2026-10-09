using System.Collections.Generic;
using UnityEngine;

namespace NotFound
{
    /// <summary>
    /// Draws the visible slice of the infinite city with pooled sprites.
    /// Cell (x, y) is placed at world position (x, -y).
    /// </summary>
    public sealed class WorldView : MonoBehaviour
    {
        World world;
        Camera cam;
        RectInt lastRect;
        readonly List<SpriteRenderer> blocks = new List<SpriteRenderer>();
        readonly List<SpriteRenderer> dots = new List<SpriteRenderer>();
        Transform blockRoot, dotRoot;

        public void Init(Camera camera)
        {
            cam = camera;
            blockRoot = new GameObject("Blocks").transform;
            blockRoot.SetParent(transform, false);
            dotRoot = new GameObject("Dots").transform;
            dotRoot.SetParent(transform, false);
        }

        public void SetWorld(World w)
        {
            world = w;
            lastRect = new RectInt(int.MinValue, 0, 0, 0);
        }

        public static Vector3 ToWorld(Vector2 cell, float z = 0f) => new Vector3(cell.x, -cell.y, z);

        public void Refresh()
        {
            if (world == null) return;
            float halfH = cam.orthographicSize, halfW = halfH * cam.aspect;
            var p = cam.transform.position;
            int c0 = Mathf.FloorToInt(p.x - halfW) - 1, c1 = Mathf.CeilToInt(p.x + halfW) + 1;
            int r0 = Mathf.FloorToInt(-p.y - halfH) - 1, r1 = Mathf.CeilToInt(-p.y + halfH) + 1;
            var rect = new RectInt(c0, r0, c1 - c0, r1 - r0);
            if (rect.Equals(lastRect)) return;
            lastRect = rect;

            int bi = 0, di = 0;
            for (int r = r0; r <= r1; r++)
                for (int c = c0; c <= c1; c++)
                {
                    int ws = world.WordStateAt(c, r);
                    bool path = ws == 2 || (ws == 0 && world.IsPath(c, r));
                    if (path)
                    {
                        var d = Get(dots, ref di, dotRoot, Art.Dot, 0);
                        d.transform.localPosition = new Vector3(c, -r, 0);
                    }
                    else
                    {
                        var b = Get(blocks, ref bi, blockRoot, ws == 1 ? Art.WordBlock : Art.Block, 1);
                        b.sprite = ws == 1 ? Art.WordBlock : Art.Block;
                        b.transform.localPosition = new Vector3(c, -r, 0);
                    }
                }
            Trim(blocks, bi);
            Trim(dots, di);
        }

        static SpriteRenderer Get(List<SpriteRenderer> pool, ref int i, Transform parent, Sprite sprite, int order)
        {
            if (i >= pool.Count)
            {
                var go = new GameObject("t");
                go.transform.SetParent(parent, false);
                var sr = go.AddComponent<SpriteRenderer>();
                sr.sprite = sprite;
                sr.sortingOrder = order;
                pool.Add(sr);
            }
            var s = pool[i++];
            if (!s.enabled) s.enabled = true;
            return s;
        }

        static void Trim(List<SpriteRenderer> pool, int used)
        {
            for (int i = used; i < pool.Count; i++)
                if (pool[i].enabled) pool[i].enabled = false;
        }
    }
}

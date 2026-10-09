using System;
using UnityEngine;

namespace NotFound
{
    /// <summary>
    /// Tiny CPU rasterizer used to draw every sprite at startup (no image assets needed).
    /// Shapes are inside-tests in pixel space (x right, y up); edges are anti-aliased with
    /// 3x3 supersampling.
    /// </summary>
    public sealed class Painter
    {
        public readonly int W, H;
        readonly Color[] px;

        public Painter(int w, int h, Color? bleed = null)
        {
            W = w;
            H = h;
            px = new Color[w * h];
            // Transparent pixels carry a colour so bilinear filtering doesn't create dark fringes.
            var c = bleed ?? Color.white;
            var fill = new Color(c.r, c.g, c.b, 0f);
            for (int i = 0; i < px.Length; i++) px[i] = fill;
        }

        public Painter Fill(Func<float, float, bool> inside, Color c, int ss = 3)
        {
            float inv = 1f / (ss * ss);
            for (int y = 0; y < H; y++)
                for (int x = 0; x < W; x++)
                {
                    int cnt = 0;
                    for (int sy = 0; sy < ss; sy++)
                        for (int sx = 0; sx < ss; sx++)
                            if (inside(x + (sx + 0.5f) / ss, y + (sy + 0.5f) / ss)) cnt++;
                    if (cnt > 0) Blend(y * W + x, c, c.a * cnt * inv);
                }
            return this;
        }

        /// <summary>Soft radial fill: alpha falls off from the centre (for shadows/glows).</summary>
        public Painter Soft(float cx, float cy, float rx, float ry, Color c)
        {
            for (int y = 0; y < H; y++)
                for (int x = 0; x < W; x++)
                {
                    float dx = (x + 0.5f - cx) / rx, dy = (y + 0.5f - cy) / ry;
                    float d = Mathf.Sqrt(dx * dx + dy * dy);
                    if (d >= 1f) continue;
                    float a = 1f - Mathf.SmoothStep(0f, 1f, d);
                    Blend(y * W + x, c, c.a * a);
                }
            return this;
        }

        void Blend(int i, Color c, float a)
        {
            var d = px[i];
            float oa = a + d.a * (1f - a);
            if (oa <= 0f) return;
            float k = d.a * (1f - a);
            px[i] = new Color((c.r * a + d.r * k) / oa, (c.g * a + d.g * k) / oa, (c.b * a + d.b * k) / oa, oa);
        }

        public Texture2D ToTexture()
        {
            var t = new Texture2D(W, H, TextureFormat.RGBA32, false)
            {
                wrapMode = TextureWrapMode.Clamp,
                filterMode = FilterMode.Bilinear,
            };
            t.SetPixels(px);
            t.Apply(false, true);
            return t;
        }

        public Sprite ToSprite(float ppu, Vector2? pivot = null, Vector4 border = default)
        {
            return Sprite.Create(ToTexture(), new Rect(0, 0, W, H), pivot ?? new Vector2(0.5f, 0.5f), ppu, 0,
                SpriteMeshType.FullRect, border);
        }

        // ------------------------------------------------------------- shapes

        public static Func<float, float, bool> Circle(float cx, float cy, float r) =>
            (x, y) => (x - cx) * (x - cx) + (y - cy) * (y - cy) < r * r;

        public static Func<float, float, bool> Ellipse(float cx, float cy, float rx, float ry) =>
            (x, y) => ((x - cx) / rx) * ((x - cx) / rx) + ((y - cy) / ry) * ((y - cy) / ry) < 1f;

        public static Func<float, float, bool> Ring(float cx, float cy, float r0, float r1) =>
            (x, y) =>
            {
                float d = (x - cx) * (x - cx) + (y - cy) * (y - cy);
                return d >= r0 * r0 && d < r1 * r1;
            };

        public static Func<float, float, bool> RoundRect(float x0, float y0, float x1, float y1, float r) =>
            (x, y) =>
            {
                if (x < x0 || x > x1 || y < y0 || y > y1) return false;
                float qx = Mathf.Max(Mathf.Max(x0 + r - x, x - (x1 - r)), 0f);
                float qy = Mathf.Max(Mathf.Max(y0 + r - y, y - (y1 - r)), 0f);
                return qx * qx + qy * qy <= r * r;
            };

        public static Func<float, float, bool> Rect(float x0, float y0, float x1, float y1) =>
            (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;

        public static Func<float, float, bool> Polygon(params Vector2[] pts) =>
            (x, y) =>
            {
                bool inside = false;
                for (int i = 0, j = pts.Length - 1; i < pts.Length; j = i++)
                {
                    if ((pts[i].y > y) != (pts[j].y > y) &&
                        x < (pts[j].x - pts[i].x) * (y - pts[i].y) / (pts[j].y - pts[i].y) + pts[i].x)
                        inside = !inside;
                }
                return inside;
            };

        /// <summary>Pac-Man: a circle with a mouth wedge facing +X.</summary>
        public static Func<float, float, bool> Pac(float cx, float cy, float r, float open) =>
            (x, y) =>
            {
                float dx = x - cx, dy = y - cy;
                if (dx * dx + dy * dy >= r * r) return false;
                return !(dx > 0 && Mathf.Abs(Mathf.Atan2(dy, dx)) < open);
            };

        /// <summary>Classic ghost: dome on top, straight sides and a scalloped hem.</summary>
        public static Func<float, float, bool> Ghost(float cx, float cy, float r) =>
            (x, y) =>
            {
                float dx = x - cx, dy = y - cy;
                if (dy >= 0) return dx * dx + dy * dy < r * r;
                if (Mathf.Abs(dx) >= r) return false;
                float k = (dx + r) / (2f * r) * 4f;
                float frac = k - Mathf.Floor(k);
                float hem = -r * 0.92f + r * 0.24f * (1f - Mathf.Sin(Mathf.PI * frac));
                return dy > hem;
            };

        public static Func<float, float, bool> Star(float cx, float cy, float ro, float ri)
        {
            var pts = new Vector2[10];
            for (int i = 0; i < 10; i++)
            {
                float a = Mathf.PI / 2f + i * Mathf.PI / 5f;
                float r = (i % 2 == 0) ? ro : ri;
                pts[i] = new Vector2(cx + Mathf.Cos(a) * r, cy + Mathf.Sin(a) * r);
            }
            return Polygon(pts);
        }

        public static Func<float, float, bool> Gear(float cx, float cy, float r, float hole, int teeth)
        {
            return (x, y) =>
            {
                float dx = x - cx, dy = y - cy;
                float d = Mathf.Sqrt(dx * dx + dy * dy);
                if (d < hole) return false;
                float a = Mathf.Atan2(dy, dx) * teeth / (2f * Mathf.PI);
                float f = a - Mathf.Floor(a);
                float rr = (f > 0.25f && f < 0.75f) ? r : r * 0.78f;
                return d < rr;
            };
        }

        public static Func<float, float, bool> Union(params Func<float, float, bool>[] shapes) =>
            (x, y) =>
            {
                foreach (var s in shapes) if (s(x, y)) return true;
                return false;
            };
    }
}

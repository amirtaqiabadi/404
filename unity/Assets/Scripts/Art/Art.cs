using System.Collections.Generic;
using UnityEngine;

namespace NotFound
{
    /// <summary>All sprites, generated procedurally once at startup.</summary>
    public static class Art
    {
        // world (1 unit = 1 cell)
        public static Sprite Block, WordBlock, Dot, Shadow, HousePin, HouseRing;
        public static Sprite[] PacFrames;
        public static readonly Dictionary<AgentKind, Sprite> GhostBodies = new Dictionary<AgentKind, Sprite>();

        // ui
        public static Sprite Rounded, Circle, Triangle, StarIcon, GearIcon, HouseIcon, Glow;
        public static Texture2D MenuGradient;

        static bool ready;

        public static void Init()
        {
            if (ready) return;
            ready = true;

            Block = MakeBlock(GameConfig.Block, GameConfig.BlockTop);
            WordBlock = MakeBlock(GameConfig.WordBlock, GameConfig.WordBlockTop);
            Dot = new Painter(64, 64, GameConfig.Ink)
                .Fill(Painter.Circle(32, 32, 3.2f), GameConfig.WithAlpha(GameConfig.Ink, 0.13f)).ToSprite(64);
            Shadow = new Painter(128, 64, Color.black).Soft(64, 32, 62, 30, new Color(0.12f, 0.12f, 0.3f, 0.35f)).ToSprite(128);

            PacFrames = new Sprite[8];
            var player = GameConfig.Roster[0].Color;
            for (int i = 0; i < PacFrames.Length; i++)
            {
                float open = (0.04f + 0.21f * i / (PacFrames.Length - 1)) * Mathf.PI;
                PacFrames[i] = new Painter(128, 128, player)
                    .Fill(Painter.Pac(64, 64, 58, open * 0.92f), new Color(0.08f, 0.12f, 0.24f, 0.55f))
                    .Fill(Painter.Pac(64, 64, 54, open), player)
                    .Fill(Painter.Ellipse(46, 86, 15, 9), new Color(1, 1, 1, 0.28f))
                    .Fill(Painter.Circle(70, 92, 7), GameConfig.Ink)
                    .Fill(Painter.Circle(72, 94, 2.4f), Color.white)
                    .ToSprite(128);
            }

            foreach (var a in GameConfig.Roster)
            {
                if (a.Kind == AgentKind.Player) continue;
                GhostBodies[a.Kind] = new Painter(128, 128, a.Color)
                    .Fill(Painter.Ghost(64, 62, 57), new Color(0.08f, 0.12f, 0.24f, 0.5f))
                    .Fill(Painter.Ghost(64, 62, 53), a.Color)
                    .Fill(Painter.Ellipse(44, 88, 13, 8), new Color(1, 1, 1, 0.3f))
                    .ToSprite(128);
            }

            HousePin = MakePin();
            HouseRing = new Painter(128, 128)
                .Fill(Painter.Ring(64, 64, 54, 62), Color.white).ToSprite(128);

            Rounded = new Painter(128, 128).Fill(Painter.RoundRect(0, 0, 128, 128, 48), Color.white)
                .ToSprite(100, null, new Vector4(56, 56, 56, 56));
            Circle = new Painter(128, 128).Fill(Painter.Circle(64, 64, 63), Color.white).ToSprite(100);
            Glow = new Painter(128, 128).Soft(64, 64, 64, 64, Color.white).ToSprite(100);
            Triangle = new Painter(128, 128)
                .Fill(Painter.Polygon(new Vector2(64, 112), new Vector2(112, 24), new Vector2(16, 24)), Color.white).ToSprite(100);
            StarIcon = new Painter(128, 128).Fill(Painter.Star(64, 60, 62, 27), Color.white).ToSprite(100);
            GearIcon = new Painter(128, 128).Fill(Painter.Gear(64, 64, 60, 20, 8), Color.white).ToSprite(100);
            var roofAndBody = Painter.Union(
                Painter.Polygon(new Vector2(64, 118), new Vector2(124, 64), new Vector2(4, 64)),
                Painter.Rect(22, 8, 106, 66));
            var door = Painter.Rect(52, 8, 76, 42);
            HouseIcon = new Painter(128, 128)
                .Fill((x, y) => roofAndBody(x, y) && !door(x, y), Color.white)
                .ToSprite(100);

            MenuGradient = MakeGradient(GameConfig.Hex("#6d28d9"), GameConfig.Hex("#2563eb"));
        }

        static Sprite MakeBlock(Color face, Color top)
        {
            // Chunky "3D" tile: dark lip at the bottom, face, lighter top half and a gloss line.
            return new Painter(64, 64, face)
                .Fill(Painter.RoundRect(2, 1, 62, 56, 11), GameConfig.Darken(face, 0.72f))
                .Fill(Painter.RoundRect(2, 7, 62, 63, 11), face)
                .Fill(Painter.RoundRect(2, 35, 62, 63, 11), top)
                .Fill(Painter.RoundRect(10, 53, 54, 58, 2.5f), new Color(1, 1, 1, 0.35f))
                .ToSprite(64);
        }

        static Sprite MakePin()
        {
            const int w = 200, h = 260;
            const float cx = 100, cy = 160, R = 84;
            var house = GameConfig.House;
            var p = new Painter(w, h, house);
            // white outline
            p.Fill(Painter.Circle(cx, cy, R + 9), Color.white);
            p.Fill(Painter.Polygon(new Vector2(cx - 0.62f * R, cy - 0.45f * R), new Vector2(cx + 0.62f * R, cy - 0.45f * R),
                new Vector2(cx, cy - 1.62f * R)), Color.white);
            // purple body
            p.Fill(Painter.Circle(cx, cy, R), house);
            p.Fill(Painter.Polygon(new Vector2(cx - 0.52f * R, cy - 0.5f * R), new Vector2(cx + 0.52f * R, cy - 0.5f * R),
                new Vector2(cx, cy - 1.5f * R)), house);
            p.Fill(Painter.Ellipse(cx - 30, cy + 40, 30, 16), new Color(1, 1, 1, 0.22f));
            // house icon
            float s = R, wi = s * 0.78f;
            p.Fill(Painter.Polygon(new Vector2(cx, cy + 0.46f * s), new Vector2(cx + 0.6f * wi, cy + 0.02f * s),
                new Vector2(cx - 0.6f * wi, cy + 0.02f * s)), Color.white);
            p.Fill(Painter.Rect(cx - 0.42f * wi, cy - 0.40f * s, cx + 0.42f * wi, cy + 0.03f * s), Color.white);
            p.Fill(Painter.Rect(cx - 0.12f * s, cy - 0.40f * s, cx + 0.12f * s, cy - 0.12f * s), house);
            float tipY = cy - 1.62f * R;
            return p.ToSprite(128, new Vector2(0.5f, tipY / h));
        }

        static Texture2D MakeGradient(Color top, Color bottom)
        {
            var t = new Texture2D(2, 256, TextureFormat.RGBA32, false) { wrapMode = TextureWrapMode.Clamp };
            for (int y = 0; y < 256; y++)
            {
                var c = Color.Lerp(bottom, top, y / 255f);
                t.SetPixel(0, y, c);
                t.SetPixel(1, y, c);
            }
            t.Apply();
            return t;
        }
    }
}

using System;
using System.Collections.Generic;
using UnityEngine;

namespace NotFound
{
    /// <summary>
    /// Infinite procedural city. Cells are integer coordinates with Y growing downward
    /// (same as the original canvas version); views flip Y when placing objects.
    /// The world is split into BxB blocks; most blocks stamp a pixel-font word made of
    /// "word" walls, surrounded by a small open plaza. Elsewhere, random pillars.
    /// </summary>
    public sealed class World
    {
        public const int B = 110, WMargin = 6, Plaza = 2;
        const double WordProb = 0.72, Density = 0.18;

        static readonly string[] Words = { "BAZDIDLY", "LISTINGS", "HOMES", "NOTFOUND", "RENT", "404" };

        sealed class WordDesc
        {
            public string Word;
            public int W, H, Lx, Ly;
        }

        public readonly int Seed;
        readonly Dictionary<long, WordDesc> cache = new Dictionary<long, WordDesc>();

        public World(int seed) { Seed = seed; }

        public double Hash(int x, int y, int salt)
        {
            unchecked
            {
                uint h = (uint)x * 0x27d4eb2du ^ (uint)(salt ^ Seed);
                h = (h ^ (uint)y) * 0x85ebca6bu;
                h ^= h >> 13;
                h *= 0xc2b2ae35u;
                h ^= h >> 16;
                return h / 4294967296.0;
            }
        }

        static int FloorDiv(int a, int b) => a >= 0 ? a / b : -((-a + b - 1) / b);
        static int WordWidth(string w) => w.Length * 5 + (w.Length - 1);

        WordDesc BlockWord(int bx, int by)
        {
            long k = ((long)bx << 32) | (uint)by;
            if (cache.TryGetValue(k, out var d)) return d;
            d = null;
            if (bx == 0 && by == 0)
            {
                const string word = "404";
                int w = WordWidth(word);
                d = new WordDesc { Word = word, W = w, H = 7, Lx = (B - w) / 2, Ly = (B - 7) / 2 };
            }
            else if (Hash(bx, by, 101) < WordProb)
            {
                string word = Words[Math.Min(Words.Length - 1, (int)(Hash(bx, by, 202) * Words.Length))];
                int w = WordWidth(word);
                int lx = WMargin + (int)Math.Floor(Hash(bx, by, 303) * Math.Max(1, B - w - 2 * WMargin));
                int ly = WMargin + (int)Math.Floor(Hash(bx, by, 404) * Math.Max(1, B - 7 - 2 * WMargin));
                d = new WordDesc { Word = word, W = w, H = 7, Lx = lx, Ly = ly };
            }
            cache[k] = d;
            return d;
        }

        /// <summary>Bounds of the "404" stamped in the origin block (spawn area).</summary>
        public RectInt HomeWord
        {
            get
            {
                var d = BlockWord(0, 0);
                return new RectInt(d.Lx, d.Ly, d.W, d.H);
            }
        }

        public static bool GlyphPixel(string word, int gx, int gy)
        {
            if (gx < 0 || gy < 0 || gy > 6) return false;
            int ci = gx / 6;
            if (ci >= word.Length) return false;
            int within = gx - ci * 6;
            if (within >= 5) return false;
            return PixelFont.Glyphs.TryGetValue(word[ci], out var g) && g[gy][within] == '1';
        }

        /// <summary>0 = outside any word area, 1 = word wall, 2 = plaza around a word.</summary>
        public int WordStateAt(int x, int y)
        {
            int bx = FloorDiv(x, B), by = FloorDiv(y, B);
            var d = BlockWord(bx, by);
            if (d == null) return 0;
            int lx = x - bx * B, ly = y - by * B;
            if (lx >= d.Lx - Plaza && lx < d.Lx + d.W + Plaza && ly >= d.Ly - Plaza && ly < d.Ly + d.H + Plaza)
            {
                int gx = lx - d.Lx, gy = ly - d.Ly;
                if (gx >= 0 && gx < d.W && gy >= 0 && gy < d.H && GlyphPixel(d.Word, gx, gy)) return 1;
                return 2;
            }
            return 0;
        }

        public bool IsPath(int x, int y)
        {
            int w = WordStateAt(x, y);
            if (w == 1) return false;
            if (w == 2) return true;
            return Hash(x, y, 7) >= Density;
        }

        public bool IsPath(Vector2Int c) => IsPath(c.x, c.y);
        public bool IsWord(int x, int y) => WordStateAt(x, y) == 1;
    }
}

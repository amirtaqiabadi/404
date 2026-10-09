using UnityEngine;
using UnityEngine.UI;

namespace NotFound
{
    /// <summary>Title screen shown over a live "attract mode" race running in the background.</summary>
    public sealed class MenuScreen
    {
        readonly RectTransform root;
        readonly Text stats;
        readonly RectTransform[] animated;

        public MenuScreen(RectTransform layer, GameController gc)
        {
            root = layer;

            var bg = UIKit.Rect("gradient", layer).Stretch().gameObject.AddComponent<RawImage>();
            bg.texture = Art.MenuGradient;
            bg.color = new Color(1, 1, 1, 0.84f);
            bg.raycastTarget = true; // block swipes reaching the game

            // soft decorative glows
            AddGlow(layer, new Vector2(0.15f, 0.8f), 700, 0.16f, 0f);
            AddGlow(layer, new Vector2(0.9f, 0.45f), 900, 0.12f, 1.5f);
            AddGlow(layer, new Vector2(0.3f, 0.12f), 600, 0.1f, 3f);

            var safe = UIRoot.SafeChild(layer);

            // top buttons
            var help = UIKit.IconButton(safe, null, GameConfig.Ink, 130, gc.ShowHelp);
            ((RectTransform)help.transform).Place(UIKit.TopLeft, new Vector2(36, -30), new Vector2(130, 130));
            UIKit.Label(help.transform.Find("face"), "?", 80, GameConfig.Purple).rectTransform.Stretch();
            var settings = UIKit.IconButton(safe, Art.GearIcon, GameConfig.Purple, 130, gc.ShowSettings);
            ((RectTransform)settings.transform).Place(UIKit.TopRight, new Vector2(-36, -30), new Vector2(130, 130));

            // pixel "404" logo built from the same tiles as the city words
            var logo = UIKit.Rect("logo", safe).Place(UIKit.Top, new Vector2(0, -230), new Vector2(17 * 44, 7 * 44));
            const string word = "404";
            const float px = 44f;
            for (int ci = 0; ci < word.Length; ci++)
            {
                var letter = UIKit.Rect("letter", logo);
                letter.anchorMin = letter.anchorMax = new Vector2(0, 1);
                letter.pivot = new Vector2(0, 1);
                letter.sizeDelta = new Vector2(5 * px, 7 * px);
                letter.anchoredPosition = new Vector2(ci * 6 * px, 0);
                var g = PixelFont.Glyphs[word[ci]];
                for (int y = 0; y < 7; y++)
                    for (int x = 0; x < 5; x++)
                    {
                        if (g[y][x] != '1') continue;
                        var img = UIKit.Img(letter, ci == 1 ? Art.Block : Art.WordBlock, Color.white, "px");
                        img.rectTransform.Place(new Vector2(0, 1), new Vector2(x * px, -y * px), new Vector2(px, px));
                    }
                var bob = letter.gameObject.AddComponent<Bob>();
                bob.Amp = 16f;
                bob.Speed = 2.6f;
                bob.Phase = ci * 0.9f;
            }

            var title = UIKit.Label(safe, "NOT FOUND", 120, Color.white).Toon(7f);
            title.rectTransform.Place(UIKit.Top, new Vector2(0, -590), new Vector2(1000, 140));

            var ribbon = UIKit.Rect("ribbon", safe).Place(UIKit.Top, new Vector2(0, -740), new Vector2(520, 96));
            UIKit.Img(ribbon, Art.Rounded, GameConfig.Darken(GameConfig.Yellow, 0.7f), "lip", 0.6f).rectTransform.Stretch(0, 8, 0, -8);
            UIKit.Img(ribbon, Art.Rounded, GameConfig.Yellow, "face", 0.6f).rectTransform.Stretch();
            UIKit.Label(ribbon, "CITY  RACE", 54, GameConfig.Darken(GameConfig.Gold, 0.45f)).rectTransform.Stretch();

            // cast of characters
            var cast = UIKit.Rect("cast", safe).Place(UIKit.Top, new Vector2(0, -900), new Vector2(7 * 120, 130));
            for (int i = 0; i < GameConfig.Roster.Length; i++)
            {
                var info = GameConfig.Roster[i];
                var cell = UIKit.Rect("c", cast).Place(new Vector2(0, 0.5f), new Vector2(i * 120 + 5, 0), new Vector2(110, 110));
                var sprite = info.Kind == AgentKind.Player ? Art.PacFrames[5] : Art.GhostBodies[info.Kind];
                UIKit.Img(cell, sprite, Color.white, "body").rectTransform.Stretch(-12, -12, -12, -12);
                if (info.Kind != AgentKind.Player)
                {
                    for (int e = -1; e <= 1; e += 2)
                    {
                        UIKit.Img(cell, Art.Circle, Color.white, "eye").rectTransform.Place(UIKit.Center, new Vector2(e * 23, 9), new Vector2(34, 34));
                        UIKit.Img(cell, Art.Circle, GameConfig.Ink, "pupil").rectTransform.Place(UIKit.Center, new Vector2(e * 23 + 4, 7), new Vector2(16, 16));
                    }
                }
                var bob = cell.gameObject.AddComponent<Bob>();
                bob.Amp = 8f;
                bob.Speed = 5f;
                bob.Phase = i * 0.7f;
            }

            // play buttons
            var play = UIKit.CandyButton(safe, "PLAY", GameConfig.Green, new Vector2(720, 210), gc.StartRace, 96);
            ((RectTransform)play.transform).Place(UIKit.Bottom, new Vector2(0, 560), new Vector2(720, 210));
            var sub = UIKit.Label(play.transform, "FIRST TO " + GameConfig.RaceGoal + " HOUSES WINS", 30, Color.white);
            sub.rectTransform.Place(UIKit.Bottom, new Vector2(0, -56), new Vector2(720, 40));
            play.gameObject.AddComponent<Breathe>();

            var endless = UIKit.CandyButton(safe, "ENDLESS", GameConfig.Blue, new Vector2(720, 150), gc.StartEndless, 64);
            ((RectTransform)endless.transform).Place(UIKit.Bottom, new Vector2(0, 340), new Vector2(720, 150));

            var statCard = UIKit.Rect("stats", safe).Place(UIKit.Bottom, new Vector2(0, 150), new Vector2(720, 120));
            UIKit.Img(statCard, Art.Rounded, new Color(1, 1, 1, 0.18f), "bg", 0.6f).rectTransform.Stretch();
            stats = UIKit.Label(statCard, "", 40, Color.white);
            stats.rectTransform.Stretch();

            var ver = UIKit.Label(safe, "v" + Application.version, 26, new Color(1, 1, 1, 0.55f));
            ver.rectTransform.Place(UIKit.Bottom, new Vector2(0, 40), new Vector2(400, 40));

            animated = new[] { logo, title.rectTransform, ribbon, cast, (RectTransform)play.transform, (RectTransform)endless.transform, statCard };
            root.gameObject.SetActive(false);
        }

        static void AddGlow(Transform parent, Vector2 anchor, float size, float alpha, float phase)
        {
            var g = UIKit.Img(parent, Art.Glow, new Color(1, 1, 1, alpha), "glow");
            g.rectTransform.Place(anchor, Vector2.zero, new Vector2(size, size));
            g.rectTransform.pivot = new Vector2(0.5f, 0.5f);
            var b = g.gameObject.AddComponent<Bob>();
            b.Amp = 40f;
            b.Speed = 0.6f;
            b.Phase = phase;
        }

        public void Show(bool on)
        {
            root.gameObject.SetActive(on);
            if (!on) return;
            stats.text = "WINS  " + Prefs.Wins + "     RACES  " + Prefs.Races + "     BEST  " + Prefs.BestEndless;
            for (int i = 0; i < animated.Length; i++) UIKit.PopIn(animated[i], 0.05f * i, 0.4f);
        }
    }

    /// <summary>Slow "breathing" scale to draw the eye to the main call-to-action.</summary>
    public sealed class Breathe : MonoBehaviour
    {
        void Update()
        {
            if (transform.localScale.x < 0.96f) return; // yield to pop-in and press tweens
            transform.localScale = Vector3.one * (1f + Mathf.Sin(Time.unscaledTime * 3.2f) * 0.035f);
        }
    }
}

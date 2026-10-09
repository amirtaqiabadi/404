using System;
using UnityEngine;
using UnityEngine.UI;

namespace NotFound
{
    /// <summary>Modal cards: pause, settings, how-to-play and race results.</summary>
    public sealed class Popups
    {
        readonly RectTransform layer;
        readonly GameController gc;
        RectTransform current;

        public bool IsOpen => current != null;

        public Popups(RectTransform layer, GameController gc)
        {
            this.layer = layer;
            this.gc = gc;
        }

        public void Close()
        {
            if (current == null) return;
            var c = current;
            current = null;
            var card = c.Find("Safe/card");
            var dim = c.GetComponent<Image>();
            Tween.Run(c, 0.16f, k =>
            {
                if (card != null) card.localScale = Vector3.one * Mathf.Lerp(1f, 0.85f, k);
                dim.color = new Color(0.05f, 0.03f, 0.15f, 0.6f * (1f - k));
            }, () => UnityEngine.Object.Destroy(c.gameObject));
        }

        /// <summary>Dimmed backdrop + white card with a coloured title ribbon.</summary>
        RectTransform Open(string title, Color ribbon, float height, out RectTransform body)
        {
            if (current != null) UnityEngine.Object.Destroy(current.gameObject);
            var root = UIKit.Rect("popup", layer).Stretch();
            var dim = root.gameObject.AddComponent<Image>();
            dim.color = new Color(0.05f, 0.03f, 0.15f, 0f);
            dim.raycastTarget = true;
            current = root;

            var safe = UIRoot.SafeChild(root);
            var card = UIKit.Rect("card", safe).Place(UIKit.Center, new Vector2(0, -20), new Vector2(900, height));
            var lip = UIKit.Img(card, Art.Rounded, new Color(0.78f, 0.8f, 0.9f), "lip", 1f);
            lip.rectTransform.Stretch(0, 14, 0, -14);
            lip.DropShadow(18, 0.3f);
            UIKit.Img(card, Art.Rounded, Color.white, "bg", 1f).rectTransform.Stretch();

            var rib = UIKit.Rect("ribbon", card).Place(UIKit.Top, new Vector2(0, 60), new Vector2(620, 140));
            UIKit.Img(rib, Art.Rounded, GameConfig.Darken(ribbon, 0.68f), "lip", 0.8f).rectTransform.Stretch(0, 12, 0, -12);
            UIKit.Img(rib, Art.Rounded, ribbon, "face", 0.8f).rectTransform.Stretch();
            UIKit.Img(rib, Art.Rounded, new Color(1, 1, 1, 0.25f), "gloss", 0.5f).rectTransform.Stretch(40, 14, 40, 76);
            UIKit.Label(rib, title, 72, Color.white).Toon(5f, GameConfig.Darken(ribbon, 0.45f)).rectTransform.Stretch(0, 0, 0, 6);

            body = UIKit.Rect("body", card).Stretch(50, 110, 50, 50);

            Tween.Run(root, 0.2f, k => dim.color = new Color(0.05f, 0.03f, 0.15f, 0.6f * k));
            UIKit.PopIn(card, 0f, 0.38f);
            Sfx.Play(Sound.Pop);
            return root;
        }

        static void Buttons(RectTransform body, float y, params (string label, Color color, Action action)[] items)
        {
            float w = items.Length == 1 ? 560 : 370;
            float gap = 30;
            float total = items.Length * w + (items.Length - 1) * gap;
            for (int i = 0; i < items.Length; i++)
            {
                var it = items[i];
                var b = UIKit.CandyButton(body, it.label, it.color, new Vector2(w, 150), it.action, 56);
                ((RectTransform)b.transform).Place(UIKit.Bottom, new Vector2(-total / 2 + w / 2 + i * (w + gap), y), new Vector2(w, 150));
            }
        }

        // ---------------------------------------------------------------- pause

        public void ShowPause()
        {
            Open("PAUSED", GameConfig.Blue, 900, out var body);
            var resume = UIKit.CandyButton(body, "RESUME", GameConfig.Green, new Vector2(620, 170), gc.Resume, 72);
            ((RectTransform)resume.transform).Place(UIKit.Top, new Vector2(0, -60), new Vector2(620, 170));
            var restart = UIKit.CandyButton(body, "RESTART", GameConfig.Yellow, new Vector2(620, 150), gc.Restart, 60);
            ((RectTransform)restart.transform).Place(UIKit.Top, new Vector2(0, -270), new Vector2(620, 150));
            var home = UIKit.CandyButton(body, "HOME", GameConfig.Red, new Vector2(620, 150), gc.GoHome, 60);
            ((RectTransform)home.transform).Place(UIKit.Top, new Vector2(0, -460), new Vector2(620, 150));
        }

        // ---------------------------------------------------------------- settings

        public void ShowSettings()
        {
            Open("SETTINGS", GameConfig.Purple, 860, out var body);
            SettingRow(body, 0, "Sound", Prefs.Sound, v => Prefs.Sound = v);
            SettingRow(body, 1, "Vibration", Prefs.Vibration, v => { Prefs.Vibration = v; if (v) Haptics.Buzz(); });
            SettingRow(body, 2, "On-screen D-pad", Prefs.DPad, v => { Prefs.DPad = v; gc.OnDPadSettingChanged(); });
            Buttons(body, 0, ("OK", GameConfig.Green, gc.ClosePopup));
        }

        static void SettingRow(RectTransform body, int i, string label, bool value, Action<bool> changed)
        {
            var row = UIKit.Rect("row", body).Place(UIKit.Top, new Vector2(0, -30 - i * 150), new Vector2(800, 130));
            UIKit.Img(row, Art.Rounded, new Color(0.93f, 0.95f, 0.99f), "bg", 0.6f).rectTransform.Stretch();
            var t = UIKit.Label(row, label, 50, GameConfig.Ink, TextAnchor.MiddleLeft);
            t.rectTransform.Stretch(40, 0, 220, 0);
            var holder = UIKit.Rect("sw", row).Place(new Vector2(1, 0.5f), new Vector2(-30, 0), new Vector2(170, 90));
            UIKit.Switch(holder, value, changed);
        }

        // ---------------------------------------------------------------- help

        public void ShowHelp()
        {
            Open("HOW TO PLAY", GameConfig.Yellow, 1180, out var body);
            string[] lines =
            {
                "Race six pathfinding bots to the purple house!",
                "Swipe anywhere (or use the arrows) to steer.",
                "The city only moves when YOU move.",
                "Grab " + GameConfig.RaceGoal + " houses first to win the race.",
                "Off-screen? Follow the purple arrow.",
            };
            for (int i = 0; i < lines.Length; i++)
            {
                var row = UIKit.Rect("line", body).Place(UIKit.Top, new Vector2(0, -20 - i * 150), new Vector2(800, 130));
                var badge = UIKit.Img(row, Art.Circle, GameConfig.Roster[i + 1].Color, "n");
                badge.rectTransform.Place(new Vector2(0, 0.5f), Vector2.zero, new Vector2(90, 90));
                UIKit.Label(badge.transform, (i + 1).ToString(), 50, Color.white).rectTransform.Stretch();
                var t = UIKit.Label(row, lines[i], 40, GameConfig.Ink, TextAnchor.MiddleLeft, FontStyle.Normal);
                t.horizontalOverflow = HorizontalWrapMode.Wrap;
                t.rectTransform.Stretch(120, 0, 0, 0);
            }
            Buttons(body, 0, ("GOT IT!", GameConfig.Green, gc.ClosePopup));
        }

        // ---------------------------------------------------------------- results

        public void ShowResults(GameSession s)
        {
            int rank = s.RankOf(s.Player);
            bool won = s.Winner == s.Player;
            string title = won ? "VICTORY!" : rank + Ordinal(rank) + " PLACE";
            Open(title, won ? GameConfig.Gold : GameConfig.Blue, 1300, out var body);

            int starsOn = won ? 3 : rank <= 3 ? 4 - rank : 0;
            var starRow = UIKit.Rect("stars", body).Place(UIKit.Top, new Vector2(0, -10), new Vector2(600, 200));
            for (int i = 0; i < 3; i++)
            {
                float size = i == 1 ? 190 : 150;
                var star = UIKit.Img(starRow, Art.StarIcon, i < starsOn ? GameConfig.Yellow : new Color(0.85f, 0.87f, 0.92f), "star");
                star.rectTransform.Place(UIKit.Center, new Vector2((i - 1) * 190, i == 1 ? 20 : -10), new Vector2(size, size));
                star.DropShadow(8, 0.2f);
                if (i < starsOn) UIKit.PopIn(star.rectTransform, 0.25f + i * 0.18f, 0.45f);
            }

            var msg = won ? "You beat every algorithm!" : (s.Winner != null ? s.Winner.Info.Name + " got there first." : "");
            UIKit.Label(body, msg, 44, new Color(0.35f, 0.4f, 0.52f), TextAnchor.MiddleCenter, FontStyle.Normal)
                .rectTransform.Place(UIKit.Top, new Vector2(0, -230), new Vector2(800, 60));

            var list = UIKit.Rect("list", body).Place(UIKit.Top, new Vector2(0, -310), new Vector2(760, 7 * 70));
            var st = s.Standings();
            for (int i = 0; i < st.Count; i++)
            {
                var e = st[i];
                var row = UIKit.Rect("row", list).Place(UIKit.Top, new Vector2(0, -i * 70), new Vector2(760, 62));
                if (e.IsPlayer) UIKit.Img(row, Art.Rounded, new Color(0.15f, 0.39f, 0.92f, 0.14f), "bg", 0.4f).rectTransform.Stretch();
                UIKit.Label(row, s.RankOf(e).ToString(), 38, new Color(0.45f, 0.5f, 0.6f))
                    .rectTransform.Place(new Vector2(0, 0.5f), new Vector2(10, 0), new Vector2(60, 62));
                UIKit.Img(row, Art.Circle, e.Info.Color, "dot").rectTransform.Place(new Vector2(0, 0.5f), new Vector2(90, 0), new Vector2(36, 36));
                UIKit.Label(row, e.Info.Name, 40, GameConfig.Ink, TextAnchor.MiddleLeft, e.IsPlayer ? FontStyle.Bold : FontStyle.Normal)
                    .rectTransform.Place(new Vector2(0, 0.5f), new Vector2(150, 0), new Vector2(400, 62));
                UIKit.Label(row, e.Score.ToString(), 42, GameConfig.Ink, TextAnchor.MiddleRight)
                    .rectTransform.Place(new Vector2(1, 0.5f), new Vector2(-20, 0), new Vector2(120, 62));
            }

            Buttons(body, 0, ("HOME", GameConfig.Blue, gc.GoHome), ("AGAIN", GameConfig.Green, gc.Restart));
        }

        static string Ordinal(int n)
        {
            if (n % 100 >= 11 && n % 100 <= 13) return "TH";
            switch (n % 10)
            {
                case 1: return "ST";
                case 2: return "ND";
                case 3: return "RD";
                default: return "TH";
            }
        }
    }
}

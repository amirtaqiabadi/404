using System.Collections.Generic;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;

namespace NotFound
{
    /// <summary>In-game HUD: pause, score pill, live ranking, off-screen house arrow, D-pad, toasts.</summary>
    public sealed class Hud
    {
        readonly GameController gc;
        readonly RectTransform root, safe;
        readonly Text pillText;
        readonly RectTransform pill;
        readonly List<Row> rows = new List<Row>();
        readonly RectTransform indicator, indicatorArrow;
        readonly Text indicatorDist;
        readonly RectTransform dpad;
        readonly Text hint;
        readonly Text toast;
        Coroutine toastCo;
        int lastPlayerScore = -1;

        sealed class Row
        {
            public Image Bg, Dot;
            public Text Rank, Name, Score;
        }

        public Hud(RectTransform layer, GameController gc)
        {
            this.gc = gc;
            root = layer;
            safe = UIRoot.SafeChild(layer);

            // pause button
            var pause = UIKit.IconButton(safe, null, GameConfig.Ink, 130, gc.Pause);
            ((RectTransform)pause.transform).Place(UIKit.TopLeft, new Vector2(36, -30), new Vector2(130, 130));
            var face = pause.transform.Find("face");
            for (int i = 0; i < 2; i++)
            {
                var bar = UIKit.Img(face, Art.Rounded, GameConfig.Ink, "bar", 0.15f);
                bar.rectTransform.Place(UIKit.Center, new Vector2(i == 0 ? -17 : 17, 0), new Vector2(22, 58));
            }

            // score pill
            pill = UIKit.Rect("pill", safe).Place(UIKit.Top, new Vector2(-20, -38), new Vector2(330, 116));
            var pillLip = UIKit.Img(pill, Art.Rounded, new Color(0.75f, 0.78f, 0.88f), "lip", 0.7f);
            pillLip.rectTransform.Stretch(0, 8, 0, -8);
            pillLip.DropShadow(8, 0.15f);
            UIKit.Img(pill, Art.Rounded, Color.white, "bg", 0.7f).rectTransform.Stretch();
            var badge = UIKit.Img(pill, Art.Circle, GameConfig.House, "badge");
            badge.rectTransform.Place(new Vector2(0, 0.5f), new Vector2(-14, 0), new Vector2(136, 136));
            badge.DropShadow(6, 0.25f);
            UIKit.Img(badge.transform, Art.HouseIcon, Color.white, "icon").rectTransform.Stretch(32, 30, 32, 34);
            pillText = UIKit.Label(pill, "0", 62, GameConfig.Ink);
            pillText.rectTransform.Stretch(120, 0, 10, 0);

            // ranking card
            var card = UIKit.Rect("ranking", safe).Place(UIKit.TopRight, new Vector2(-28, -30), new Vector2(300, 66 + 7 * 52));
            UIKit.Img(card, Art.Rounded, new Color(1, 1, 1, 0.82f), "bg", 0.55f).DropShadow(8, 0.15f).rectTransform.Stretch();
            var hdr = UIKit.Label(card, "RANKING", 30, new Color(0.28f, 0.33f, 0.45f));
            hdr.rectTransform.Place(UIKit.Top, new Vector2(0, -12), new Vector2(280, 44));
            for (int i = 0; i < GameConfig.Roster.Length; i++)
            {
                var rt = UIKit.Rect("row", card).Place(UIKit.Top, new Vector2(0, -58 - i * 52), new Vector2(284, 50));
                var row = new Row
                {
                    Bg = UIKit.Img(rt, Art.Rounded, new Color(0.15f, 0.39f, 0.92f, 0.14f), "bg", 0.3f),
                };
                row.Bg.rectTransform.Stretch();
                row.Rank = UIKit.Label(rt, "1", 26, new Color(0.45f, 0.5f, 0.6f));
                row.Rank.rectTransform.Place(new Vector2(0, 0.5f), new Vector2(6, 0), new Vector2(34, 50));
                row.Dot = UIKit.Img(rt, Art.Circle, Color.white, "dot");
                row.Dot.rectTransform.Place(new Vector2(0, 0.5f), new Vector2(44, 0), new Vector2(26, 26));
                row.Name = UIKit.Label(rt, "", 30, GameConfig.Ink, TextAnchor.MiddleLeft);
                row.Name.rectTransform.Place(new Vector2(0, 0.5f), new Vector2(82, 0), new Vector2(150, 50));
                row.Score = UIKit.Label(rt, "0", 32, GameConfig.Ink, TextAnchor.MiddleRight);
                row.Score.rectTransform.Place(new Vector2(1, 0.5f), new Vector2(-12, 0), new Vector2(70, 50));
                rows.Add(row);
            }

            // off-screen house indicator (lives in the full-screen layer so it can hug the edges)
            indicator = UIKit.Rect("indicator", root);
            indicator.anchorMin = indicator.anchorMax = UIKit.Center;
            indicator.sizeDelta = new Vector2(110, 110);
            indicatorArrow = UIKit.Img(indicator, Art.Triangle, GameConfig.House, "arrow").rectTransform;
            indicatorArrow.sizeDelta = new Vector2(46, 40);
            var disc = UIKit.Img(indicator, Art.Circle, GameConfig.House, "ring");
            disc.rectTransform.sizeDelta = new Vector2(100, 100);
            disc.DropShadow(6, 0.25f);
            UIKit.Img(indicator, Art.Circle, Color.white, "disc").rectTransform.sizeDelta = new Vector2(82, 82);
            UIKit.Img(indicator, Art.HouseIcon, GameConfig.House, "icon").rectTransform.sizeDelta = new Vector2(48, 48);
            indicatorDist = UIKit.Label(indicator, "", 30, Color.white).Toon(3f, GameConfig.Darken(GameConfig.House, 0.6f));
            indicatorDist.rectTransform.Place(UIKit.Center, new Vector2(0, -78), new Vector2(160, 40));

            // D-pad
            dpad = UIKit.Rect("dpad", safe).Place(UIKit.BottomLeft, new Vector2(40, 60), new Vector2(430, 430));
            UIKit.Img(dpad, Art.Circle, new Color(1, 1, 1, 0.28f), "base").rectTransform.Stretch();
            AddPadButton(new Vector2(0, 140), 0f, Vector2Int.down);    // screen up = cell y - 1
            AddPadButton(new Vector2(0, -140), 180f, Vector2Int.up);
            AddPadButton(new Vector2(-140, 0), 90f, Vector2Int.left);
            AddPadButton(new Vector2(140, 0), -90f, Vector2Int.right);

            hint = UIKit.Label(safe, "SWIPE TO MOVE", 54, Color.white).Toon(4f);
            hint.rectTransform.Place(UIKit.Bottom, new Vector2(0, 520), new Vector2(900, 80));
            hint.gameObject.AddComponent<Bob>().Amp = 10f;

            toast = UIKit.Label(safe, "", 64, Color.white).Toon(5f);
            toast.rectTransform.Place(UIKit.Top, new Vector2(0, -470), new Vector2(1000, 100));
            toast.gameObject.SetActive(false);

            Show(false);
        }

        void AddPadButton(Vector2 pos, float rot, Vector2Int dir)
        {
            var rt = UIKit.Rect("pad", dpad).Place(UIKit.Center, pos, new Vector2(150, 150));
            var bg = UIKit.Img(rt, Art.Circle, new Color(1, 1, 1, 0.85f), "bg");
            bg.rectTransform.Stretch();
            bg.raycastTarget = true;
            bg.DropShadow(6, 0.2f);
            var arrow = UIKit.Img(rt, Art.Triangle, GameConfig.Ink, "arrow");
            arrow.rectTransform.sizeDelta = new Vector2(60, 60);
            arrow.rectTransform.localRotation = Quaternion.Euler(0, 0, rot);
            var b = rt.gameObject.AddComponent<PadButton>();
            b.Dir = dir;
            b.Bg = bg;
            b.Controller = gc;
        }

        public void Show(bool on) => root.gameObject.SetActive(on);

        public void Reset(GameSession s)
        {
            Show(true);
            dpad.gameObject.SetActive(Prefs.DPad);
            hint.gameObject.SetActive(true);
            hint.text = Prefs.DPad ? "SWIPE OR TAP ARROWS" : "SWIPE TO MOVE";
            toast.gameObject.SetActive(false);
            lastPlayerScore = -1;
            Refresh(s);
        }

        public void SetDPadVisible(bool on) => dpad.gameObject.SetActive(on);

        public void HideHint()
        {
            if (hint.gameObject.activeSelf) hint.gameObject.SetActive(false);
        }

        public void Refresh(GameSession s)
        {
            var p = s.Player;
            pillText.text = s.Goal > 0 ? p.Score + " / " + s.Goal : p.Score.ToString();
            if (lastPlayerScore >= 0 && p.Score != lastPlayerScore) UIKit.PopIn(pill, 0f, 0.3f);
            lastPlayerScore = p.Score;

            var st = s.Standings();
            for (int i = 0; i < rows.Count && i < st.Count; i++)
            {
                var e = st[i];
                var r = rows[i];
                r.Rank.text = s.RankOf(e).ToString();
                r.Dot.color = e.Info.Color;
                r.Name.text = e.Info.Name;
                r.Score.text = e.Score.ToString();
                r.Bg.enabled = e.IsPlayer;
                r.Name.fontStyle = e.IsPlayer ? FontStyle.Bold : FontStyle.Normal;
            }
        }

        public void UpdateIndicator(Camera cam, Vector3 houseWorld, int dist)
        {
            var sp = cam.WorldToScreenPoint(houseWorld + new Vector3(0, 0.7f, 0));
            var sa = Screen.safeArea;
            float m = 90f * Mathf.Min(Screen.width, Screen.height) / 1080f;
            var inner = new Rect(sa.xMin + m, sa.yMin + m * 1.2f, sa.width - 2 * m, sa.height - 2 * m - m * 2.4f);
            if (inner.Contains(sp))
            {
                if (indicator.gameObject.activeSelf) indicator.gameObject.SetActive(false);
                return;
            }
            if (!indicator.gameObject.activeSelf) indicator.gameObject.SetActive(true);

            var c = inner.center;
            var d = (Vector2)sp - c;
            float sx = d.x != 0 ? (inner.width / 2f) / Mathf.Abs(d.x) : float.MaxValue;
            float sy = d.y != 0 ? (inner.height / 2f) / Mathf.Abs(d.y) : float.MaxValue;
            var edge = c + d * Mathf.Min(sx, sy);

            RectTransformUtility.ScreenPointToLocalPointInRectangle(root, edge, null, out var local);
            indicator.anchoredPosition = local;
            float ang = Mathf.Atan2(d.y, d.x) * Mathf.Rad2Deg;
            indicatorArrow.localRotation = Quaternion.Euler(0, 0, ang - 90f);
            indicatorArrow.anchoredPosition = new Vector2(Mathf.Cos(ang * Mathf.Deg2Rad), Mathf.Sin(ang * Mathf.Deg2Rad)) * 68f;
            float pulse = 1f + Mathf.Sin(Time.unscaledTime * 6f) * 0.05f;
            indicator.localScale = Vector3.one * pulse;
            indicatorDist.text = dist + "m";
        }

        public void HideIndicator() => indicator.gameObject.SetActive(false);

        public void Toast(string text, Color color, bool big)
        {
            toast.text = text;
            toast.color = color;
            toast.fontSize = big ? 96 : 60;
            toast.gameObject.SetActive(true);
            var rt = toast.rectTransform;
            Tween.Stop(toastCo);
            toastCo = Tween.Run(toast, 1.3f, k =>
            {
                float s = k < 0.25f ? Tween.OutBack(k / 0.25f) : 1f;
                rt.localScale = Vector3.one * s;
                rt.anchoredPosition = new Vector2(0, -470 + k * 40f);
                var c = toast.color;
                c.a = k < 0.7f ? 1f : 1f - (k - 0.7f) / 0.3f;
                toast.color = c;
            }, () => toast.gameObject.SetActive(false));
        }

        /// <summary>"+1" that floats up from a world position.</summary>
        public void FloatText(Camera cam, Vector3 world, string text, Color color)
        {
            var t = UIKit.Label(root, text, 72, color).Toon(5f);
            var rt = t.rectTransform;
            rt.anchorMin = rt.anchorMax = UIKit.Center;
            rt.sizeDelta = new Vector2(300, 100);
            RectTransformUtility.ScreenPointToLocalPointInRectangle(root, cam.WorldToScreenPoint(world), null, out var local);
            Tween.Run(t, 0.9f, k =>
            {
                rt.anchoredPosition = local + new Vector2(0, 60 + Tween.OutCubic(k) * 160f);
                rt.localScale = Vector3.one * (k < 0.2f ? Tween.OutBack(k / 0.2f) : 1f);
                var c = t.color;
                c.a = 1f - Tween.InCubic(k);
                t.color = c;
            }, () => Object.Destroy(t.gameObject));
        }
    }

    /// <summary>D-pad arrow: reacts on press (not release) for snappy controls.</summary>
    public sealed class PadButton : MonoBehaviour, IPointerDownHandler, IPointerUpHandler
    {
        public Vector2Int Dir;
        public Image Bg;
        public GameController Controller;

        public void OnPointerDown(PointerEventData e)
        {
            Controller.SetWant(Dir);
            Bg.color = GameConfig.Blue;
            transform.localScale = Vector3.one * 0.92f;
        }

        public void OnPointerUp(PointerEventData e)
        {
            Bg.color = new Color(1, 1, 1, 0.85f);
            transform.localScale = Vector3.one;
        }
    }
}

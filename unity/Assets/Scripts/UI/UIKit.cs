using System;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;

namespace NotFound
{
    /// <summary>Helpers that build casual-mobile-game style uGUI widgets from code.</summary>
    public static class UIKit
    {
        static Font font;

        public static Font Font
        {
            get
            {
                if (font != null) return font;
                try { font = Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf"); } catch { /* older Unity */ }
                if (font == null)
                {
                    try { font = Resources.GetBuiltinResource<Font>("Arial.ttf"); } catch { /* ignore */ }
                }
                return font;
            }
        }

        // ------------------------------------------------------------ layout

        public static RectTransform Rect(string name, Transform parent)
        {
            var go = new GameObject(name, typeof(RectTransform));
            go.layer = 5; // UI
            var rt = (RectTransform)go.transform;
            rt.SetParent(parent, false);
            return rt;
        }

        public static RectTransform Stretch(this RectTransform rt, float l = 0, float t = 0, float r = 0, float b = 0)
        {
            rt.anchorMin = Vector2.zero;
            rt.anchorMax = Vector2.one;
            rt.offsetMin = new Vector2(l, b);
            rt.offsetMax = new Vector2(-r, -t);
            return rt;
        }

        /// <summary>Anchor + pivot at the same normalized point, then offset and size.</summary>
        public static RectTransform Place(this RectTransform rt, Vector2 anchor, Vector2 pos, Vector2 size)
        {
            rt.anchorMin = rt.anchorMax = anchor;
            rt.pivot = anchor;
            rt.anchoredPosition = pos;
            rt.sizeDelta = size;
            return rt;
        }

        public static readonly Vector2 TopLeft = new Vector2(0, 1), Top = new Vector2(0.5f, 1), TopRight = new Vector2(1, 1);
        public static readonly Vector2 Center = new Vector2(0.5f, 0.5f), Bottom = new Vector2(0.5f, 0), BottomLeft = new Vector2(0, 0);

        // ------------------------------------------------------------ graphics

        public static Image Img(Transform parent, Sprite sprite, Color color, string name = "img", float cornerScale = 1f)
        {
            var rt = Rect(name, parent);
            var img = rt.gameObject.AddComponent<Image>();
            img.sprite = sprite;
            img.color = color;
            img.raycastTarget = false;
            if (sprite == Art.Rounded)
            {
                img.type = Image.Type.Sliced;
                img.pixelsPerUnitMultiplier = 1f / Mathf.Max(0.05f, cornerScale);
            }
            return img;
        }

        public static Text Label(Transform parent, string text, int size, Color color, TextAnchor align = TextAnchor.MiddleCenter,
            FontStyle style = FontStyle.Bold)
        {
            var rt = Rect("label", parent);
            var t = rt.gameObject.AddComponent<Text>();
            t.font = Font;
            t.text = text;
            t.fontSize = size;
            t.fontStyle = style;
            t.color = color;
            t.alignment = align;
            t.horizontalOverflow = HorizontalWrapMode.Overflow;
            t.verticalOverflow = VerticalWrapMode.Overflow;
            t.raycastTarget = false;
            return t;
        }

        /// <summary>Thick dark outline + drop shadow: the "cartoon" title look.</summary>
        public static Text Toon(this Text t, float outline = 5f, Color? color = null)
        {
            var o = t.gameObject.AddComponent<Outline>();
            o.effectColor = color ?? new Color(0.12f, 0.08f, 0.3f, 0.85f);
            o.effectDistance = new Vector2(outline, -outline);
            var s = t.gameObject.AddComponent<Shadow>();
            s.effectColor = new Color(0.1f, 0.05f, 0.25f, 0.5f);
            s.effectDistance = new Vector2(0, -outline * 1.6f);
            return t;
        }

        public static T DropShadow<T>(this T g, float dist = 10f, float alpha = 0.25f) where T : Graphic
        {
            var s = g.gameObject.AddComponent<Shadow>();
            s.effectColor = new Color(0.08f, 0.05f, 0.25f, alpha);
            s.effectDistance = new Vector2(0, -dist);
            return g;
        }

        // ------------------------------------------------------------ widgets

        /// <summary>Glossy "candy" button: dark lip, coloured face, gloss stripe, outlined label.</summary>
        public static Button CandyButton(Transform parent, string label, Color face, Vector2 size, Action onClick, int fontSize = 64)
        {
            var root = Rect("btn_" + label, parent);
            root.sizeDelta = size;
            float lip = Mathf.Clamp(size.y * 0.09f, 8f, 18f);
            float corner = Mathf.Min(1f, size.y / 160f);

            var shadow = Img(root, Art.Rounded, new Color(0.08f, 0.05f, 0.25f, 0.25f), "shadow", corner);
            shadow.rectTransform.Stretch(0, lip * 1.6f, 0, -lip * 0.9f);

            var lipImg = Img(root, Art.Rounded, GameConfig.Darken(face, 0.68f), "lip", corner);
            lipImg.rectTransform.Stretch();

            var faceImg = Img(root, Art.Rounded, face, "face", corner);
            faceImg.rectTransform.Stretch(0, 0, 0, lip);
            faceImg.raycastTarget = true;

            var gloss = Img(faceImg.transform, Art.Rounded, new Color(1, 1, 1, 0.28f), "gloss", corner * 0.6f);
            gloss.rectTransform.anchorMin = new Vector2(0, 0.55f);
            gloss.rectTransform.anchorMax = new Vector2(1, 1);
            gloss.rectTransform.offsetMin = new Vector2(size.y * 0.12f, 0);
            gloss.rectTransform.offsetMax = new Vector2(-size.y * 0.12f, -size.y * 0.07f);

            if (!string.IsNullOrEmpty(label))
            {
                var t = Label(faceImg.transform, label, fontSize, Color.white).Toon(Mathf.Max(2f, fontSize / 18f), GameConfig.Darken(face, 0.45f));
                t.rectTransform.Stretch(0, 0, 0, 4);
            }

            var btn = root.gameObject.AddComponent<Button>();
            btn.targetGraphic = faceImg;
            btn.transition = Selectable.Transition.None;
            btn.onClick.AddListener(() =>
            {
                Sfx.Play(Sound.Click);
                onClick?.Invoke();
            });
            root.gameObject.AddComponent<PressScale>();
            return btn;
        }

        /// <summary>Round icon button (white disc with coloured icon).</summary>
        public static Button IconButton(Transform parent, Sprite icon, Color iconColor, float size, Action onClick, Color? bg = null)
        {
            var root = Rect("icon_btn", parent);
            root.sizeDelta = new Vector2(size, size);
            var back = bg ?? Color.white;
            var lip = Img(root, Art.Rounded, GameConfig.Darken(back, 0.78f), "lip", size / 280f);
            lip.rectTransform.Stretch(0, 8, 0, -8);
            lip.DropShadow(8, 0.18f);
            var face = Img(root, Art.Rounded, back, "face", size / 280f);
            face.rectTransform.Stretch();
            face.raycastTarget = true;
            if (icon != null)
            {
                var ic = Img(face.transform, icon, iconColor, "icon");
                ic.rectTransform.Stretch(size * 0.24f, size * 0.24f, size * 0.24f, size * 0.24f);
            }
            var btn = root.gameObject.AddComponent<Button>();
            btn.targetGraphic = face;
            btn.transition = Selectable.Transition.None;
            btn.onClick.AddListener(() => { Sfx.Play(Sound.Click); onClick?.Invoke(); });
            root.gameObject.AddComponent<PressScale>();
            return btn;
        }

        /// <summary>Two-state pill switch.</summary>
        public static void Switch(Transform parent, bool initial, Action<bool> changed)
        {
            var root = Rect("switch", parent);
            root.sizeDelta = new Vector2(170, 90);
            var track = Img(root, Art.Rounded, Color.gray, "track", 0.6f);
            track.rectTransform.Stretch();
            track.raycastTarget = true;
            var knob = Img(root, Art.Circle, Color.white, "knob");
            knob.rectTransform.sizeDelta = new Vector2(74, 74);
            knob.DropShadow(4, 0.25f);
            bool on = initial;

            void Apply(bool animate)
            {
                track.color = on ? GameConfig.Green : new Color(0.75f, 0.78f, 0.85f);
                var target = new Vector2(on ? 40 : -40, 0);
                if (!animate) { knob.rectTransform.anchoredPosition = target; return; }
                var from = knob.rectTransform.anchoredPosition;
                Tween.Run(knob, 0.18f, k => knob.rectTransform.anchoredPosition = Vector2.Lerp(from, target, Tween.OutCubic(k)));
            }

            Apply(false);
            var btn = root.gameObject.AddComponent<Button>();
            btn.targetGraphic = track;
            btn.transition = Selectable.Transition.None;
            btn.onClick.AddListener(() =>
            {
                on = !on;
                Apply(true);
                Sfx.Play(Sound.Click);
                changed?.Invoke(on);
            });
        }

        public static void PopIn(RectTransform rt, float delay = 0f, float dur = 0.35f)
        {
            rt.localScale = Vector3.zero;
            Tween.Run(rt, dur, k => rt.localScale = Vector3.one * Tween.OutBack(k), null, delay);
        }
    }

    /// <summary>Squash on press, spring back on release — the standard mobile button feel.</summary>
    public sealed class PressScale : MonoBehaviour, IPointerDownHandler, IPointerUpHandler, IPointerExitHandler
    {
        Coroutine running;
        bool down;

        public void OnPointerDown(PointerEventData e) { down = true; To(0.92f, 0.08f); }
        public void OnPointerUp(PointerEventData e) { if (down) { down = false; To(1f, 0.22f, true); } }
        public void OnPointerExit(PointerEventData e) { if (down) { down = false; To(1f, 0.15f); } }

        void To(float target, float dur, bool bounce = false)
        {
            Tween.Stop(running);
            var from = transform.localScale.x;
            running = Tween.Run(this, dur, k =>
            {
                float e = bounce ? Tween.OutBack(k) : Tween.OutCubic(k);
                transform.localScale = Vector3.one * Mathf.LerpUnclamped(from, target, e);
            });
        }
    }

    /// <summary>Keeps children inside the device safe area (notches, home indicator).</summary>
    public sealed class SafeArea : MonoBehaviour
    {
        Rect last;
        Vector2Int lastRes;

        void Update()
        {
            var sa = Screen.safeArea;
            var res = new Vector2Int(Screen.width, Screen.height);
            if (sa == last && res == lastRes) return;
            last = sa;
            lastRes = res;
            if (Screen.width <= 0 || Screen.height <= 0) return;
            var rt = (RectTransform)transform;
            rt.anchorMin = new Vector2(sa.xMin / Screen.width, sa.yMin / Screen.height);
            rt.anchorMax = new Vector2(sa.xMax / Screen.width, sa.yMax / Screen.height);
            rt.offsetMin = rt.offsetMax = Vector2.zero;
        }
    }

    /// <summary>Portrait: match width (1080 wide). Landscape (editor/desktop): match height.</summary>
    public sealed class AdaptiveScaler : MonoBehaviour
    {
        CanvasScaler scaler;

        void Awake() { scaler = GetComponent<CanvasScaler>(); }

        void Update()
        {
            scaler.matchWidthOrHeight = Screen.width > Screen.height ? 1f : 0f;
        }
    }

    /// <summary>Gentle idle bob for logo letters and highlights.</summary>
    public sealed class Bob : MonoBehaviour
    {
        public float Amp = 14f, Speed = 3f, Phase;
        Vector2 basePos;
        RectTransform rt;

        void Start()
        {
            rt = (RectTransform)transform;
            basePos = rt.anchoredPosition;
        }

        void Update()
        {
            rt.anchoredPosition = basePos + new Vector2(0, Mathf.Sin(Time.unscaledTime * Speed + Phase) * Amp);
        }
    }
}

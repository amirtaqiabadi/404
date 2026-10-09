using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;

namespace NotFound
{
    /// <summary>Owns the overlay canvas and the three UI layers: menu, HUD and popups.</summary>
    public sealed class UIRoot
    {
        public Canvas Canvas;
        public MenuScreen Menu;
        public Hud Hud;
        public Popups Popups;

        public static UIRoot Build(GameController gc)
        {
            if (Object.FindObjectOfType<EventSystem>() == null)
                new GameObject("EventSystem", typeof(EventSystem), typeof(StandaloneInputModule));

            var go = new GameObject("UI", typeof(RectTransform), typeof(Canvas), typeof(CanvasScaler), typeof(GraphicRaycaster));
            go.layer = 5;
            var canvas = go.GetComponent<Canvas>();
            canvas.renderMode = RenderMode.ScreenSpaceOverlay;
            canvas.sortingOrder = 10;
            var scaler = go.GetComponent<CanvasScaler>();
            scaler.uiScaleMode = CanvasScaler.ScaleMode.ScaleWithScreenSize;
            scaler.referenceResolution = new Vector2(1080, 1920);
            scaler.screenMatchMode = CanvasScaler.ScreenMatchMode.MatchWidthOrHeight;
            go.AddComponent<AdaptiveScaler>();

            var ui = new UIRoot { Canvas = canvas };
            ui.Hud = new Hud(Layer("HUD", canvas.transform), gc);
            ui.Menu = new MenuScreen(Layer("Menu", canvas.transform), gc);
            ui.Popups = new Popups(Layer("Popups", canvas.transform), gc);
            return ui;
        }

        static RectTransform Layer(string name, Transform parent) => UIKit.Rect(name, parent).Stretch();

        /// <summary>A full-screen child that follows the device safe area.</summary>
        public static RectTransform SafeChild(Transform parent)
        {
            var rt = UIKit.Rect("Safe", parent).Stretch();
            rt.gameObject.AddComponent<SafeArea>();
            return rt;
        }
    }
}

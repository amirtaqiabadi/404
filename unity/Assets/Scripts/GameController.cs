using System.Collections.Generic;
using UnityEngine;
using UnityEngine.EventSystems;

namespace NotFound
{
    public enum Mode { Menu, Race, Endless }

    /// <summary>
    /// Entry point. Builds the camera, world views and UI from code, owns the current
    /// <see cref="GameSession"/>, and routes input (swipe, D-pad, keyboard).
    /// </summary>
    public sealed class GameController : MonoBehaviour
    {
        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        static void Boot()
        {
            if (FindObjectOfType<GameController>() != null) return;
            new GameObject("NotFound").AddComponent<GameController>();
        }

        Camera cam;
        WorldView worldView;
        HouseView houseView;
        Transform entityRoot;
        readonly List<EntityView> views = new List<EntityView>();
        UIRoot ui;

        GameSession session;
        Mode mode;
        bool paused;
        float zoomPunch;

        // swipe state
        bool swiping;
        Vector2 swipeStart;

        void Awake()
        {
            Application.targetFrameRate = 60;
            Screen.sleepTimeout = SleepTimeout.NeverSleep;
            Screen.orientation = ScreenOrientation.Portrait;
            Input.multiTouchEnabled = false;

            cam = Camera.main;
            if (cam == null)
            {
                var camGo = new GameObject("Main Camera") { tag = "MainCamera" };
                cam = camGo.AddComponent<Camera>();
                camGo.AddComponent<AudioListener>();
            }
            cam.orthographic = true;
            cam.clearFlags = CameraClearFlags.SolidColor;
            cam.backgroundColor = GameConfig.Background;
            cam.transform.position = new Vector3(0, 0, -10);

            Art.Init();
            Sfx.Init(gameObject);

            worldView = new GameObject("World").AddComponent<WorldView>();
            worldView.Init(cam);
            houseView = new GameObject("House").AddComponent<HouseView>();
            houseView.Init();
            entityRoot = new GameObject("Entities").transform;

            ui = UIRoot.Build(this);
            GoHome();
        }

        // ---------------------------------------------------------------- flow

        void NewSession(Mode m)
        {
            mode = m;
            paused = false;
            swiping = false;
            int seed = Random.Range(1, int.MaxValue);
            session = new GameSession(seed, m == Mode.Menu, m == Mode.Race ? GameConfig.RaceGoal : 0);
            session.Scored += OnScored;
            session.RoundOver += OnRoundOver;

            worldView.SetWorld(session.World);
            foreach (var v in views) Destroy(v.gameObject);
            views.Clear();
            foreach (var e in session.Entities) views.Add(EntityView.Create(entityRoot, e));
        }

        public void GoHome()
        {
            RecordEndless();
            ui.Popups.Close();
            NewSession(Mode.Menu);
            ui.Hud.Show(false);
            ui.Menu.Show(true);
        }

        public void StartRace() => StartMode(Mode.Race);
        public void StartEndless() => StartMode(Mode.Endless);

        void StartMode(Mode m)
        {
            ui.Popups.Close();
            ui.Menu.Show(false);
            NewSession(m);
            ui.Hud.Reset(session);
        }

        public void Restart()
        {
            RecordEndless();
            StartMode(mode == Mode.Menu ? Mode.Race : mode);
        }

        public void Pause()
        {
            if (mode == Mode.Menu || session.Over || ui.Popups.IsOpen) return;
            paused = true;
            ui.Popups.ShowPause();
        }

        public void Resume()
        {
            paused = false;
            ui.Popups.Close();
        }

        public void ShowHelp() => ui.Popups.ShowHelp();
        public void ShowSettings() => ui.Popups.ShowSettings();

        public void ClosePopup()
        {
            ui.Popups.Close();
            if (mode != Mode.Menu && !session.Over) paused = false;
        }

        public void OnDPadSettingChanged()
        {
            if (mode != Mode.Menu) ui.Hud.SetDPadVisible(Prefs.DPad);
        }

        void RecordEndless()
        {
            if (session != null && mode == Mode.Endless) Prefs.RecordEndless(session.Player.Score);
        }

        void OnApplicationPause(bool pausedByOs)
        {
            if (pausedByOs) Pause();
        }

        // ---------------------------------------------------------------- events

        void OnScored(Entity e, Vector2Int at)
        {
            var world = WorldView.ToWorld(at);
            if (e.Index < views.Count) views[e.Index].Punch();
            if (mode == Mode.Menu) return;

            ui.Hud.Refresh(session);
            if (e.IsPlayer)
            {
                Sfx.Play(Sound.Score);
                Haptics.Buzz();
                Burst.Spawn(world, e.Info.Color, 22);
                ui.Hud.FloatText(cam, world, "+1", GameConfig.Yellow);
                ui.Hud.Toast(Cheer(e.Score), GameConfig.Yellow, true);
                zoomPunch = 1f;
            }
            else
            {
                Sfx.Play(Sound.BotScore);
                Burst.Spawn(world, e.Info.Color, 10);
                ui.Hud.FloatText(cam, world, "+1", e.Info.Color);
                ui.Hud.Toast(e.Info.Name + " GOT IT!", e.Info.Color, false);
            }
        }

        static string Cheer(int score)
        {
            string[] words = { "NICE!", "GREAT!", "AWESOME!", "AMAZING!", "UNSTOPPABLE!" };
            return words[Mathf.Clamp(score - 1, 0, words.Length - 1)];
        }

        void OnRoundOver()
        {
            if (mode == Mode.Menu) return;
            bool won = session.Winner == session.Player;
            Prefs.RecordRace(won);
            Sfx.Play(won ? Sound.Win : Sound.Lose);
            if (won) Haptics.Buzz();
            ui.Hud.HideIndicator();
            var s = session;
            Tween.Run(this, 0.9f, _ => { }, () =>
            {
                if (session == s) ui.Popups.ShowResults(s);
            });
        }

        // ---------------------------------------------------------------- input

        public void SetWant(Vector2Int dir)
        {
            if (mode == Mode.Menu || paused || session.Over) return;
            if (session.Player.Want != dir) Sfx.Play(Sound.Turn);
            session.SetWant(dir);
            ui.Hud.HideHint();
        }

        void HandleInput()
        {
            if (Input.GetKeyDown(KeyCode.Escape))
            {
                if (mode != Mode.Menu && session.Over) GoHome();
                else if (ui.Popups.IsOpen) { if (paused) Resume(); else ClosePopup(); }
                else if (mode != Mode.Menu) Pause();
                return;
            }
            if (mode == Mode.Menu || paused || ui.Popups.IsOpen) { swiping = false; return; }

            if (Input.GetKeyDown(KeyCode.R)) { Restart(); return; }
            if (Input.GetKeyDown(KeyCode.UpArrow) || Input.GetKeyDown(KeyCode.W)) SetWant(Vector2Int.down);
            if (Input.GetKeyDown(KeyCode.DownArrow) || Input.GetKeyDown(KeyCode.S)) SetWant(Vector2Int.up);
            if (Input.GetKeyDown(KeyCode.LeftArrow) || Input.GetKeyDown(KeyCode.A)) SetWant(Vector2Int.left);
            if (Input.GetKeyDown(KeyCode.RightArrow) || Input.GetKeyDown(KeyCode.D)) SetWant(Vector2Int.right);

            // Swipe: register as soon as the finger travels far enough, then re-anchor so the
            // player can chain turns without lifting the finger.
            float threshold = Mathf.Max(24f, Mathf.Min(Screen.width, Screen.height) * 0.045f);
            if (Input.touchCount > 0)
            {
                var t = Input.GetTouch(0);
                if (t.phase == TouchPhase.Began)
                {
                    swiping = !OverUI(t.fingerId);
                    swipeStart = t.position;
                }
                else if (swiping && (t.phase == TouchPhase.Moved || t.phase == TouchPhase.Stationary))
                    TrySwipe(t.position, threshold);
                else if (t.phase == TouchPhase.Ended || t.phase == TouchPhase.Canceled)
                {
                    if (swiping) TrySwipe(t.position, threshold);
                    swiping = false;
                }
            }
            else if (!Input.touchSupported)
            {
                if (Input.GetMouseButtonDown(0))
                {
                    swiping = !OverUI(-1);
                    swipeStart = Input.mousePosition;
                }
                else if (Input.GetMouseButton(0) && swiping) TrySwipe(Input.mousePosition, threshold);
                else if (Input.GetMouseButtonUp(0)) swiping = false;
            }
        }

        void TrySwipe(Vector2 pos, float threshold)
        {
            var d = pos - swipeStart;
            if (Mathf.Abs(d.x) < threshold && Mathf.Abs(d.y) < threshold) return;
            if (Mathf.Abs(d.x) > Mathf.Abs(d.y)) SetWant(d.x > 0 ? Vector2Int.right : Vector2Int.left);
            else SetWant(d.y > 0 ? Vector2Int.down : Vector2Int.up); // screen up = cell y - 1
            swipeStart = pos;
        }

        static bool OverUI(int pointerId)
        {
            var es = EventSystem.current;
            if (es == null) return false;
            return pointerId < 0 ? es.IsPointerOverGameObject() : es.IsPointerOverGameObject(pointerId);
        }

        // ---------------------------------------------------------------- loop

        void Update()
        {
            HandleInput();
            if (session != null && !paused) session.Tick(Mathf.Min(Time.deltaTime, 0.06f));
        }

        void LateUpdate()
        {
            if (session == null) return;
            float time = Time.time;

            // camera: locked on the (interpolated) player, sized to show ~18 cells across portrait screens
            var pc = WorldView.ToWorld(session.VisualCell(session.Player));
            float baseSize = Mathf.Max(GameConfig.ViewWidthCells / (2f * cam.aspect), 9f);
            if (mode == Mode.Menu) baseSize *= 0.85f;
            zoomPunch = Mathf.MoveTowards(zoomPunch, 0f, Time.deltaTime * 3f);
            cam.orthographicSize = baseSize * (1f - 0.04f * Mathf.Sin(zoomPunch * Mathf.PI));
            cam.transform.position = new Vector3(pc.x, pc.y, -10f);

            worldView.Refresh();
            houseView.Sync(session, time);
            foreach (var v in views) v.Sync(session, time);

            if (mode != Mode.Menu && !session.Over)
            {
                var t = session.Target;
                var p = session.Player.Cell;
                int dist = Mathf.RoundToInt(Vector2.Distance(t, p));
                ui.Hud.UpdateIndicator(cam, WorldView.ToWorld(t), dist);
            }
        }
    }
}

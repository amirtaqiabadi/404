using UnityEngine;

namespace NotFound
{
    /// <summary>Persistent settings and stats (PlayerPrefs).</summary>
    public static class Prefs
    {
        static bool GetBool(string k, bool def) => PlayerPrefs.GetInt(k, def ? 1 : 0) == 1;
        static void SetBool(string k, bool v) { PlayerPrefs.SetInt(k, v ? 1 : 0); PlayerPrefs.Save(); }

        public static bool Sound { get => GetBool("sound", true); set => SetBool("sound", value); }
        public static bool Vibration { get => GetBool("vibration", true); set => SetBool("vibration", value); }
        public static bool DPad { get => GetBool("dpad", Application.isMobilePlatform); set => SetBool("dpad", value); }

        public static int Wins => PlayerPrefs.GetInt("wins", 0);
        public static int Races => PlayerPrefs.GetInt("races", 0);
        public static int BestEndless => PlayerPrefs.GetInt("bestEndless", 0);

        public static void RecordRace(bool won)
        {
            PlayerPrefs.SetInt("races", Races + 1);
            if (won) PlayerPrefs.SetInt("wins", Wins + 1);
            PlayerPrefs.Save();
        }

        public static bool RecordEndless(int score)
        {
            if (score <= BestEndless) return false;
            PlayerPrefs.SetInt("bestEndless", score);
            PlayerPrefs.Save();
            return true;
        }
    }
}

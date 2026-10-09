using UnityEngine;

namespace NotFound
{
    public enum AgentKind { Player, BFS, DFS, AStar, Greedy, Dijkstra, BiBFS }

    public sealed class AgentInfo
    {
        public AgentKind Kind;
        public string Name;
        public Color Color;
        public PathAlgo Algo;
    }

    /// <summary>Tunables and palette, ported 1:1 from the original web build.</summary>
    public static class GameConfig
    {
        public const float StepSeconds = 0.15f;  // time for one cell move
        public const int RecompPerStep = 2;      // staggered replanning budget per step
        public const int RaceGoal = 5;           // houses needed to win a race
        public const float ViewWidthCells = 18f; // visible cells across a portrait screen

        public static readonly Color Background = Hex("#eef2f9");
        public static readonly Color Ink = Hex("#1f2a44");
        public static readonly Color House = Hex("#7c3aed");
        public static readonly Color Block = Hex("#9aa6bf");
        public static readonly Color BlockTop = Hex("#c2cbdd");
        public static readonly Color WordBlock = Hex("#5566f0");
        public static readonly Color WordBlockTop = Hex("#7d8bff");

        // UI palette (candy / casual mobile style)
        public static readonly Color Green = Hex("#22c55e");
        public static readonly Color Blue = Hex("#3b82f6");
        public static readonly Color Yellow = Hex("#fbbf24");
        public static readonly Color Red = Hex("#ef4444");
        public static readonly Color Purple = Hex("#7c3aed");
        public static readonly Color Gold = Hex("#f59e0b");

        public static readonly AgentInfo[] Roster =
        {
            new AgentInfo { Kind = AgentKind.Player,   Name = "You",      Color = Hex("#2563eb"), Algo = null },
            new AgentInfo { Kind = AgentKind.BFS,      Name = "BFS",      Color = Hex("#dc2626"), Algo = Pathfinding.Bfs },
            new AgentInfo { Kind = AgentKind.DFS,      Name = "DFS",      Color = Hex("#16a34a"), Algo = Pathfinding.Dfs },
            new AgentInfo { Kind = AgentKind.AStar,    Name = "A*",       Color = Hex("#d97706"), Algo = Pathfinding.AStar },
            new AgentInfo { Kind = AgentKind.Greedy,   Name = "Greedy",   Color = Hex("#0891b2"), Algo = Pathfinding.Greedy },
            new AgentInfo { Kind = AgentKind.Dijkstra, Name = "Dijkstra", Color = Hex("#db2777"), Algo = Pathfinding.Dijkstra },
            new AgentInfo { Kind = AgentKind.BiBFS,    Name = "Bi-BFS",   Color = Hex("#65a30d"), Algo = Pathfinding.BiBfs },
        };

        public static Color Hex(string hex)
        {
            ColorUtility.TryParseHtmlString(hex, out var c);
            return c;
        }

        public static Color Darken(Color c, float k) => new Color(c.r * k, c.g * k, c.b * k, c.a);
        public static Color WithAlpha(Color c, float a) => new Color(c.r, c.g, c.b, a);
    }
}

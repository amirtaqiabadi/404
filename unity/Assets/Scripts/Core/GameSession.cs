using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace NotFound
{
    public sealed class Entity
    {
        public readonly int Index;
        public readonly AgentInfo Info;
        public Vector2Int Cell, Next, Dir, Want;
        public List<Vector2Int> Path;
        public int PathIndex;
        public int Version = -1;
        public bool Failed;
        public int Score;
        public float Chomp; // accumulated movement time, drives the mouth animation

        public Entity(int index, AgentInfo info, Vector2Int cell)
        {
            Index = index;
            Info = info;
            Cell = Next = cell;
        }

        public bool IsPlayer => Info.Kind == AgentKind.Player;
    }

    /// <summary>
    /// Pure game simulation (no rendering). The world advances in discrete steps and only
    /// while the player is moving — exactly like the original: stand still and the bots wait.
    /// </summary>
    public sealed class GameSession
    {
        public readonly World World;
        public readonly Entity Player;
        public readonly List<Entity> Agents = new List<Entity>();
        public readonly List<Entity> Entities = new List<Entity>();
        public readonly bool AutoPilot;  // menu attract mode: the player drives itself with A*
        public readonly int Goal;        // 0 = endless

        public Vector2Int Target { get; private set; }
        public int TargetVersion { get; private set; }
        public bool Stepping { get; private set; }
        public float StepT { get; private set; }
        public bool Over { get; private set; }
        public Entity Winner { get; private set; }

        public event Action<Entity, Vector2Int> Scored;
        public event Action RoundOver;

        readonly System.Random rng;
        int recomputeCursor;

        public GameSession(int seed, bool autoPilot, int goal)
        {
            World = new World(seed);
            rng = new System.Random(seed);
            AutoPilot = autoPilot;
            Goal = goal;

            var home = World.HomeWord;
            var start = new Vector2Int(home.x + home.width / 2, home.y + home.height + 2);
            if (!World.IsPath(start)) start = NearestOpen(start);

            Player = new Entity(0, GameConfig.Roster[0], start);
            if (autoPilot) Player.Dir = Vector2Int.right;
            Entities.Add(Player);

            int n = GameConfig.Roster.Length - 1;
            for (int i = 0; i < n; i++)
            {
                var p = SpawnNear(start, i * (Mathf.PI * 2f / n), 8, 14);
                var a = new Entity(i + 1, GameConfig.Roster[i + 1], p);
                Agents.Add(a);
                Entities.Add(a);
            }
            SpawnHouse();
        }

        // ---------------------------------------------------------------- spawning

        bool Occupied(Vector2Int c) => Entities.Any(e => e.Cell == c || e.Next == c);

        Vector2Int NearestOpen(Vector2Int p)
        {
            for (int r = 1; r < 60; r++)
                for (int dx = -r; dx <= r; dx++)
                    for (int dy = -r; dy <= r; dy++)
                    {
                        if (Mathf.Abs(dx) != r && Mathf.Abs(dy) != r) continue;
                        var c = new Vector2Int(p.x + dx, p.y + dy);
                        if (World.IsPath(c) && !Occupied(c)) return c;
                    }
            return p;
        }

        Vector2Int SpawnNear(Vector2Int p, float baseAng, float minR, float maxR)
        {
            for (int t = 0; t < 400; t++)
            {
                float ang = baseAng + ((float)rng.NextDouble() - 0.5f) * 1.4f;
                float rad = minR + (float)rng.NextDouble() * (maxR - minR);
                var c = new Vector2Int(p.x + Mathf.RoundToInt(Mathf.Cos(ang) * rad), p.y + Mathf.RoundToInt(Mathf.Sin(ang) * rad));
                if (c == p || !World.IsPath(c) || Occupied(c)) continue;
                if (Pathfinding.Bfs(World, p, c) != null) return c;
            }
            return NearestOpen(p);
        }

        /// <summary>Place the house 8–18 steps (by real walking distance) from the player.</summary>
        void SpawnHouse()
        {
            var s = Player.Cell;
            var box = new RectInt(s.x - 36, s.y - 36, 72, 72);
            var q = new List<Vector2Int> { s };
            var dist = new Dictionary<Vector2Int, int> { [s] = 0 };
            var cands = new List<Vector2Int>();
            int head = 0;
            while (head < q.Count && head < 4000)
            {
                var c = q[head++];
                int d = dist[c];
                if (d >= 8 && d <= 18 && !Occupied(c)) cands.Add(c);
                if (d >= 18) continue;
                foreach (var n in Pathfinding.Neighbors(World, c, box))
                    if (!dist.ContainsKey(n)) { dist[n] = d + 1; q.Add(n); }
            }

            Vector2Int cell;
            if (cands.Count > 0) cell = cands[rng.Next(cands.Count)];
            else
            {
                var nbs = Pathfinding.Neighbors(World, s, box);
                cell = nbs.Count > 0 ? nbs[0] : s;
            }
            Target = cell;
            TargetVersion++;
        }

        // ---------------------------------------------------------------- simulation

        bool CanGo(Entity e, Vector2Int d) => d != Vector2Int.zero && World.IsPath(e.Cell + d);

        void Plan(Entity a)
        {
            var algo = a.Info.Algo ?? Pathfinding.AStar;
            a.Path = algo(World, a.Cell, Target);
            a.PathIndex = 0;
            a.Version = TargetVersion;
            a.Failed = a.Path == null;
        }

        static void Advance(Entity a)
        {
            if (a.Path != null && a.Path.Count > a.PathIndex + 1)
            {
                a.PathIndex++;
                var c = a.Path[a.PathIndex];
                a.Dir = c - a.Cell;
                a.Next = c;
            }
            else a.Next = a.Cell;
        }

        bool TryBeginStep()
        {
            if (AutoPilot)
            {
                if (Player.Version != TargetVersion) Plan(Player);
                Advance(Player);
                if (Entities.All(e => e.Failed)) SpawnHouse(); // nobody can reach it: reroll
            }
            else
            {
                Vector2Int? nd = null;
                if (CanGo(Player, Player.Want)) nd = Player.Want;
                else if (CanGo(Player, Player.Dir)) nd = Player.Dir;
                if (nd == null) return false;
                Player.Dir = nd.Value;
                Player.Next = Player.Cell + nd.Value;
            }

            int budget = GameConfig.RecompPerStep;
            for (int i = 0; i < Agents.Count && budget > 0; i++)
            {
                var a = Agents[(recomputeCursor + i) % Agents.Count];
                if (a.Version != TargetVersion) { Plan(a); budget--; }
            }
            recomputeCursor = (recomputeCursor + GameConfig.RecompPerStep) % Agents.Count;
            foreach (var a in Agents) Advance(a);

            Stepping = true;
            StepT = 0;
            return true;
        }

        void HandleArrivals()
        {
            foreach (var e in Entities)
            {
                if (e.Cell != Target) continue;
                e.Score++;
                var at = Target;
                if (Goal > 0 && e.Score >= Goal)
                {
                    Over = true;
                    Winner = e;
                    Scored?.Invoke(e, at);
                    RoundOver?.Invoke();
                    return;
                }
                SpawnHouse();
                Scored?.Invoke(e, at);
                break;
            }
        }

        public void SetWant(Vector2Int d)
        {
            if (!AutoPilot) Player.Want = d;
        }

        public void Tick(float dt)
        {
            if (Over) return;
            if (Stepping)
            {
                foreach (var e in Entities) if (e.Next != e.Cell) e.Chomp += dt;
                StepT += dt / GameConfig.StepSeconds;
                if (StepT >= 1f)
                {
                    float rem = StepT - 1f;
                    foreach (var e in Entities) e.Cell = e.Next;
                    Stepping = false;
                    StepT = 1f;
                    HandleArrivals();
                    if (!Over && TryBeginStep()) StepT = Mathf.Min(rem, 0.95f);
                }
            }
            else TryBeginStep();
        }

        /// <summary>Interpolated cell position (cell units, Y down).</summary>
        public Vector2 VisualCell(Entity e)
        {
            float t = Stepping ? StepT : 0f;
            return Vector2.Lerp(e.Cell, e.Next, t);
        }

        /// <summary>1-based rank of an entity (ties share the better rank).</summary>
        public int RankOf(Entity e) => 1 + Entities.Count(o => o.Score > e.Score || (Winner == o && o != e && o.Score == e.Score));

        public List<Entity> Standings() => Entities
            .OrderByDescending(e => e == Winner)
            .ThenByDescending(e => e.Score)
            .ThenBy(e => e.IsPlayer ? 0 : 1)
            .ThenBy(e => e.Index)
            .ToList();
    }
}

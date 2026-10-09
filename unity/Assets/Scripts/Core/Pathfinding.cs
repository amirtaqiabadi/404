using System.Collections.Generic;
using UnityEngine;

namespace NotFound
{
    public delegate List<Vector2Int> PathAlgo(World world, Vector2Int start, Vector2Int goal);

    /// <summary>
    /// Bounded grid searches. Every search is limited to the bounding box of start/goal
    /// plus a margin, and gives up after visiting <see cref="Cap"/> cells, so the
    /// infinite world never causes runaway searches.
    /// </summary>
    public static class Pathfinding
    {
        public const int Margin = 10, Cap = 1200;

        struct Bounds { public int MinX, MaxX, MinY, MaxY; }

        static readonly Vector2Int[] Dirs = { new Vector2Int(0, -1), new Vector2Int(1, 0), new Vector2Int(0, 1), new Vector2Int(-1, 0) };
        static readonly List<Vector2Int> nb = new List<Vector2Int>(4);

        static Bounds Bnd(Vector2Int s, Vector2Int g) => new Bounds
        {
            MinX = Mathf.Min(s.x, g.x) - Margin, MaxX = Mathf.Max(s.x, g.x) + Margin,
            MinY = Mathf.Min(s.y, g.y) - Margin, MaxY = Mathf.Max(s.y, g.y) + Margin,
        };

        static List<Vector2Int> Neighbors(World w, Vector2Int c, Bounds b)
        {
            nb.Clear();
            foreach (var d in Dirs)
            {
                var n = c + d;
                if (n.x >= b.MinX && n.x <= b.MaxX && n.y >= b.MinY && n.y <= b.MaxY && w.IsPath(n.x, n.y)) nb.Add(n);
            }
            return nb;
        }

        /// <summary>Neighbors inside an explicit box (used by house spawning).</summary>
        public static List<Vector2Int> Neighbors(World w, Vector2Int c, RectInt box)
        {
            return Neighbors(w, c, new Bounds { MinX = box.xMin, MaxX = box.xMax, MinY = box.yMin, MaxY = box.yMax });
        }

        static List<Vector2Int> Reconstruct(Dictionary<Vector2Int, Vector2Int> parent, Vector2Int start, Vector2Int goal)
        {
            if (goal != start && !parent.ContainsKey(goal)) return null;
            var path = new List<Vector2Int>();
            var cur = goal;
            while (true)
            {
                path.Add(cur);
                if (cur == start) break;
                cur = parent[cur];
            }
            path.Reverse();
            return path;
        }

        public static List<Vector2Int> Bfs(World w, Vector2Int s, Vector2Int g)
        {
            var b = Bnd(s, g);
            var q = new Queue<Vector2Int>();
            q.Enqueue(s);
            var parent = new Dictionary<Vector2Int, Vector2Int>();
            var seen = new HashSet<Vector2Int> { s };
            while (q.Count > 0)
            {
                if (seen.Count > Cap) return null;
                var c = q.Dequeue();
                if (c == g) return Reconstruct(parent, s, g);
                foreach (var n in Neighbors(w, c, b))
                {
                    if (seen.Add(n)) { parent[n] = c; q.Enqueue(n); }
                }
            }
            return null;
        }

        public static List<Vector2Int> Dfs(World w, Vector2Int s, Vector2Int g)
        {
            var b = Bnd(s, g);
            var st = new Stack<Vector2Int>();
            st.Push(s);
            var parent = new Dictionary<Vector2Int, Vector2Int>();
            var seen = new HashSet<Vector2Int>();
            while (st.Count > 0)
            {
                if (seen.Count > Cap) return null;
                var c = st.Pop();
                if (!seen.Add(c)) continue;
                if (c == g) return Reconstruct(parent, s, g);
                var list = Neighbors(w, c, b);
                for (int i = list.Count - 1; i >= 0; i--)
                {
                    var n = list[i];
                    if (seen.Contains(n)) continue;
                    if (n != s && !parent.ContainsKey(n)) parent[n] = c;
                    st.Push(n);
                }
            }
            return null;
        }

        sealed class MinHeap
        {
            struct Node { public int F, Seq; public Vector2Int P; }
            readonly List<Node> a = new List<Node>();
            int seq;

            public int Count => a.Count;

            static bool Less(Node x, Node y) => x.F < y.F || (x.F == y.F && x.Seq < y.Seq);

            public void Push(Vector2Int p, int f)
            {
                a.Add(new Node { F = f, Seq = seq++, P = p });
                int i = a.Count - 1;
                while (i > 0)
                {
                    int par = (i - 1) >> 1;
                    if (!Less(a[i], a[par])) break;
                    (a[par], a[i]) = (a[i], a[par]);
                    i = par;
                }
            }

            public Vector2Int Pop()
            {
                var top = a[0];
                var last = a[a.Count - 1];
                a.RemoveAt(a.Count - 1);
                if (a.Count > 0)
                {
                    a[0] = last;
                    int i = 0, n = a.Count;
                    while (true)
                    {
                        int l = 2 * i + 1, r = l + 1, s = i;
                        if (l < n && Less(a[l], a[s])) s = l;
                        if (r < n && Less(a[r], a[s])) s = r;
                        if (s == i) break;
                        (a[s], a[i]) = (a[i], a[s]);
                        i = s;
                    }
                }
                return top.P;
            }
        }

        /// <summary>Generic best-first search: g-cost and/or Manhattan heuristic.</summary>
        static List<Vector2Int> BestFirst(World w, Vector2Int s, Vector2Int g, bool useG, bool useH)
        {
            var b = Bnd(s, g);
            int H(Vector2Int p) => Mathf.Abs(p.x - g.x) + Mathf.Abs(p.y - g.y);
            var heap = new MinHeap();
            heap.Push(s, useH ? H(s) : 0);
            var parent = new Dictionary<Vector2Int, Vector2Int>();
            var gS = new Dictionary<Vector2Int, int> { [s] = 0 };
            var closed = new HashSet<Vector2Int>();
            while (heap.Count > 0)
            {
                if (closed.Count > Cap) return null;
                var c = heap.Pop();
                if (c == g) return Reconstruct(parent, s, g);
                if (!closed.Add(c)) continue;
                int cg = gS[c];
                foreach (var n in Neighbors(w, c, b))
                {
                    int ng = cg + 1;
                    if (!gS.TryGetValue(n, out int prev) || ng < prev)
                    {
                        gS[n] = ng;
                        parent[n] = c;
                        heap.Push(n, (useG ? ng : 0) + (useH ? H(n) : 0));
                    }
                }
            }
            return null;
        }

        public static List<Vector2Int> AStar(World w, Vector2Int s, Vector2Int g) => BestFirst(w, s, g, true, true);
        public static List<Vector2Int> Dijkstra(World w, Vector2Int s, Vector2Int g) => BestFirst(w, s, g, true, false);
        public static List<Vector2Int> Greedy(World w, Vector2Int s, Vector2Int g) => BestFirst(w, s, g, false, true);

        public static List<Vector2Int> BiBfs(World w, Vector2Int s, Vector2Int g)
        {
            if (s == g) return new List<Vector2Int> { s };
            var b = Bnd(s, g);
            var pf = new Dictionary<Vector2Int, Vector2Int>();
            var pb = new Dictionary<Vector2Int, Vector2Int>();
            var sf = new HashSet<Vector2Int> { s };
            var sb = new HashSet<Vector2Int> { g };
            var qf = new List<Vector2Int> { s };
            var qb = new List<Vector2Int> { g };

            List<Vector2Int> Join(Vector2Int meet)
            {
                var path = new List<Vector2Int>();
                var c = meet;
                while (true) { path.Add(c); if (c == s) break; c = pf[c]; }
                path.Reverse();
                if (meet != g)
                {
                    c = pb[meet];
                    while (true) { path.Add(c); if (c == g) break; c = pb[c]; }
                }
                return path;
            }

            while (qf.Count > 0 && qb.Count > 0)
            {
                if (sf.Count + sb.Count > Cap) return null;
                var nqf = new List<Vector2Int>();
                foreach (var c in qf)
                    foreach (var n in Neighbors(w, c, b))
                        if (sf.Add(n))
                        {
                            pf[n] = c;
                            nqf.Add(n);
                            if (sb.Contains(n)) return Join(n);
                        }
                qf = nqf;
                var nqb = new List<Vector2Int>();
                foreach (var c in qb)
                    foreach (var n in Neighbors(w, c, b))
                        if (sb.Add(n))
                        {
                            pb[n] = c;
                            nqb.Add(n);
                            if (sf.Contains(n)) return Join(n);
                        }
                qb = nqb;
            }
            return null;
        }
    }
}

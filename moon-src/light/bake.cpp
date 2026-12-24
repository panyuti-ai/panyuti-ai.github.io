// Works out how much light reaches every corner point of a scene: lamps with soft shadows, sky, and light bouncing off other things.
// usage: bake scene.bin out.bin
#include <algorithm>
#include <atomic>
#include <chrono>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <thread>
#include <vector>
using namespace std;
struct V { float x, y, z; };
static inline V operator+(V a, V b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; }
static inline V operator-(V a, V b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; }
static inline V operator*(V a, float s) { return {a.x * s, a.y * s, a.z * s}; }
static inline V operator*(V a, V b) { return {a.x * b.x, a.y * b.y, a.z * b.z}; }
static inline float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline V cross(V a, V b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
static inline float len(V a) { return sqrtf(dot(a, a)); }
static inline V norm(V a) { float l = len(a); return l > 1e-12f ? a * (1 / l) : V{0, 1, 0}; }
static inline float lum(V a) { return a.x * .3f + a.y * .6f + a.z * .1f; }
struct Tri { V a, e1, e2; uint32_t i0, i1, i2; };
struct Node { V lo, hi; int left, n; };  // n>0: leaf with n triangles from left; else children left, left+1
struct Light { float type; V p, u, v, c; float r, two, reach; };
static vector<Tri> T; static vector<Node> N;
static void build(vector<int>& id, vector<V>& cen, vector<V>& lo, vector<V>& hi, int node, int a, int b) {
  V l{1e30f, 1e30f, 1e30f}, h{-1e30f, -1e30f, -1e30f}, cl = l, ch = h;
  auto grow = [](V& l, V& h, V p) { l = {min(l.x, p.x), min(l.y, p.y), min(l.z, p.z)}; h = {max(h.x, p.x), max(h.y, p.y), max(h.z, p.z)}; };
  for (int i = a; i < b; i++) { grow(l, h, lo[id[i]]); grow(l, h, hi[id[i]]); grow(cl, ch, cen[id[i]]); }
  N[node].lo = l; N[node].hi = h; int n = b - a;
  if (n <= 3) { N[node].left = a; N[node].n = n; return; }
  int best = -1, cut = 0; float bc = 1e30f; const int B = 16;
  for (int ax = 0; ax < 3; ax++) {
    float o = (&cl.x)[ax], w = (&ch.x)[ax] - o; if (w < 1e-7f) continue;
    int cnt[B] = {}; V bl[B], bh[B]; for (int k = 0; k < B; k++) bl[k] = {1e30f, 1e30f, 1e30f}, bh[k] = {-1e30f, -1e30f, -1e30f};
    for (int i = a; i < b; i++) { int k = min(B - 1, (int)(((&cen[id[i]].x)[ax] - o) / w * B)); cnt[k]++; grow(bl[k], bh[k], lo[id[i]]); grow(bl[k], bh[k], hi[id[i]]); }
    auto area = [](V l, V h) { V d = h - l; return d.x < 0 ? 0.f : d.x * d.y + d.y * d.z + d.z * d.x; };
    float R[B]; int rc = 0; V rl{1e30f, 1e30f, 1e30f}, rh{-1e30f, -1e30f, -1e30f};
    for (int k = B - 1; k > 0; k--) { rc += cnt[k]; if (cnt[k]) grow(rl, rh, bl[k]), grow(rl, rh, bh[k]); R[k] = rc * area(rl, rh); }
    int lc = 0; V ll{1e30f, 1e30f, 1e30f}, lh{-1e30f, -1e30f, -1e30f};
    for (int k = 0; k < B - 1; k++) { lc += cnt[k]; if (cnt[k]) grow(ll, lh, bl[k]), grow(ll, lh, bh[k]); float c = lc * area(ll, lh) + R[k + 1]; if (lc && lc < n && c < bc) bc = c, best = ax, cut = k; }
  }
  int m;
  if (best < 0) m = (a + b) / 2;
  else { float o = (&cl.x)[best], w = (&ch.x)[best] - o; m = partition(id.begin() + a, id.begin() + b, [&](int i) { return min(B - 1, (int)(((&cen[i].x)[best] - o) / w * B)) <= cut; }) - id.begin(); }
  if (m == a || m == b) m = (a + b) / 2;
  int L = N.size(); N.push_back({}); N.push_back({}); N[node].left = L; N[node].n = 0;
  build(id, cen, lo, hi, L, a, m); build(id, cen, lo, hi, L + 1, m, b);
}
static inline float hitBox(const Node& n, V o, V inv, float tm) {
  float a = (n.lo.x - o.x) * inv.x, b = (n.hi.x - o.x) * inv.x, t0 = min(a, b), t1 = max(a, b);
  a = (n.lo.y - o.y) * inv.y; b = (n.hi.y - o.y) * inv.y; t0 = max(t0, min(a, b)); t1 = min(t1, max(a, b));
  a = (n.lo.z - o.z) * inv.z; b = (n.hi.z - o.z) * inv.z; t0 = max(t0, min(a, b)); t1 = min(t1, max(a, b));
  return t1 >= max(t0, 0.f) && t0 < tm ? max(t0, 0.f) : 1e30f;
}
// any=true: only asks "is something in the way"
static int trace(V o, V d, float tm, float& t, float& u, float& v, bool any) {
  V inv{1 / (fabsf(d.x) < 1e-9f ? 1e-9f : d.x), 1 / (fabsf(d.y) < 1e-9f ? 1e-9f : d.y), 1 / (fabsf(d.z) < 1e-9f ? 1e-9f : d.z)};
  int st[64], sp = 0, hit = -1; t = tm; int cur = 0;
  if (hitBox(N[0], o, inv, t) > 1e29f) return -1;
  for (;;) {
    const Node& n = N[cur];
    if (n.n) {
      for (int i = n.left; i < n.left + n.n; i++) {
        const Tri& q = T[i]; V p = cross(d, q.e2); float det = dot(q.e1, p); if (fabsf(det) < 1e-12f) continue;
        float id = 1 / det; V s = o - q.a; float uu = dot(s, p) * id; if (uu < 0 || uu > 1) continue;
        V qq = cross(s, q.e1); float vv = dot(d, qq) * id; if (vv < 0 || uu + vv > 1) continue;
        float tt = dot(q.e2, qq) * id; if (tt > 1e-5f && tt < t) { t = tt; u = uu; v = vv; hit = i; if (any) return i; }
      }
      if (!sp) break; cur = st[--sp];
    } else {
      float a = hitBox(N[n.left], o, inv, t), b = hitBox(N[n.left + 1], o, inv, t);
      if (a > 1e29f && b > 1e29f) { if (!sp) break; cur = st[--sp]; }
      else if (a <= b) { if (b < 1e29f) st[sp++] = n.left + 1; cur = n.left; }
      else { if (a < 1e29f) st[sp++] = n.left; cur = n.left + 1; }
    }
  }
  return hit;
}
int main(int c, char** v) {
  auto t0 = chrono::steady_clock::now(); FILE* f = fopen(v[1], "rb"); int32_t h[8]; if (!f || fread(h, 4, 8, f) != 8) return 1;
  int nv = h[0], nt = h[1], nl = h[2], sw = h[3], sh = h[4], gn = h[5], bounces = h[6];
  vector<V> P(nv), Nn(nv), A(nv); vector<uint8_t> F(nv); vector<uint32_t> I(nt * 3); vector<float> L(nl * 16); vector<V> sky(sw * sh);
  auto rd = [&](void* p, size_t n) { if (fread(p, 1, n, f) != n) { fprintf(stderr, "short file\n"); exit(1); } };
  rd(P.data(), nv * 12); rd(Nn.data(), nv * 12); rd(A.data(), nv * 12); rd(F.data(), nv); { uint8_t pad[4]; rd(pad, (4 - nv % 4) % 4); } rd(I.data(), nt * 12); rd(L.data(), nl * 64); rd(sky.data(), sw * sh * 12); fclose(f);
  vector<Light> li; for (int i = 0; i < nl; i++) { float* q = &L[i * 16]; Light l{q[0], {q[1], q[2], q[3]}, {q[4], q[5], q[6]}, {q[7], q[8], q[9]}, {q[10], q[11], q[12]}, q[13], q[14], q[15]}; li.push_back(l); }
  // triangles that can block light
  vector<Tri> raw; for (int i = 0; i < nt; i++) { uint32_t a = I[i * 3], b = I[i * 3 + 1], d = I[i * 3 + 2]; if (!(F[a] & 2)) continue; raw.push_back({P[a], P[b] - P[a], P[d] - P[a], a, b, d}); }
  int n = raw.size(); vector<int> id(n); vector<V> cen(n), lo(n), hi(n);
  for (int i = 0; i < n; i++) { V a = raw[i].a, b = a + raw[i].e1, d = a + raw[i].e2; id[i] = i; lo[i] = {min(a.x, min(b.x, d.x)), min(a.y, min(b.y, d.y)), min(a.z, min(b.z, d.z))}; hi[i] = {max(a.x, max(b.x, d.x)), max(a.y, max(b.y, d.y)), max(a.z, max(b.z, d.z))}; cen[i] = (lo[i] + hi[i]) * .5f; }
  N.reserve(n * 2 + 2); N.push_back({}); build(id, cen, lo, hi, 0, 0, n); T.resize(n); for (int i = 0; i < n; i++) T[i] = raw[id[i]];
  auto sk = [&](V d) { float th = acosf(max(-1.f, min(1.f, d.y))) / 3.14159265f, ph = atan2f(d.x, -d.z) / 6.2831853f + .5f; int y = min(sh - 1, (int)(th * sh)), x = min(sw - 1, (int)(ph * sw)); return sky[y * sw + x]; };
  vector<V> dir(nv, V{0, 0, 0}), ind(nv, V{0, 0, 0}); int th = max(1u, thread::hardware_concurrency());
  auto par = [&](auto fn) { atomic<int> next{0}; vector<thread> ts; for (int k = 0; k < th; k++) ts.emplace_back([&] { for (;;) { int s = next.fetch_add(512); if (s >= nv) break; for (int i = s; i < min(nv, s + 512); i++) if (F[i] & 1) fn(i); } }); for (auto& t : ts) t.join(); };
  // fixed sample patterns: the same for every point, so there is no speckle
  static float hx[16][2]; for (int i = 0; i < 16; i++) { hx[i][0] = (i % 4 + .5f) / 4 * 2 - 1; hx[i][1] = (i / 4 + .5f) / 4 * 2 - 1; float jx = fmodf(i * .7548776662f, 1.f) - .5f, jy = fmodf(i * .5698402909f, 1.f) - .5f; hx[i][0] += jx * .42f; hx[i][1] += jy * .42f; }
  vector<V> ball(16); for (int i = 0; i < 16; i++) { float y = 1 - (i + .5f) / 8, r = sqrtf(max(0.f, 1 - y * y)), a = i * 2.39996323f; ball[i] = V{r * cosf(a), y, r * sinf(a)} * cbrtf(.25f + .75f * fmodf(i * .618034f, 1.f)); }
  static const int pick[16] = {0, 10, 5, 15, 3, 9, 6, 12, 1, 11, 4, 14, 2, 8, 7, 13};
  par([&](int i) {
    V p = P[i], nn = Nn[i], o = p + nn * .004f, sum{0, 0, 0};
    for (auto& l : li) {
      V cc = l.p, to = cc - p; float d2 = dot(to, to), d = sqrtf(d2); if (l.reach > 0 && d > l.reach) continue;
      if (l.type == 2) { // far away light such as the moon: p = direction towards it
        float cs = dot(nn, l.p); if (cs <= 0) continue; int vis = 0; for (int k = 0; k < 8; k++) { V dd = norm(l.p + ball[k * 2] * l.r); float t, a, b; vis += trace(o, dd, 1e6f, t, a, b, true) < 0; } sum = sum + l.c * (cs * vis / 8); continue; }
      if (l.type == 0) {
        float cs = dot(nn, to) / d; if (cs < -l.r / d) continue; float e = lum(l.c) / (d2 + l.r * l.r); if (e < .0012f) continue; int k = e > .25f ? 16 : e > .04f ? 8 : e > .008f ? 4 : 2; float got = 0;
        for (int j = 0; j < k; j++) { V q = cc + ball[pick[j]] * l.r - o; float dd = len(q), cq = dot(nn, q) / dd; if (cq <= 0) continue; float t, a, b; if (trace(o, q * (1 / dd), dd - .003f, t, a, b, true) < 0) got += cq / (dd * dd + l.r * l.r * .3f); }
        sum = sum + l.c * (got / k); continue; }
      V ln = cross(l.u, l.v); float ar = 4 * len(ln); ln = norm(ln); float side = -dot(ln, to) / d; if (!l.two && side <= -max(len(l.u), len(l.v)) / d) continue;
      float e = lum(l.c) * ar / (d2 + ar * .3f); if (e < .0012f) continue; int k = e > .06f ? 16 : e > .015f ? 8 : 4; float got = 0;
      for (int j = 0; j < k; j++) { float* s = hx[pick[j]]; V q = cc + l.u * s[0] + l.v * s[1] - o; float dd = len(q); q = q * (1 / dd); float cq = dot(nn, q), cl = -dot(ln, q); if (l.two) cl = fabsf(cl); if (cq <= 0 || cl <= 0) continue; float t, a, b; if (trace(o, q, dd - .004f, t, a, b, true) < 0) got += cq * cl / (dd * dd + ar / k * .35f); }
      sum = sum + l.c * (got / k * ar);
    }
    dir[i] = sum;
  });
  auto t1 = chrono::steady_clock::now(); vector<V> gd(gn); for (int i = 0; i < gn; i++) { float y = 1 - 2 * (i + .5f) / gn, r = sqrtf(max(0.f, 1 - y * y)), a = i * 2.39996323f + .3f; gd[i] = {r * cosf(a), y, r * sinf(a)}; }
  for (int b = 0; b < bounces; b++) {
    vector<V> tot(nv), nx(nv, V{0, 0, 0}); for (int i = 0; i < nv; i++) tot[i] = dir[i] + ind[i];
    par([&](int i) { V nn = Nn[i], o = P[i] + nn * .004f, s{0, 0, 0}; float w = 0;
      for (auto& d : gd) { float cs = dot(nn, d); if (cs <= .02f) continue; w += cs; float t, u, vv; int k = trace(o, d, 1e6f, t, u, vv, false);
        if (k < 0) { s = s + sk(d) * cs; continue; } const Tri& q = T[k]; float a = 1 - u - vv; if (F[q.i0] & 4) continue; V e = tot[q.i0] * a + tot[q.i1] * u + tot[q.i2] * vv; s = s + e * A[q.i0] * (cs * .31831f); }
      nx[i] = s * (3.14159265f / max(w, 1e-6f)); });
    ind = nx;
  }
  FILE* g = fopen(v[2], "wb"); for (int i = 0; i < nv; i++) dir[i] = dir[i] + ind[i]; fwrite(dir.data(), 12, nv, g); fclose(g); auto t2 = chrono::steady_clock::now();
  fprintf(stderr, "%d points, %d triangles, %d lamps: lamps %.1fs, bounces %.1fs\n", nv, n, nl, chrono::duration<double>(t1 - t0).count(), chrono::duration<double>(t2 - t1).count());
}

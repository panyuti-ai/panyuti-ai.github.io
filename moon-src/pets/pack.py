"""Makes the file of an animal small. Points are put in the order in which the triangles need them, and every number is written as the
step from the one before it: neighbours are alike, so most steps are close to zero and gzip likes that. src/fur.js reads it back."""
import gzip
import json
import os
import struct

import numpy as np

RAW, SMALL, BIG, NET = 0, 1, 2, 3


def stroll(tri, n):
    """triangles in an order that walks over the skin. gives them, and the old number of every new point"""
    tri = np.asarray(tri).reshape(-1, 3)
    use = [[] for _ in range(n)]
    for i, t in enumerate(tri.tolist()):
        for a in t:
            use[a].append(i)
    left = [len(u) for u in use]
    seen = [0] * n
    done = [False] * len(tri)
    T = tri.tolist()
    out, dead = [], []
    clock, size, at, nxt = size0, size0, 0, 0
    while at >= 0:
        ring = []
        for i in use[at]:
            if done[i]:
                continue
            done[i] = True
            out.append(T[i])
            for a in T[i]:
                dead.append(a)
                ring.append(a)
                left[a] -= 1
                if clock - seen[a] > size:
                    seen[a] = clock
                    clock += 1
        best, at = -1, -1
        for a in ring:
            if left[a] > 0:
                p = clock - seen[a] if clock - seen[a] + 2 * left[a] <= size else 0
                if p > best:
                    best, at = p, a
        while at < 0 and dead:
            a = dead.pop()
            if left[a] > 0:
                at = a
        while at < 0 and nxt < n:
            if left[nxt] > 0:
                at = nxt
            nxt += 1
    out = np.array(out)
    old, new = [], {}
    for a in out.ravel().tolist():
        if a not in new:
            new[a] = len(old)
            old.append(a)
    return np.array([new[a] for a in out.ravel().tolist()]).reshape(-1, 3), np.array(old)


size0 = 20


def planes(z):
    z = z.astype(np.uint16)
    return (z & 255).astype(np.uint8).tobytes() + (z >> 8).astype(np.uint8).tobytes()


def steps(a, mul=1, top=None):
    """a: whole numbers, one row for every point. mul: what they are multiplied with after reading"""
    a = np.asarray(a).astype(np.int64)
    d = np.diff(a, axis=0, prepend=np.zeros((1, a.shape[1]), np.int64))
    z = ((d << 1) ^ (d >> 63)).T.ravel()
    assert z.max() < 65536
    return (BIG, planes(z), a.shape, mul) if z.max() > 255 else (SMALL, z.astype(np.uint8).tobytes(), a.shape, mul)


def net(tri):
    """0 stands for a point that was not there before, 1 for the newest one, 2 for the one before it, and so on"""
    out, top = [], 0
    for a in np.asarray(tri).ravel().tolist():
        out.append(top - a)
        top += a == top
    return NET, planes(np.array(out)), np.asarray(tri).shape, 1


def raw(b):
    return RAW, b, (len(b), 1), 1


def save(path, head, parts):
    """one file: how long the list is, the list, the numbers"""
    at, blob, info = 0, [], {}
    for k, (kind, b, (n, m), mul) in parts.items():
        info[k] = [at, len(b), int(n), int(m), kind, mul]
        blob.append(b)
        at += len(b)
    h = json.dumps({**head, "parts": info}, separators=(",", ":")).encode()
    os.makedirs(os.path.dirname(path), exist_ok=True)
    b = struct.pack("<I", len(h)) + h + b"".join(blob)
    with open(path, "wb") as f:
        f.write(b)
    big = {k: len(gzip.compress(q[1], 9)) for k, q in parts.items()}
    print("written", path, len(b), "bytes,", len(gzip.compress(b, 9)), "on the way", {k: v for k, v in big.items() if v > 1500}, flush=True)

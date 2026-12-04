"""Procedural photoreal moon -> art/moon.webp (transparent background).
Sphere rendered orthographically, supersampled 2x. Surface from 3D value-noise fBm (no seams),
maria as darker basalt plains, craters (bowl, rim, central peak, bright ejecta + rays on young ones),
lit with a lunar-Lambert blend so it looks flat-bright like the real moon, a soft terminator,
and faint bluish earthshine on the night side."""
import sys
import numpy as np
from PIL import Image

OUT = sys.argv[1]
S, FINAL = 1800, 900
rng = np.random.default_rng(11)

ys, xs = np.mgrid[0:S, 0:S].astype(np.float64)
x = (xs + .5) / S * 2 - 1
y = (ys + .5) / S * 2 - 1
r2 = x * x + y * y
inside = r2 <= 1.0
z = np.sqrt(np.clip(1 - r2, 0, 1))
P = np.stack([x, -y, z], -1)             # world: y up, z toward viewer

# ---------- 3D value noise ----------
def _hash(ix, iy, iz, seed):
    h = (ix.astype(np.uint64) * np.uint64(0x9E3779B1) ^ iy.astype(np.uint64) * np.uint64(0x85EBCA77)
         ^ iz.astype(np.uint64) * np.uint64(0xC2B2AE3D) ^ np.uint64(seed * 0x27D4EB2F))
    h ^= h >> np.uint64(15); h *= np.uint64(0x2C1B3C6D); h &= np.uint64(0xFFFFFFFF)
    h ^= h >> np.uint64(12); h *= np.uint64(0x297A2D39); h &= np.uint64(0xFFFFFFFF)
    h ^= h >> np.uint64(15)
    return (h & np.uint64(0xFFFFFF)).astype(np.float64) / float(0xFFFFFF)

def vnoise(p, seed):
    i = np.floor(p).astype(np.int64)
    f = p - i
    u = f * f * f * (f * (f * 6 - 15) + 10)   # quintic fade
    ix, iy, iz = (i[..., k] + 4096 for k in range(3))
    out = 0
    for dx in (0, 1):
        wx = u[..., 0] if dx else 1 - u[..., 0]
        for dy in (0, 1):
            wy = u[..., 1] if dy else 1 - u[..., 1]
            for dz in (0, 1):
                wz = u[..., 2] if dz else 1 - u[..., 2]
                out = out + wx * wy * wz * _hash(ix + dx, iy + dy, iz + dz, seed)
    return out

def fbm(p, freq, octaves, seed, gain=.5, lac=2.03):
    amp, tot, norm = 1., 0., 0.
    for o in range(octaves):
        tot = tot + amp * vnoise(p * freq, seed + o * 17)
        norm += amp; amp *= gain; freq *= lac
    return tot / norm

pts = P[inside]
print('noise...', flush=True)
warp = np.stack([fbm(pts, 2.2, 4, 101), fbm(pts, 2.2, 4, 202), fbm(pts, 2.2, 4, 303)], -1) - .5
maria_n = fbm(pts + .55 * warp + np.array([3.1, -1.7, .4]), 1.05, 7, 5)
maria = np.clip((maria_n - .535) / .055, 0, 1); maria = maria * maria * (3 - 2 * maria)
detail = fbm(pts, 9.0, 5, 31)
grain = fbm(pts, 70.0, 3, 77)

albedo = np.zeros((S, S)); H = np.zeros((S, S)); bright = np.zeros((S, S))
albedo[inside] = .60 - .27 * maria + .09 * (detail - .5) + .06 * (grain - .5)
maria_map = np.zeros((S, S)); maria_map[inside] = maria
H[inside] = .0025 * (grain - .5) + .006 * (detail - .5)

# ---------- craters ----------
print('craters...', flush=True)
N = 5200
R = np.clip(.0028 * (rng.pareto(1.25, N) + 1), .0028, .12)
v = rng.normal(size=(N, 3)); v /= np.linalg.norm(v, axis=1, keepdims=True)
keep = v[:, 2] > -.05
v, R = v[keep], R[keep]
young = rng.random(len(R)) < .10
age = rng.random(len(R)) ** .7
age[young] = 0
order = np.argsort(-R)                   # big first, small craters overprint
up = np.array([0., 1., 0.])
for k in order:
    c, Rk = v[k], R[k]
    reach = Rk * (7.0 if (young[k] and Rk > .02) else 2.4)
    cx, cy = (c[0] + 1) / 2 * S, (1 - c[1]) / 2 * S
    half = int(reach * S / 2) + 3
    x0, x1 = max(int(cx) - half, 0), min(int(cx) + half, S)
    y0, y1 = max(int(cy) - half, 0), min(int(cy) + half, S)
    if x1 <= x0 or y1 <= y0: continue
    sub_in = inside[y0:y1, x0:x1]
    if not sub_in.any(): continue
    q = P[y0:y1, x0:x1]
    dot = np.clip(q @ c, -1, 1)
    t = np.arccos(dot) / Rk
    e1 = np.cross(c, up); e1 /= np.linalg.norm(e1) + 1e-9; e2 = np.cross(c, e1)
    d = q - c
    az = np.arctan2(d @ e2, d @ e1)
    wob = sum(rng.uniform(.004, .014) * np.sin(m * az + rng.uniform(0, 6.3)) for m in (3, 5, 8))
    t = t * (1 + wob)
    a = age[k]
    depth, rim, rw = .17 * Rk * (1 - .8 * a), .05 * Rk * (1 - .85 * a), .22 + .25 * a
    if Rk > .04:                                  # complex crater: soft floor, smooth wall
        wall = np.clip((t - .5) / .5, 0, 1); wall = wall * wall * (3 - 2 * wall)
        hk = np.where(t < 1, -depth * (1 - wall), 0)
    else:                                         # simple crater: a smooth bowl
        hk = np.where(t < 1, -depth * (1 - t * t), 0)
    hk += rim * np.exp(-((t - 1) / rw) ** 2)
    hk += .02 * Rk * (1 - a) * np.exp(-np.maximum(t - 1, 0) / .7)
    if Rk > .035 and a < .5: hk += .05 * Rk * np.exp(-(t / .14) ** 2)
    win = np.clip((reach / Rk - t) / .8, 0, 1); win = win * win * (3 - 2 * win)
    hk = hk * win
    H[y0:y1, x0:x1] += np.where(sub_in, hk, 0)
    if young[k]:
        b = .09 * np.exp(-((t - 1.0) / .7) ** 2)
        if Rk > .02:
            rays = np.zeros_like(az)
            for _ in range(rng.integers(7, 12)):
                a0, wdt = rng.uniform(-np.pi, np.pi), rng.uniform(.08, .2)
                rays += np.exp(-((np.angle(np.exp(1j * (az - a0)))) / wdt) ** 2) * rng.uniform(.4, 1)
            mottle = .6 + .4 * np.sin(t * rng.uniform(2, 4) + az * 3)
            b += .07 * np.clip(rays, 0, 1.2) * mottle * np.where(t > 1, np.exp(-(t - 1) / 2.2), 0)
        bright[y0:y1, x0:x1] += np.where(sub_in, b * win, 0)
    else:
        bright[y0:y1, x0:x1] += np.where(sub_in, -.02 * np.exp(-(t / .8) ** 4), 0)

albedo = np.clip(albedo + bright, .08, 1.0)

# ---------- shading ----------
print('shading...', flush=True)
gy, gx = np.gradient(H)
scale = S / 2.0
sx, sy = gx * scale * z, gy * scale * z          # image-space slopes, damped toward the limb
n = np.stack([P[..., 0] - sx * 1.0, P[..., 1] + sy * 1.0, P[..., 2]], -1)
n /= np.linalg.norm(n, axis=-1, keepdims=True) + 1e-9
L = np.array([-.70, .30, .65]); L /= np.linalg.norm(L)
mu0 = np.clip(n @ L, 0, None)
mu = np.clip(z, 1e-3, None)
ls = 2 * mu0 / (mu0 + mu + 1e-6)
geo = np.clip(P @ L, -1, 1)
shadow = np.ones((S, S))
elev = np.arcsin(np.clip(geo, 0, 1))
stepx, stepy = -L[0], L[1]                       # toward the light in image space (y down)
norm = np.hypot(stepx, stepy); stepx, stepy = stepx / norm, stepy / norm
for k in range(1, 60):
    dist = k * 1.6
    sh = np.roll(np.roll(H, int(round(-stepy * dist)), 0), int(round(-stepx * dist)), 1)
    rise = (sh - H) / (dist * 2 / S)
    shadow = np.minimum(shadow, np.clip(1 - (rise - np.tan(elev)) * 6, 0, 1))
I = albedo * (.30 * mu0 + .70 * ls * .58) * (.25 + .75 * shadow)
I *= np.clip((geo + .015) / .08, 0, 1)
earth = .010 * albedo * np.clip(1 - np.clip(geo * 8, 0, 1), 0, 1) * mu
tint_r = .965 + .03 * (1 - maria_map); tint_b = 1.0 + .03 * maria_map
rgb = np.stack([I * tint_r + earth * .55, I * .975 + earth * .70, I * tint_b + earth * 1.0], -1)
rgb = np.clip(rgb * 1.22, 0, 1) ** (1 / 2.2)
alpha = inside.astype(np.float64)
img = np.dstack([rgb * alpha[..., None], alpha])     # premultiplied for clean downscale
im = Image.fromarray((img * 255).astype(np.uint8), 'RGBa').resize((FINAL, FINAL), Image.LANCZOS).convert('RGBA')
im.save(OUT, 'WEBP', quality=86, method=6)
im.save(OUT.replace('.webp', '-check.png'))
print('saved', OUT)

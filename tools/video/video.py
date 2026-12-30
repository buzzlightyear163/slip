# SLIP launch video: animates the layers from layers.js. 1920x1080, 30 fps, about 17.6 s, no sound.
import json, os, subprocess, sys
from PIL import Image
L = "/home/claude/slip/video/layers"; OUTD = "/home/claude/slip/video/out"; os.makedirs(OUTD, exist_ok=True)
FPS, WID, HEI = 30, 1920, 1080
meta = json.load(open(f"{L}/meta.json"))
_c = {}
def load(n, crop=False):
    k = (n, crop)
    if k not in _c:
        im = Image.open(f"{L}/{n}.png").convert("RGBA")
        if crop:
            b = im.getbbox(); _c[k] = (im.crop(b), b[0], b[1])
        else: _c[k] = (im, 0, 0)
    return _c[k]
def clamp(v, a=0., b=1.): return max(a, min(b, v))
def prog(t, a, b): return clamp((t - a) / (b - a)) if b > a else float(t >= a)
def eo(p): return 1 - (1 - p) ** 3
def eio(p): return 4 * p ** 3 if p < .5 else 1 - (-2 * p + 2) ** 3 / 2
def fade(im, a):
    if a >= 1: return im
    im = im.copy(); im.putalpha(im.getchannel("A").point(lambda v: int(v * a))); return im
def put(frame, im, x, y, a=1.):
    if a <= 0: return
    im = fade(im, a); x, y = int(round(x)), int(round(y))
    l, t = max(0, x), max(0, y); r, b = min(WID, x + im.width), min(HEI, y + im.height)
    if r <= l or b <= t: return
    frame.alpha_composite(im.crop((l - x, t - y, r - x, b - y)), (l, t))
def layer(frame, n, a=1., dx=0, dy=0):  # a full-canvas layer, drawn cropped
    im, x, y = load(n, True); put(frame, im, x + dx, y + dy, a)
def bg(n): return load(n)[0].copy()

# ---------- scene 1: the hook (first frame already says something, it is the thumbnail) ----------
def s1(t):
    f = bg("bg_light"); layer(f, "hook1")
    p = eo(prog(t, .55, 1.0)); layer(f, "hook2", p, dy=34 * (1 - p)); return f

# ---------- scene 2: the slip gets filled ----------
C = meta["card"]; CX, CY = 960 - (C["cardX"] + C["cardW"] / 2), 520 - (C["cardY"] + C["cardH"] / 2)
counts = meta["counts"]
def card_img(v):
    base = load("card_base")[0].copy(); base.alpha_composite(load(f"card_dyn_{v}")[0]); return base
def s2(t):
    f = bg("bg_light")
    p = eo(prog(t, .15, .55)); layer(f, "step1", p, dy=18 * (1 - p))
    i = int(clamp((t - 1.0) * FPS, 0, len(counts) - 1)); im = card_img(counts[i])
    p = prog(t, .2, .95); e = eo(p); s = .93 + .07 * e
    if s < 1:
        w, h = int(im.width * s), int(im.height * s); im = im.resize((w, h), Image.BICUBIC)
    cx, cy = CX + C["w"] / 2, CY + C["h"] / 2
    put(f, im, cx - im.width / 2, cy - im.height / 2 + 70 * (1 - e), clamp(p * 1.8))
    p = eo(prog(t, 2.3, 2.65)); a2 = prog(t, 3.05, 3.3)
    if a2 < 1: layer(f, "pill_copy", p * (1 - a2), dy=22 * (1 - p))
    if a2 > 0: layer(f, "pill_copied", a2)
    return f

# ---------- scene 3: send it in a chat, they open it ----------
TOP, LEFT, RIGHT = 200, 560, 1360
items = [  # name, y in the chat, appear time, align
    ("kai", 0, .35, "l"), ("b1", 52, .35, "l"), ("b2", 168, 1.0, "l"),
    ("out", 304, 1.8, "r"), ("toast", 834, 3.75, "r"), ("b3", 944, 4.6, "l")]
def scroll_at(t):
    s, prev = 0., 0.
    for n, y, at, _ in items:
        target = max(0., TOP + y + meta[n]["h"] - 1030)
        if target > prev:
            s = prev + (target - prev) * eio(prog(t, at, at + .5)); prev = target if t >= at else prev
            if t < at: break
    return s
_fadebar = None
def fadebar():
    global _fadebar
    if _fadebar is None:
        im = bg("bg_light").crop((0, 0, WID, 240)); a = im.getchannel("A")
        a.putdata([255 if y < 165 else int(255 * (1 - (y - 165) / 75)) for y in range(240) for _ in range(WID)]); im.putalpha(a); _fadebar = im
    return _fadebar
def s3(t):
    f = bg("bg_light"); sc = scroll_at(t)
    for n, y, at, al in items:
        p = prog(t, at, at + .32)
        if p <= 0: continue
        e = eo(p); m = meta[n]; pad = m["pad"]
        x = LEFT if al == "l" else RIGHT - m["w"]
        yy = TOP + y - sc + 26 * (1 - e); xx = x + (36 * (1 - e) if n == "out" else 0)
        if n == "out":
            c = prog(t, 3.4, 3.8)
            put(f, load("out")[0], xx - pad, yy - pad, clamp(p * 1.6) * (1 if c < 1 else 0) if c < 1 else 0)
            if c > 0: put(f, load("out_claimed")[0], xx - pad, yy - pad, c)
        else:  # the first messages step aside when the slip lands, so nothing sits half under the step label
            out = 1 - eio(prog(t, 3.9, 4.5)) if n in ("kai", "b1", "b2") else 1
            put(f, load(n)[0], xx - pad, yy - pad, clamp(p * 1.6) * out)
    put(f, fadebar(), 0, 0)
    p = eo(prog(t, .15, .5)); c = prog(t, 3.4, 3.7)
    if c < 1: layer(f, "step2", p * (1 - c), dy=18 * (1 - p))
    if c > 0: layer(f, "step3", c)
    return f

# ---------- scene 4: the end card ----------
def s4(t):
    f = bg("bg_violet")
    for n, a in (("end1", .45), ("end2", .8), ("end3", 1.1)):
        p = eo(prog(t, a, a + .45)); layer(f, n, p, dy=30 * (1 - p))
    return f

SCENES = [("s1", s1, 2.8, None, 0), ("s2", s2, 4.2, "s1", .35), ("s3", s3, 7.0, "s2", .4), ("s4", s4, 3.6, "s3", .5)]
D = {n: (fn, dur) for n, fn, dur, _, _ in SCENES}
def frame(n, t, prev, xf):
    fn, dur = D[n]; f = fn(t)
    if prev and t < xf:  # crossfade from the last frame of the scene before, inside this scene's file
        pf, pd = D[prev]; last = pf(pd - 1 / FPS); f = Image.blend(last, f, eio(t / xf))
    return f.convert("RGB")

def render(n, prev, xf):
    fn, dur = D[n]; N = int(round(dur * FPS)); tmp = f"{OUTD}/{n}.tmp.mp4"
    p = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{WID}x{HEI}", "-r", str(FPS), "-i", "-",
                          "-c:v", "libx264", "-crf", "18", "-preset", "veryfast", "-pix_fmt", "yuv420p", "-profile:v", "high", "-r", str(FPS), tmp], stdin=subprocess.PIPE)
    for i in range(N): p.stdin.write(frame(n, i / FPS, prev, xf).tobytes())
    p.stdin.close()
    if p.wait() == 0: os.replace(tmp, f"{OUTD}/{n}.mp4")
    else: sys.exit("ffmpeg failed on " + n)

if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else "all"
    if mode == "stills":
        for n, t in [("s1", 0), ("s1", 2.7), ("s2", 2.2), ("s2", 4.1), ("s3", 2.6), ("s3", 6.9), ("s4", 3.5)]:
            prev = dict((a, (c, d)) for a, _, _, c, d in SCENES)[n]
            frame(n, t, *prev).save(f"{OUTD}/still_{n}_{t}.jpg", quality=92)
        print("stills ok")
    else:
        for n, _, _, prev, xf in SCENES: render(n, prev, xf); print("rendered", n, flush=True)
        with open(f"{OUTD}/list.txt", "w") as fl: fl.write("".join(f"file '{n}.mp4'\n" for n, *_ in SCENES))
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", f"{OUTD}/list.txt", "-c", "copy", "-movflags", "+faststart", f"{OUTD}/slip-launch.tmp.mp4"], check=True)
        os.replace(f"{OUTD}/slip-launch.tmp.mp4", f"{OUTD}/slip-launch.mp4"); print("done")

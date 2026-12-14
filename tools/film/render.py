"""Six seconds of the recorded teardrop diagram, lit in RacketBrief colours."""
from math import cos, sin, tau
from pathlib import Path
import subprocess as sp

import cv2 as cv
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
SOURCE = Path(__file__).parent / "src/r5-shapes-and-how-we-rank.mp4"
OUT = ROOT / "app/public/films"
QA = ROOT / "screenshots-review/stage3/film"
FRAMES = 144
FPS = 24
cv.setNumThreads(2)


def mix(a, b, amount):
    return a + (b - a) * np.asarray(amount)[..., None]


def rgb(*values):
    return np.array(values, np.float32)


def byte(data):
    return np.clip(data, 0, 255).astype(np.uint8)


def diagram():
    """Lift just the teardrop from the first frame. Discard the card and all text."""
    cap = cv.VideoCapture(str(SOURCE))
    ok, frame = cap.read()
    cap.release()
    assert ok and frame.shape == (1920, 1080, 3)
    crop = frame[290:584, 700:890, ::-1]
    image = cv.resize(crop, None, fx=3, fy=3, interpolation=cv.INTER_CUBIC)
    # Use the captured silhouette including the open throat, not the drop shadow.
    mask = (cv.cvtColor(image, cv.COLOR_RGB2GRAY) < 144).astype(np.uint8)
    cv.circle(mask, (285, 291), 45, 1, -1)  # Fill the pale centre mark.
    mask = (cv.GaussianBlur(mask.astype(np.float32), (0, 0), 3) > .5).astype(np.uint8)
    depth = cv.distanceTransform(mask, cv.DIST_L2, 5) - cv.distanceTransform(1-mask, cv.DIST_L2, 5)
    depth = cv.GaussianBlur(depth, (0, 0), 2)
    y, x = np.indices(mask.shape, dtype=np.float32)
    x -= 285
    y -= 309
    # Retain the recorded blue diagonal and face pattern under a fine weave.
    base = cv.GaussianBlur(image.astype(np.float32), (0, 0), 2)
    # Crisp edges over the soft diagonal in the compressed recording.
    band = y - .43*x
    stripe = (abs(band+6) < 26) | (abs(band-40) < 4)
    carbon = 4 * np.sin((x+y)*.86) * np.cos((y-x)*.38)
    face = np.minimum(base, rgb(42, 65, 83)) * rgb(.68, .83, .96) + carbon[..., None]
    face = mix(face, rgb(185, 234, 43), stripe & (depth > 28))
    # Re-light the drilling with a dark inner edge and glints on the lower lip.
    for row in range(-4, 5):
        for col in range(-4, 5):
            cx, cy = 285 + col*46, 306 + row*46
            if depth[cy, cx] < 52:
                continue
            cv.circle(face, (cx, cy), 13, (6, 14, 21), -1)
            cv.ellipse(face, (cx, cy), (13, 13), 0, 16, 146, (104, 147, 158), 2)
            cv.circle(face, (cx, cy-2), 11, (1, 5, 12), -1)
    # Grip tape follows the handle. Smooth the rim into the recorded neck.
    tape = (y + x*.24) % 20
    grip = 4 + 29 * np.exp(-((x+10)/17)**2) + 17*np.exp(-((x+27)/5)**2)
    grip += (tape > 4)*13 + (tape < 2)*24
    face = mix(face, grip[..., None] * rgb(.66, .81, 1), y > 334)
    face = mix(face, rgb(197, 248, 45), ((y > 329) & (y < 340)) | ((y > 497) & (y < 503)))
    bevel = cv.Sobel(depth, cv.CV_32F, 1, 0) * .10 + cv.Sobel(depth, cv.CV_32F, 0, 1) * .07
    rim = np.clip((28-depth)/3, 0, 1) * (y < 334)
    face = mix(face, rgb(11, 29, 45), rim)
    face = mix(face, rgb(183, 239, 48), ((depth > 21) & (depth < 25) & (y < 245)))
    edge = np.exp(-((depth-6)/5)**2) + .23*np.exp(-((depth-16)/3)**2)
    face += (edge * np.maximum(0, bevel+.35))[..., None] * rgb(150, 198, 230)
    face += (edge * np.maximum(0, -bevel))[..., None] * rgb(38, 70, 91)
    # Distance from the right-facing edges for a shallow extrusion.
    column = np.arange(mask.shape[1])
    offset = column - np.maximum.accumulate(np.where(mask, column, -100), axis=1)
    side = rgb(6, 15, 26) + (np.exp(-((y+100)/120)**2)*.8 + np.exp(-((y-270)/60)**2)*.7)[..., None]*rgb(37, 65, 89)
    side[(offset > 10) & (offset < 15)] += rgb(150, 182, 22)
    return face, depth, x, y, offset, side


def racket(source, phase):
    face, depth, x, y, offset, side = source
    # A travelling softbox. Extrude the original edge away from the viewer.
    sweep = np.exp(-((x*.85 + y*.45 + 120 - 140*sin(phase))/108)**2)
    light = face + (sweep * (y < 323))[..., None] * rgb(22, 32, 35)
    light += (sweep * (depth < 19))[..., None] * rgb(44, 65, 74)
    alpha = np.clip(depth+.5, 0, 1)
    thick = 42+11*cos(phase)
    wall = side + np.clip(2-abs(offset-thick), 0, 1)[..., None]*rgb(62, 107, 131)
    visible = np.maximum(alpha, np.clip(thick-offset, 0, 1))
    return np.dstack([byte(mix(wall, light, alpha)), byte(255*visible)])


def court(w, h, px, py, scale):
    y, x = np.indices((h, w), dtype=np.float32)
    u, v = (x-px)/scale, (y-py)/scale
    base = rgb(5, 14, 29)
    # Pools of light and a pair of intersecting court markings.
    halo = np.exp(-((u-110)**2+(v+70)**2)/(385**2))
    rim = np.exp(-((u+170)**2+(v-40)**2)/(220**2))
    sky = base + halo[..., None]*rgb(3, 84, 109) + rim[..., None]*rgb(10, 38, 58)
    lane = (u + v*1.45)
    sky += np.exp(-((lane-137)/68)**2)[..., None]*rgb(4, 16, 23)
    for line in (lane+278, lane-394, v-.42*u-272):
        sky += np.clip(4-abs(line), 0, 1)[..., None]*rgb(13, 32, 37)
    # Fine, concentric marks around the focus of the light.
    d = np.sqrt(u*u+v*v)
    marks = (np.arctan2(v, u)*72/tau) % 1 < .08
    sky += np.clip(1-abs(d-262), 0, 1)[..., None]*rgb(18, 40, 40)
    sky += ((d > 266) & (d < 274) & marks)[..., None]*rgb(37, 66, 62)
    # A slight stipple breaks up the gradients without adding temporal noise.
    sky += np.random.default_rng(5).normal(0, .6, (h, w, 1))
    if w > h:
        fade = np.clip((u+615)/565, 0, 1)
    else:
        fade = np.clip((435-v)/300, 0, 1)
    return byte(mix(base, sky, fade))


def ball(r, phase):
    y, x = np.indices((2*r+2, 2*r+2), dtype=np.float32)
    x, y = (x-r)/r, (y-r)/r
    radial = x*x + y*y
    z = np.sqrt(np.maximum(0, 1-radial))
    shading = np.clip(.42*z-.48*x-.78*y, 0, 1)
    colour = mix(rgb(84, 124, 4), rgb(236, 255, 76), np.sqrt(shading))
    # Rotate the seam on the sphere.
    a = 2*phase + .7
    s, t = cos(a)*x+sin(a)*y, cos(a)*y-sin(a)*x
    seam = abs(s) - .33 - .93*t*t
    colour = mix(colour, rgb(248, 252, 220), np.clip(2.1-abs(seam)*r, 0, 1))
    colour += (1-z[..., None])**4 * rgb(46, 56, 34)
    colour += np.random.default_rng(9).normal(0, 7, (*z.shape, 1))
    return np.dstack([byte(colour), byte(255*np.clip((1-radial)*r*.5+.5, 0, 1))])


def over(image, layer):
    amount = layer[..., 3:4].astype(np.float32)/255
    image[:] = byte(image*(1-amount) + layer[..., :3]*amount)


def render(source, wide):
    w, h = (1280, 720) if wide else (640, 800)
    px, py, k = (979, 265, 1.) if wide else (376, 176, .72)
    backdrop = court(w, h, px, py, k)
    for n in range(FRAMES):
        # Ease through the closest and furthest points without stopping at the join.
        t = n * tau / FRAMES
        phase = t - .225*sin(2*t)
        frame = backdrop.copy()
        x, y = px + 10*k*sin(phase), py + 13*k*cos(phase)
        angle = 34+6*sin(phase) if wide else 53+5*sin(phase)
        transform = cv.getRotationMatrix2D((285, 309), -angle, k*.79)
        transform[:, 0] *= .87 - .055*cos(phase)
        transform[:, 2] = (x, y) - transform[:, :2] @ (285, 309)
        sprite = racket(source, phase)
        prop = cv.warpAffine(sprite, transform, (w, h), flags=cv.INTER_CUBIC)
        # The ball sweeps in front of the face, then passes behind it.
        def orbit(p):
            return (round(px+k*(-45+286*cos(p))), round(py+k*(30+110*sin(p)-83*cos(p))))
        a = phase+1.65
        path = np.array([orbit(t) for t in np.linspace(a-tau, a, 280)], np.int32)
        cv.polylines(frame, [path], True, (49, 126, 142), 1, cv.LINE_AA)
        # Draw each segment at its own depth to avoid popping through the edge.
        bx, by = orbit(a)
        r = round(k*(42+10*sin(a)))
        for front in (False, True):
            if front:
                over(frame, prop)
            for i in range(24):
                if (sin(a - (24-i)*tau/279) > 0) == front:
                    c = mix(rgb(49, 126, 142), rgb(199, 247, 55), (i+1)/24)
                    cv.line(frame, path[i-25], path[i-24], tuple(c.tolist()), 2, cv.LINE_AA)
            if (sin(a) > 0) == front:
                over(frame[by-r:by+r+2, bx-r:bx+r+2], ball(r, phase))
        yield frame


def encode(name, wide):
    size = "1280x720" if wide else "640x800"
    src = QA / f"{name}.rgb"
    base = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pixel_format", "rgb24",
            "-video_size", size, "-framerate", str(FPS), "-i", src, "-an", "-pix_fmt", "yuv420p"]
    formats = {
        "webm": ["-c:v", "libvpx-vp9", "-b:v", "975k" if wide else "510k", "-row-mt", "1", "-cpu-used", "2"],
        "mp4": ["-c:v", "libx264", "-crf", "24" if wide else "25", "-preset", "slow", "-movflags", "+faststart"],
        "avif": ["-frames:v", "1", "-c:v", "libaom-av1", "-crf", "30", "-still-picture", "1"],
        "webp": ["-frames:v", "1", "-c:v", "libwebp", "-quality", "82", "-compression_level", "6"],
    }
    for ext, args in formats.items():
        dest = OUT / f"light-{name}-v1.{ext}"
        if ext == "webm":
            args += ["-passlogfile", str(QA / name)]
            sp.run([*base, *args, "-pass", "1", "-f", "null", "-"], check=True)
            args += ["-pass", "2"]
        sp.run([*base, *args, dest], check=True)
        print(dest.name, dest.stat().st_size, flush=True)


if __name__ == "__main__":
    QA.mkdir(exist_ok=True, parents=True)
    OUT.mkdir(exist_ok=True, parents=True)
    source = diagram()
    for wide, name in [(False, "p"), (True, "w")]:
        with (QA / f"{name}.rgb").open("wb") as raw:
            for frame in render(source, wide):
                raw.write(frame.tobytes())
        encode(name, wide)

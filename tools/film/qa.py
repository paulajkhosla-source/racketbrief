"""Check the shipped files, including the join between frames 143 and 0."""
import json
import subprocess as sp

import cv2 as cv
import numpy as np

from render import FPS, FRAMES, OUT, QA

QA.mkdir(exist_ok=True, parents=True)
for crop, width, height, caps in [
    ("p", 640, 800, (425, 550, 25, 40)),
    ("w", 1280, 720, (800, 1200, 45, 70)),
]:
    first = []
    for ext, codec, cap in zip(("webm", "mp4", "avif", "webp"), ("vp9", "h264", "av1", "webp"), caps):
        path = OUT / f"light-{crop}-v1.{ext}"
        result = sp.check_output(["ffprobe", "-v", "error", "-count_frames", "-show_streams", "-of", "json", path])
        (QA / f"{path.name}.json").write_bytes(result)
        stream, = json.loads(result)["streams"]  # exactly one stream, no audio
        assert stream["codec_type"] == "video" and stream["codec_name"] == codec
        assert (stream["width"], stream["height"]) == (width, height)
        assert path.stat().st_size <= cap*1000
        print(path.name, path.stat().st_size, width, height, codec, stream["nb_read_frames"], "frames")
        movie = ext in ("mp4", "webm")
        assert int(stream["nb_read_frames"]) == (FRAMES if movie else 1)
        if movie:
            assert stream["r_frame_rate"] == f"{FPS}/1"
        frames = sp.check_output(["ffmpeg", "-v", "error", "-i", path, "-pix_fmt", "bgr24", "-f", "rawvideo", "-"])
        frames = np.frombuffer(frames, dtype=np.uint8).reshape(-1, height, width, 3)
        first.append(frames[0].copy())
        if movie:
            steps = [cv.norm(a, frames[i-1], cv.NORM_L1)/a.size for i, a in enumerate(frames)]
            print(f"  Mean absolute pixel change at join {steps[0]:.3f}, interior maximum {max(steps[1:]):.3f}")
            assert steps[0] <= 1.1 * max(steps[1:])
            thumbs = [cv.resize(f, (width//2, height//2), interpolation=cv.INTER_AREA) for f in frames[::12]]
            sheet = np.vstack([np.hstack(thumbs[i:i+3]) for i in range(0, 12, 3)])
            cv.imwrite(str(QA / f"{path.name}.jpg"), sheet)
        del frames
    for poster in first[2:]:
        for movie in first[:2]:
            assert cv.PSNR(poster, movie) > 30, "Poster differs from frame zero"

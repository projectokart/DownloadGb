"""
Remove the moving Snapchat watermark (ghost + "Snapchat" + @username) from a video.
v2: uses FSR patch-based inpainting (cv2.xphoto) -> much cleaner on textured backgrounds.
"""
import sys, subprocess, shutil
import cv2
import numpy as np

SWITCH_FRAME = 182
AREA = {0: (10, 55, 205, 210), 1: (330, 765, 530, 920)}
GHOST = {0: (15, 58, 100, 135), 1: (420, 765, 528, 848)}
CROP = {0: (40, 230, 0, 230), 1: (750, 940, 310, 540)}
TEXT_FREQ = 0.25
BRIGHT = 210
GHOST_SENS = 18
CRF = 16

def build_static_text_masks(src):
    cap = cv2.VideoCapture(src)
    h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT)); w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    acc = [np.zeros((h, w), np.float32) for _ in (0, 1)]
    n = [0, 0]; i = 0
    while True:
        ok, f = cap.read()
        if not ok: break
        g = cv2.cvtColor(f, cv2.COLOR_BGR2GRAY)
        k = 0 if i < SWITCH_FRAME else 1
        acc[k] += (g > BRIGHT); n[k] += 1; i += 1
    ell = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))
    masks = []
    for k in (0, 1):
        m = np.zeros((h, w), np.uint8)
        x0, y0, x1, y1 = AREA[k]
        freq = acc[k] / max(n[k], 1)
        m[y0:y1, x0:x1] = (freq[y0:y1, x0:x1] > TEXT_FREQ) * 255
        gx0, gy0, gx1, gy1 = GHOST[k]
        m[gy0:gy1, gx0:gx1] = 0
        masks.append(cv2.dilate(m, ell))
    return masks, w, h

def frame_mask(gray, k, static):
    m = static[k].copy()
    gx0, gy0, gx1, gy1 = GHOST[k]
    reg = gray[gy0:gy1, gx0:gx1]
    tophat = cv2.subtract(reg, cv2.medianBlur(reg, 25))
    gm = (tophat > GHOST_SENS).astype(np.uint8) * 255
    gm = cv2.dilate(gm, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
    m[gy0:gy1, gx0:gx1] = cv2.bitwise_or(m[gy0:gy1, gx0:gx1], gm)
    return m

def remove_watermark(frame, k, static, fast=False):
    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    mask = frame_mask(gray, k, static)
    y0, y1, x0, x1 = CROP[k]
    crop = frame[y0:y1, x0:x1].copy()
    m = mask[y0:y1, x0:x1]
    if fast:
        filled = cv2.inpaint(crop, m, 3, cv2.INPAINT_TELEA)
    else:
        filled = np.zeros_like(crop)
        cv2.xphoto.inpaint(crop, (m == 0).astype(np.uint8) * 255, filled, cv2.xphoto.INPAINT_FSR_FAST)
    a = cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), 1.0)[..., None]
    frame[y0:y1, x0:x1] = (filled * a + crop * (1 - a)).clip(0, 255).astype(np.uint8)
    return frame

def main():
    if len(sys.argv) < 3:
        print(__doc__); sys.exit(1)
    src, dst = sys.argv[1], sys.argv[2]
    test, fast = "--test" in sys.argv, "--fast" in sys.argv
    if not fast and not hasattr(cv2, "xphoto"):
        sys.exit("cv2.xphoto not found.")
    static, w, h = build_static_text_masks(src)
    cap = cv2.VideoCapture(src)
    fps = cap.get(cv2.CAP_PROP_FPS)
    total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    out = None; writer = None
    if not test:
        ffmpeg_bin = shutil.which("ffmpeg")
        if not ffmpeg_bin:
            try:
                import imageio_ffmpeg
                ffmpeg_bin = imageio_ffmpeg.get_ffmpeg_exe()
            except Exception:
                ffmpeg_bin = None
        if ffmpeg_bin:
            out = subprocess.Popen(
                [ffmpeg_bin, "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{w}x{h}", "-r", str(fps), "-i", "-", "-i", src, "-map", "0:v", "-map", "1:a?", "-c:v", "libx264", "-crf", str(CRF), "-pix_fmt", "yuv420p", "-c:a", "copy", "-shortest", dst],
                stdin=subprocess.PIPE)
        else:
            writer = cv2.VideoWriter(dst, cv2.VideoWriter_fourcc(*"mp4v"), fps, (w, h))
    i = 0
    while True:
        ok, frame = cap.read()
        if not ok: break
        k = 0 if i < SWITCH_FRAME else 1
        clean = remove_watermark(frame, k, static, fast)
        if out: out.stdin.write(clean.tobytes())
        else: writer.write(clean)
        if i % 30 == 0: print(f"frame {i}/{total}", flush=True)
        i += 1
    if out: out.stdin.close(); out.wait()
    if writer: writer.release()
    print("Done:", dst)

if __name__ == "__main__":
    main()

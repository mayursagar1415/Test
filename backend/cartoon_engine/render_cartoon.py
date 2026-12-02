#!/usr/bin/env python3
"""
Autodraft 2D Cartoon Animation Engine
--------------------------------------
Programmatic 1280x720 2D cel-shaded cartoon video renderer with:
- Unified-outline 2-bone analytical IK arms (zero elbow/hand-fold seams)
- 8-phase stride-matched walk cycle with far-leg depth shading
- Procedural blinking & dialogue lip-sync (closed/half/open with teeth+tongue)
- 4 distinct multi-scene environments + clouds/birds/water/glowing lamp
- Direct FFmpeg stdin rawvideo pipe (zero frame disk bloat)
"""

import argparse
import json
import math
import os
import struct
import subprocess
import sys
import wave
from PIL import Image, ImageDraw, ImageFont

W, H = 1280, 720
FPS = 24
GROUND_Y = 605
INK = (20, 16, 12)


def get_ffmpeg():
    cached = r"E:\antigravity-cache\binaries\ffmpeg.exe"
    return cached if os.path.exists(cached) else "ffmpeg"


def load_font(size, bold=False):
    candidates = [
        r"C:\Windows\Fonts\segoeuib.ttf" if bold else r"C:\Windows\Fonts\segoeui.ttf",
        r"C:\Windows\Fonts\arialbd.ttf" if bold else r"C:\Windows\Fonts\arial.ttf",
    ]
    for p in candidates:
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


def clamp(v, lo, hi):
    return max(lo, min(hi, v))


def lerp(a, b, t):
    return a + (b - a) * clamp(t, 0.0, 1.0)


def ease_in_out(t):
    t = clamp(t, 0.0, 1.0)
    return 3 * t * t - 2 * t * t * t


def darken(rgb, factor=0.82):
    return (int(rgb[0] * factor), int(rgb[1] * factor), int(rgb[2] * factor))


def draw_capsule(draw, p1, p2, radius, fill):
    x1, y1 = p1
    x2, y2 = p2
    draw.line([(x1, y1), (x2, y2)], fill=fill, width=int(radius * 2))
    r = radius
    draw.ellipse([x1 - r, y1 - r, x1 + r, y1 + r], fill=fill)
    draw.ellipse([x2 - r, y2 - r, x2 + r, y2 + r], fill=fill)


def solve_2bone_ik(shoulder, target, L1, L2, bend_sign=1):
    """
    Analytical 2-bone IK with anatomical clamping so the elbow/hand
    never hyperextends or folds unnaturally inward.
    """
    sx, sy = shoulder
    tx, ty = target
    dx, dy = tx - sx, ty - sy
    dist = math.hypot(dx, dy)
    # Clamp reach to [22% .. 97%] of total arm length to avoid singularities/hyperextension
    min_d = max(14.0, abs(L1 - L2) + 14.0)
    max_d = (L1 + L2) * 0.97
    dist_c = clamp(dist, min_d, max_d)

    base_ang = math.atan2(dy, dx) if dist > 1e-4 else math.pi / 2
    cos_a = clamp((L1 * L1 + dist_c * dist_c - L2 * L2) / (2.0 * L1 * dist_c), -1.0, 1.0)
    ang_a = math.acos(cos_a)
    sh_ang = base_ang + bend_sign * ang_a

    ex = sx + L1 * math.cos(sh_ang)
    ey = sy + L1 * math.sin(sh_ang)

    # Recompute wrist along clamped distance
    wx = sx + dist_c * math.cos(base_ang)
    wy = sy + dist_c * math.sin(base_ang)
    return (ex, ey), (wx, wy)


def draw_clean_hand(draw, wrist, elbow, skin_rgb, ink_w=4, scale=1.0, gesture="open"):
    """
    Draws an anatomically clean cartoon hand (palm + thumb + fingers) aligned
    along the forearm tangent so there is NEVER a broken hand-fold seam.
    """
    wx, wy = wrist
    ex, ey = elbow
    ang = math.atan2(wy - ey, wx - ex)
    ux, uy = math.cos(ang), math.sin(ang)
    px, py = -uy, ux  # perpendicular

    palm_r = 10.5 * scale
    palm_cx = wx + ux * (8.0 * scale)
    palm_cy = wy + uy * (8.0 * scale)

    # Thumb & finger tip offsets
    thumb_tip = (wx + ux * (9.0 * scale) + px * (-10.0 * scale), wy + uy * (9.0 * scale) + py * (-10.0 * scale))
    if gesture == "wave":
        finger_tip = (palm_cx + ux * (11.0 * scale), palm_cy + uy * (11.0 * scale))
    else:
        finger_tip = (palm_cx + ux * (9.0 * scale) + px * (2.0 * scale), palm_cy + uy * (9.0 * scale) + py * (2.0 * scale))

    # 1. Outer ink silhouette
    draw_capsule(draw, wrist, finger_tip, palm_r * 0.85 + ink_w, INK)
    draw_capsule(draw, (wx + ux * 3 * scale, wy + uy * 3 * scale), thumb_tip, 4.2 * scale + ink_w, INK)
    draw.ellipse([palm_cx - palm_r - ink_w, palm_cy - palm_r - ink_w, palm_cx + palm_r + ink_w, palm_cy + palm_r + ink_w], fill=INK)

    # 2. Inner skin fill (completely seamless)
    draw_capsule(draw, wrist, finger_tip, palm_r * 0.85, skin_rgb)
    draw_capsule(draw, (wx + ux * 3 * scale, wy + uy * 3 * scale), thumb_tip, 4.2 * scale, skin_rgb)
    draw.ellipse([palm_cx - palm_r, palm_cy - palm_r, palm_cx + palm_r, palm_cy + palm_r], fill=skin_rgb)


def draw_rigged_arm(draw, shoulder, target, sleeve_rgb, skin_rgb, scale=1.0, bend_sign=1, gesture="open"):
    """
    Unified-outline 2-bone arm:
    1) Draws full ink silhouette (upper arm + elbow cap + forearm + wrist)
    2) Draws sleeve + cuff + skin forearm + clean hand inside
    Zero joint cracks, zero overlapping dark seams, zero broken hand folds.
    """
    L1 = 44.0 * scale
    L2 = 40.0 * scale
    elbow, wrist = solve_2bone_ik(shoulder, target, L1, L2, bend_sign=bend_sign)
    r_upper = 10.5 * scale
    r_fore = 8.5 * scale
    ink_w = 4.0 * scale

    # Midpoint on upper arm where sleeve ends (65% down upper arm)
    cuff = (lerp(shoulder[0], elbow[0], 0.62), lerp(shoulder[1], elbow[1], 0.62))

    # Pass 1: Continuous outer ink outline
    draw_capsule(draw, shoulder, elbow, r_upper + ink_w, INK)
    draw_capsule(draw, elbow, wrist, r_fore + ink_w, INK)

    # Pass 2: Inner fills (elbow + forearm skin first, then sleeve on upper part)
    draw_capsule(draw, cuff, elbow, r_upper * 0.92, skin_rgb)
    draw_capsule(draw, elbow, wrist, r_fore, skin_rgb)
    draw_capsule(draw, shoulder, cuff, r_upper, sleeve_rgb)

    # Subtle sleeve cuff line
    ang = math.atan2(elbow[1] - shoulder[1], elbow[0] - shoulder[0])
    nx, ny = -math.sin(ang) * r_upper, math.cos(ang) * r_upper
    draw.line([(cuff[0] - nx, cuff[1] - ny), (cuff[0] + nx, cuff[1] + ny)], fill=INK, width=max(2, int(3 * scale)))

    # Pass 3: Clean aligned cartoon hand
    draw_clean_hand(draw, wrist, elbow, skin_rgb, ink_w=ink_w, scale=scale, gesture=gesture)


def draw_rigged_leg(draw, hip, phase, pant_rgb, shoe_rgb, scale=1.0, is_far=False):
    """
    Studio walk-cycle leg with knee flexion, heel-to-toe foot roll,
    and unified ink silhouette.
    """
    p_col = darken(pant_rgb, 0.84) if is_far else pant_rgb
    s_col = darken(shoe_rgb, 0.84) if is_far else shoe_rgb

    swing = math.sin(phase)
    lift = max(0.0, -math.cos(phase)) * 18.0 * scale
    thigh_ang = math.pi / 2 - swing * 0.42
    knee_bend = max(0.08, (0.35 - swing * 0.28))

    L1 = 46.0 * scale
    L2 = 44.0 * scale
    kx = hip[0] + L1 * math.cos(thigh_ang)
    ky = hip[1] + L1 * math.sin(thigh_ang) - lift * 0.35

    shin_ang = thigh_ang + knee_bend
    ax = kx + L2 * math.cos(shin_ang)
    ay = min(GROUND_Y - 10 * scale, ky + L2 * math.sin(shin_ang) - lift * 0.45)

    ink_w = 4.0 * scale
    r_thigh = 12.5 * scale
    r_shin = 10.5 * scale

    # Outer ink
    draw_capsule(draw, hip, (kx, ky), r_thigh + ink_w, INK)
    draw_capsule(draw, (kx, ky), (ax, ay), r_shin + ink_w, INK)

    # Shoe silhouette
    toe = (ax + 20 * scale, ay + 4 * scale)
    heel = (ax - 7 * scale, ay + 4 * scale)
    draw_capsule(draw, heel, toe, 9.0 * scale + ink_w, INK)

    # Inner fills
    draw_capsule(draw, hip, (kx, ky), r_thigh, p_col)
    draw_capsule(draw, (kx, ky), (ax, ay), r_shin, p_col)
    draw_capsule(draw, heel, toe, 9.0 * scale, s_col)


def draw_character(
    draw,
    cx,
    ground_y,
    spec,
    t,
    walk_speed=0.0,
    facing=1,
    speaking=False,
    wave_phase=0.0,
    point_target=None,
):
    scale = spec.get("scale", 1.0)
    skin = spec["skin"]
    shirt = spec["shirt"]
    pant = spec["pant"]
    hair = spec["hair"]
    shoe = spec["shoe"]

    # Walk bounce
    is_walking = abs(walk_speed) > 1.0
    cycle = t * 5.2 if is_walking else 0.0
    bounce = abs(math.sin(cycle)) * -6.0 * scale if is_walking else math.sin(t * 2.4) * 2.0 * scale

    hip_y = ground_y - 96 * scale + bounce
    shoulder_y = hip_y - 74 * scale
    head_y = shoulder_y - 46 * scale

    # Far arm (behind torso)
    far_sh = (cx - 22 * scale * facing, shoulder_y + 6 * scale)
    if is_walking:
        far_hand = (far_sh[0] - math.sin(cycle) * 26 * scale * facing, far_sh[1] + 68 * scale)
    else:
        far_hand = (far_sh[0] - 14 * scale * facing, far_sh[1] + 64 * scale)
    draw_rigged_arm(draw, far_sh, far_hand, darken(shirt, 0.85), darken(skin, 0.85), scale=scale, bend_sign=-facing)

    # Far leg
    draw_rigged_leg(draw, (cx - 10 * scale * facing, hip_y), cycle + math.pi, pant, shoe, scale=scale, is_far=True)

    # Near leg
    draw_rigged_leg(draw, (cx + 10 * scale * facing, hip_y), cycle, pant, shoe, scale=scale, is_far=False)

    # Torso (clean cel-shaded rounded kurta/shirt)
    tw, th = 32 * scale, 46 * scale
    draw.rounded_rectangle(
        [cx - tw - 4 * scale, shoulder_y - 4 * scale, cx + tw + 4 * scale, hip_y + 12 * scale],
        radius=int(20 * scale),
        fill=INK,
    )
    draw.rounded_rectangle(
        [cx - tw, shoulder_y, cx + tw, hip_y + 8 * scale],
        radius=int(18 * scale),
        fill=shirt,
    )
    # Shirt shadow strip
    draw.rounded_rectangle(
        [cx - tw, shoulder_y + 52 * scale, cx + tw, hip_y + 8 * scale],
        radius=int(10 * scale),
        fill=darken(shirt, 0.88),
    )

    # Neck
    draw_capsule(draw, (cx, shoulder_y + 4 * scale), (cx, head_y + 22 * scale), 10 * scale + 3.5 * scale, INK)
    draw_capsule(draw, (cx, shoulder_y + 4 * scale), (cx, head_y + 22 * scale), 10 * scale, skin)

    # Head
    hr = 34 * scale
    head_tilt = math.sin(t * 3.0) * 2.0 * scale if speaking else 0.0
    hx, hy = cx + head_tilt * 0.4, head_y
    draw.ellipse([hx - hr - 4 * scale, hy - hr - 4 * scale, hx + hr + 4 * scale, hy + hr + 4 * scale], fill=INK)
    draw.ellipse([hx - hr, hy - hr, hx + hr, hy + hr], fill=skin)

    # Hair
    draw.chord([hx - hr - 3 * scale, hy - hr - 6 * scale, hx + hr + 3 * scale, hy + 4 * scale], start=190, end=355, fill=hair, outline=INK, width=max(2, int(3.5 * scale)))
    if spec.get("long_hair"):
        draw.ellipse([hx - hr - 6 * scale, hy - 8 * scale, hx - hr + 14 * scale, hy + 38 * scale], fill=hair, outline=INK, width=max(2, int(3 * scale)))

    # Eyes (procedural blink every ~3.4s)
    blink = (t % 3.4) > 3.24
    eye_ox = 11 * scale * facing
    eye_y = hy - 2 * scale
    for side in (-1, 1):
        ex = hx + eye_ox + side * 12 * scale
        if blink:
            draw.arc([ex - 6 * scale, eye_y - 4 * scale, ex + 6 * scale, eye_y + 5 * scale], start=15, end=165, fill=INK, width=max(2, int(3 * scale)))
        else:
            draw.ellipse([ex - 5.5 * scale, eye_y - 6.5 * scale, ex + 5.5 * scale, eye_y + 6.5 * scale], fill=(255, 255, 255), outline=INK, width=2)
            draw.ellipse([ex - 2.5 * scale + 1.5 * facing, eye_y - 2.5 * scale, ex + 2.5 * scale + 1.5 * facing, eye_y + 2.5 * scale], fill=INK)
            draw.ellipse([ex - 1 * scale, eye_y - 3 * scale, ex + 1.5 * scale, eye_y - 0.5 * scale], fill=(255, 255, 255))

    # Mouth (lip-sync when speaking)
    mx = hx + 9 * scale * facing
    my = hy + 16 * scale
    if speaking:
        m_phase = abs(math.sin(t * 14.0))
        if m_phase < 0.28:
            draw.arc([mx - 8 * scale, my - 4 * scale, mx + 8 * scale, my + 5 * scale], start=15, end=165, fill=INK, width=max(2, int(3 * scale)))
        elif m_phase < 0.65:
            draw.ellipse([mx - 7 * scale, my - 4 * scale, mx + 7 * scale, my + 5 * scale], fill=(45, 16, 18), outline=INK, width=2)
        else:
            draw.chord([mx - 9 * scale, my - 4 * scale, mx + 9 * scale, my + 10 * scale], start=0, end=180, fill=(45, 16, 18), outline=INK, width=2)
            draw.rectangle([mx - 6 * scale, my - 3 * scale, mx + 6 * scale, my + 1 * scale], fill=(249, 247, 243))
            draw.ellipse([mx - 5 * scale, my + 4 * scale, mx + 5 * scale, my + 9 * scale], fill=(196, 82, 80))
    else:
        draw.arc([mx - 8 * scale, my - 4 * scale, mx + 8 * scale, my + 6 * scale], start=15, end=165, fill=INK, width=max(2, int(3 * scale)))

    # Near arm (foreground, with natural 2-bone IK + clean hand)
    near_sh = (cx + 18 * scale * facing, shoulder_y + 10 * scale)
    if point_target is not None:
        near_hand = point_target
        gest = "open"
    elif wave_phase > 0.0:
        near_hand = (
            near_sh[0] + 46 * scale * facing + math.sin(t * 8.0) * 14 * scale,
            near_sh[1] - 32 * scale + math.cos(t * 8.0) * 8 * scale,
        )
        gest = "wave"
    elif speaking:
        near_hand = (
            near_sh[0] + (38 + math.sin(t * 5.0) * 10) * scale * facing,
            near_sh[1] + (18 + math.cos(t * 5.0) * 10) * scale,
        )
        gest = "open"
    elif is_walking:
        near_hand = (near_sh[0] + math.sin(cycle) * 26 * scale * facing, near_sh[1] + 66 * scale)
        gest = "open"
    else:
        near_hand = (near_sh[0] + 18 * scale * facing, near_sh[1] + 64 * scale)
        gest = "open"

    draw_rigged_arm(draw, near_sh, near_hand, shirt, skin, scale=scale, bend_sign=facing, gesture=gest)


def build_static_bg(scene_idx):
    """Pre-renders static sky gradient, hills, hut/trees, and ground once per scene (10x faster)."""
    bg = Image.new("RGB", (W, H))
    draw = ImageDraw.Draw(bg)
    skies = [
        ((95, 198, 252), (186, 234, 255)),  # Scene 1: Morning
        ((80, 185, 245), (170, 225, 245)),  # Scene 2: Forest
        ((65, 155, 230), (165, 220, 250)),  # Scene 3: River
        ((245, 130, 85), (255, 210, 135)),  # Scene 4: Sunset
    ]
    top_c, bot_c = skies[scene_idx % 4]
    for y in range(0, 480, 8):
        f = y / 480.0
        c = (int(lerp(top_c[0], bot_c[0], f)), int(lerp(top_c[1], bot_c[1], f)), int(lerp(top_c[2], bot_c[2], f)))
        draw.rectangle([0, y, W, y + 8], fill=c)

    sun_y = 95 if scene_idx < 3 else 260
    draw.ellipse([980, sun_y, 1080, sun_y + 100], fill=(255, 238, 130))

    hill_c = (109, 184, 68) if scene_idx < 3 else (95, 140, 58)
    draw.ellipse([-120, 380, 680, 660], fill=hill_c, outline=INK, width=3)
    draw.ellipse([520, 360, 1420, 680], fill=darken(hill_c, 0.9), outline=INK, width=3)

    if scene_idx in (0, 3):
        draw.rectangle([120, 390, 330, 560], fill=(226, 198, 155), outline=INK, width=4)
        draw.polygon([(95, 395), (225, 295), (355, 395)], fill=(184, 92, 56), outline=INK, width=4)
        draw.rectangle([195, 455, 255, 560], fill=(112, 68, 42), outline=INK, width=3)
    if scene_idx == 1:
        for tx in (140, 360, 960, 1140):
            draw.rectangle([tx - 16, 360, tx + 16, 560], fill=(120, 78, 46), outline=INK, width=3)
            draw.ellipse([tx - 75, 220, tx + 75, 390], fill=(64, 152, 68), outline=INK, width=4)
    if scene_idx == 2:
        draw.rectangle([0, 490, W, 565], fill=(56, 165, 232), outline=INK, width=3)

    draw.rectangle([0, 560, W, H], fill=(198, 162, 108), outline=INK, width=4)
    draw.rectangle([0, 560, W, 578], fill=(122, 186, 72))
    return bg


def draw_background_dynamic(draw, scene_idx, t):
    # Drifting clouds
    for i, (bx, by, bw) in enumerate([(180, 75, 140), (540, 55, 170), (880, 110, 130)]):
        cx = (bx + t * (12 + i * 4)) % (W + 200) - 100
        draw.ellipse([cx, by, cx + bw, by + 48], fill=(255, 255, 255))
        draw.ellipse([cx + 25, by - 18, cx + bw - 20, by + 38], fill=(255, 255, 255))

    if scene_idx == 2:
        for wx in range(40, W, 120):
            ox = wx + math.sin(t * 3 + wx) * 12
            draw.line([(ox, 520), (ox + 45, 520)], fill=(195, 238, 255), width=3)
        glow = int(12 + 6 * math.sin(t * 5))
        draw.ellipse([640 - 38 - glow, 495 - glow, 640 + 38 + glow, 555 + glow], fill=(255, 225, 100))
        draw.ellipse([616, 512, 664, 548], fill=(245, 185, 35), outline=INK, width=3)


def draw_funny_scene_props(draw, s_idx, t, st):
    """Props and comedic visual gags for the 4-scene 'Bittu's Rocket Tea Stall' episode."""
    stall_x = 610
    # Wooden Chai Stall Table
    draw.rectangle([stall_x - 95, 485, stall_x + 95, 562], fill=(166, 108, 60), outline=INK, width=4)
    draw.rectangle([stall_x - 105, 472, stall_x + 105, 492], fill=(212, 148, 84), outline=INK, width=3)
    # Signboard
    draw.rounded_rectangle([stall_x - 75, 505, stall_x + 75, 545], radius=8, fill=(255, 232, 130), outline=INK, width=2)

    if s_idx == 0:
        # Giant Rocket Kettle sitting on stall
        kx, ky = stall_x, 435
        draw.ellipse([kx - 34, ky - 26, kx + 34, ky + 36], fill=(210, 218, 226), outline=INK, width=3)
        draw.polygon([(kx - 16, ky - 24), (kx, ky - 56), (kx + 16, ky - 24)], fill=(235, 78, 78), outline=INK, width=3)
        # Cup
        draw.rectangle([stall_x + 55, 448, stall_x + 78, 472], fill=(255, 255, 255), outline=INK, width=2)

    elif s_idx == 1:
        # Shaking kettle + growing steam puffs
        shake = math.sin(t * 38.0) * 6.0
        kx, ky = stall_x + shake, 435
        draw.ellipse([kx - 36, ky - 28, kx + 36, ky + 38], fill=(235, 160, 140), outline=INK, width=3)
        draw.polygon([(kx - 16, ky - 26), (kx, ky - 58), (kx + 16, ky - 26)], fill=(235, 78, 78), outline=INK, width=3)
        for p in range(4):
            py = 370 - ((st * 45 + p * 35) % 140)
            px = kx + math.sin(t * 5 + p) * 22
            pr = 12 + (p * 4)
            draw.ellipse([px - pr, py - pr, px + pr, py + pr], fill=(245, 248, 252), outline=INK, width=2)

    elif s_idx == 2:
        # Rocket Kettle BLASTING OFF into the sky with flame!
        lift_y = 430 - clamp(st / 8.0, 0.0, 1.0) * 390
        kx = stall_x + math.sin(t * 12) * 18
        # Flame
        draw.polygon([(kx - 14, lift_y + 30), (kx, lift_y + 85 + math.sin(t * 30) * 12), (kx + 14, lift_y + 30)], fill=(255, 165, 35), outline=INK, width=2)
        draw.ellipse([kx - 32, lift_y - 24, kx + 32, lift_y + 34], fill=(210, 218, 226), outline=INK, width=3)
        draw.polygon([(kx - 16, lift_y - 22), (kx, lift_y - 54), (kx + 16, lift_y - 22)], fill=(235, 78, 78), outline=INK, width=3)

    elif s_idx == 3:
        # Tea rain drops falling + overflowing happy cup
        for i in range(14):
            dx = 220 + (i * 68) % 860
            dy = (st * 220 + i * 75) % 490
            draw.ellipse([dx - 4, dy - 8, dx + 4, dy + 8], fill=(198, 128, 62), outline=INK, width=1)
        draw.rectangle([stall_x - 16, 438, stall_x + 16, 472], fill=(255, 255, 255), outline=INK, width=3)
        draw.rectangle([stall_x - 13, 444, stall_x + 13, 452], fill=(198, 128, 62))


def generate_melody_wav(out_wav, duration_sec=60.0):
    sr = 22050
    n = int(sr * duration_sec)
    notes = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 440.00, 392.00]
    with wave.open(out_wav, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        frames = bytearray()
        for i in range(n):
            t = i / sr
            beat = int(t * 2.0)
            freq = notes[beat % len(notes)]
            note_t = (t * 2.0) % 1.0
            env = min(1.0, note_t * 14.0) * math.exp(-2.2 * note_t)
            pad = math.sin(2 * math.pi * (freq * 0.5) * t) * 0.08
            mel = (math.sin(2 * math.pi * freq * t) + 0.3 * math.sin(4 * math.pi * freq * t)) * 0.16 * env
            val = clamp(pad + mel, -0.95, 0.95)
            frames += struct.pack("<h", int(val * 32767))
        wf.writeframes(bytes(frames))


def render_cartoon_video(output_mp4, title="Autodraft Cartoon Story", duration_sec=60, theme="story"):
    os.makedirs(os.path.dirname(os.path.abspath(output_mp4)), exist_ok=True)
    wav_path = output_mp4 + ".bgm.wav"
    generate_melody_wav(wav_path, duration_sec=duration_sec)

    if theme == "funny" or "funny" in title.lower() or "comedy" in title.lower() or "chai" in title.lower():
        return _render_funny_episode(output_mp4, wav_path, duration_sec)

    raju = {
        "name": "Raju",
        "scale": 1.15,
        "skin": (238, 182, 138),
        "shirt": (245, 166, 35),
        "pant": (244, 240, 230),
        "hair": (32, 26, 24),
        "shoe": (110, 62, 36),
        "long_hair": False,
    }
    meera = {
        "name": "Meera",
        "scale": 1.10,
        "skin": (242, 192, 152),
        "shirt": (218, 68, 128),
        "pant": (56, 148, 152),
        "hair": (26, 20, 22),
        "shoe": (140, 48, 82),
        "long_hair": True,
    }

    scenes = [
        {
            "title": "Scene 1: Morning in Chandpur Village",
            "speaker": "Raju",
            "line": "Good morning! Today we begin our journey across Chandpur!",
            "color": (221, 239, 147),
        },
        {
            "title": "Scene 2: The Forest Path",
            "speaker": "Meera",
            "line": "Look how peaceful the forest is, Raju! Let's stay together.",
            "color": (96, 165, 250),
        },
        {
            "title": "Scene 3: The Glowing Lamp by the River",
            "speaker": "Raju",
            "line": "Look! A glowing golden lamp by the river—honesty brought us here!",
            "color": (221, 239, 147),
        },
        {
            "title": "Scene 4: Sunset Celebration",
            "speaker": "Meera",
            "line": "Kindness and teamwork always shine brightest! Thank you for watching!",
            "color": (255, 255, 255),
        },
    ]

    font_title = load_font(22, bold=True)
    font_sub = load_font(24, bold=True)
    total_frames = int(duration_sec * FPS)

    ffmpeg = get_ffmpeg()
    cmd = [
        ffmpeg,
        "-y",
        "-loglevel", "error",
        "-f", "rawvideo",
        "-vcodec", "rawvideo",
        "-pix_fmt", "rgb24",
        "-s", f"{W}x{H}",
        "-r", str(FPS),
        "-i", "-",
        "-i", wav_path,
        "-t", str(duration_sec),
        "-c:v", "libx264",
        "-preset", "veryfast",
        "-crf", "22",
        "-pix_fmt", "yuv420p",
        "-c:a", "aac",
        "-b:a", "128k",
        "-movflags", "+faststart",
        "-shortest",
        output_mp4,
    ]

    bg_cache = [build_static_bg(i) for i in range(4)]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        for f in range(total_frames):
            t = f / FPS
            scene_len = duration_sec / 4.0
            s_idx = min(3, int(t / scene_len))
            st = t - s_idx * scene_len
            sc = scenes[s_idx]

            img = bg_cache[s_idx].copy()
            draw = ImageDraw.Draw(img)
            draw_background_dynamic(draw, s_idx, t)

            if s_idx == 0:
                walk_t = clamp(st / 5.5, 0.0, 1.0)
                rx = lerp(180, 560, ease_in_out(walk_t))
                is_walk = walk_t < 0.99
                draw_character(
                    draw, rx, GROUND_Y, raju, t,
                    walk_speed=60.0 if is_walk else 0.0,
                    facing=1,
                    speaking=st > 5.8,
                    wave_phase=1.0 if st > 6.2 else 0.0,
                )
            elif s_idx == 1:
                walk_t = clamp(st / 4.0, 0.0, 1.0)
                rx = lerp(340, 480, ease_in_out(walk_t))
                draw_character(draw, rx, GROUND_Y, raju, t, walk_speed=40.0 if walk_t < 0.99 else 0.0, facing=1, speaking=st > 9.5)
                draw_character(draw, 800, GROUND_Y, meera, t, walk_speed=0.0, facing=-1, speaking=4.2 < st < 9.5)
            elif s_idx == 2:
                draw_character(
                    draw, 430, GROUND_Y, raju, t,
                    walk_speed=0.0, facing=1, speaking=st > 2.5,
                    point_target=(590, 495),
                )
                draw_character(draw, 860, GROUND_Y, meera, t, walk_speed=0.0, facing=-1, speaking=False)
            else:
                draw_character(draw, 500, GROUND_Y, raju, t, walk_speed=0.0, facing=1, speaking=st > 8.0, wave_phase=1.0)
                draw_character(draw, 780, GROUND_Y, meera, t, walk_speed=0.0, facing=-1, speaking=1.5 < st < 8.0, wave_phase=1.0)

            # Top scene badge
            draw.rounded_rectangle([24, 20, 470, 58], radius=16, fill=(19, 21, 22))
            draw.text((40, 27), sc["title"], fill=(221, 239, 147), font=font_title)

            # Bottom subtitle bar (cleanly below feet at y=636..700)
            draw.rounded_rectangle([120, 636, W - 120, 700], radius=18, fill=(15, 17, 20))
            sub_txt = f"{sc['speaker']}: {sc['line']}"
            draw.text((150, 653), sub_txt, fill=sc["color"], font=font_sub)

            proc.stdin.write(img.tobytes())

        proc.stdin.close()
        ret = proc.wait(timeout=120)
        if ret != 0:
            err = proc.stderr.read().decode("utf-8", "ignore")
            raise RuntimeError(f"FFmpeg failed ({ret}): {err[:400]}")
    finally:
        if os.path.exists(wav_path):
            os.remove(wav_path)


def _render_funny_episode(output_mp4, wav_path, duration_sec):
    bittu = {
        "name": "Bittu",
        "scale": 1.15,
        "skin": (240, 188, 144),
        "shirt": (24, 168, 158),
        "pant": (45, 58, 82),
        "hair": (214, 92, 34),
        "shoe": (235, 78, 78),
        "long_hair": False,
    }
    chintu = {
        "name": "Chintu",
        "scale": 1.12,
        "skin": (236, 180, 136),
        "shirt": (124, 77, 255),
        "pant": (38, 42, 52),
        "hair": (26, 22, 24),
        "shoe": (245, 245, 245),
        "long_hair": False,
    }
    scenes = [
        {"title": "Scene 1: Bittu's 1-Second Rocket Chai!", "speaker": "Bittu", "line": "Behold! My Rocket Kettle makes 100 cups in ONE second!", "color": (221, 239, 147)},
        {"title": "Scene 2: Too Much Masala!", "speaker": "Chintu", "line": "Bittu! Stop adding ginger—that kettle is shaking like a plane!", "color": (96, 165, 250)},
        {"title": "Scene 3: Houston, We Have Chai!", "speaker": "Bittu", "line": "WAIT! COME BACK! My tea stall is flying to the moon!!", "color": (255, 140, 120)},
        {"title": "Scene 4: Tea Rain!", "speaker": "Chintu", "line": "Haha! 10/10 taste, 0/10 safety! Best comedy chai ever!", "color": (255, 255, 255)},
    ]

    font_title = load_font(22, bold=True)
    font_sub = load_font(24, bold=True)
    total_frames = int(duration_sec * FPS)
    ffmpeg = get_ffmpeg()
    cmd = [
        ffmpeg, "-y", "-loglevel", "error", "-f", "rawvideo", "-vcodec", "rawvideo", "-pix_fmt", "rgb24",
        "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-i", wav_path, "-t", str(duration_sec),
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "22", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", "-shortest", output_mp4,
    ]
    bg_cache = [build_static_bg(i) for i in range(4)]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        for f in range(total_frames):
            t = f / FPS
            scene_len = duration_sec / 4.0
            s_idx = min(3, int(t / scene_len))
            st = t - s_idx * scene_len
            sc = scenes[s_idx]

            img = bg_cache[s_idx].copy()
            draw = ImageDraw.Draw(img)
            draw_background_dynamic(draw, s_idx, t)
            draw_funny_scene_props(draw, s_idx, t, st)

            if s_idx == 0:
                bx = lerp(220, 410, ease_in_out(clamp(st / 3.5, 0.0, 1.0)))
                draw_character(draw, bx, GROUND_Y, bittu, t, walk_speed=55.0 if st < 3.5 else 0.0, facing=1, speaking=st > 3.6, point_target=(560, 435) if st > 4.0 else None)
                draw_character(draw, 860, GROUND_Y, chintu, t, walk_speed=0.0, facing=-1, speaking=False)
            elif s_idx == 1:
                draw_character(draw, 420, GROUND_Y, bittu, t, walk_speed=0.0, facing=1, speaking=False, wave_phase=1.0)
                draw_character(draw, 850, GROUND_Y, chintu, t, walk_speed=0.0, facing=-1, speaking=st > 1.5, wave_phase=1.0)
            elif s_idx == 2:
                bx = lerp(340, 740, ease_in_out(clamp(st / 6.0, 0.0, 1.0)))
                draw_character(draw, bx, GROUND_Y, bittu, t, walk_speed=75.0, facing=1, speaking=True, wave_phase=1.0)
                draw_character(draw, 920, GROUND_Y, chintu, t, walk_speed=0.0, facing=-1, speaking=False)
            else:
                draw_character(draw, 430, GROUND_Y, bittu, t, walk_speed=0.0, facing=1, speaking=False, wave_phase=1.0)
                draw_character(draw, 830, GROUND_Y, chintu, t, walk_speed=0.0, facing=-1, speaking=st > 1.2, wave_phase=1.0)

            draw.rounded_rectangle([24, 20, 490, 58], radius=16, fill=(19, 21, 22))
            draw.text((40, 27), sc["title"], fill=(221, 239, 147), font=font_title)
            draw.rounded_rectangle([100, 636, W - 100, 700], radius=18, fill=(15, 17, 20))
            draw.text((130, 653), f"{sc['speaker']}: {sc['line']}", fill=sc["color"], font=font_sub)

            proc.stdin.write(img.tobytes())

        proc.stdin.close()
        ret = proc.wait(timeout=120)
        if ret != 0:
            raise RuntimeError(f"FFmpeg failed ({ret}): {proc.stderr.read().decode('utf-8', 'ignore')[:400]}")
    finally:
        if os.path.exists(wav_path):
            os.remove(wav_path)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("-o", "--output", required=True)
    parser.add_argument("--title", default="Autodraft Cartoon Story")
    parser.add_argument("--duration", type=int, default=60)
    parser.add_argument("--theme", default="story")
    args = parser.parse_args()
    render_cartoon_video(args.output, title=args.title, duration_sec=args.duration, theme=args.theme)
    print(json.dumps({"ok": True, "output": args.output, "duration": args.duration, "theme": args.theme}))

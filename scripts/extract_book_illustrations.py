#!/usr/bin/env python3
"""
Extract original textbook illustrations directly from book_source/smart_kids_4.pdf
into clean 512x512 WebP assets centered on #FAF9F6 for Smart Kids 4 (Units 1-6).

Usage:
  python scripts/extract_book_illustrations.py
  python scripts/extract_book_illustrations.py --dpi 300
  python scripts/extract_book_illustrations.py --overwrite-ai   # also replace the 12 AI storybook assets

Requirements:
  pip install pymupdf pillow
"""

from __future__ import annotations

import argparse
import json
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import Dict, List, Tuple

import pymupdf
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageOps

PROJECT_ROOT = Path(__file__).resolve().parent.parent
PDF_PATH = PROJECT_ROOT / "book_source" / "smart_kids_4.pdf"
PUBLIC_ASSETS_DIR = PROJECT_ROOT / "public" / "assets"
AI_MANIFEST_PATH = PROJECT_ROOT / "scripts" / ".generated_ai_manifest.json"

TARGET_SIZE = 512
WEBP_QUALITY = 85
BG_RGB = (250, 249, 246)  # #FAF9F6


@dataclass(frozen=True)
class CropSpec:
    rel_path: str  # e.g. "unit2/dentist.webp"
    pdf_page: int  # 1-based page number in smart_kids_4.pdf
    box: Tuple[float, float, float, float]  # normalized (x0, y0, x1, y1)
    framed: bool = False  # True for full comic/story scene panels


# Verified normalized bounding boxes measured against smart_kids_4.pdf (Units 1-6)
CROP_SPECS: List[CropSpec] = [
    # ==================== UNIT 1 (Occupations 1) ====================
    # Vocabs (PDF p.4) — kept for completeness (AI storybook versions preserved by default)
    CropSpec("unit1/student.webp", 4, (0.09, 0.27, 0.28, 0.44)),
    CropSpec("unit1/teacher.webp", 4, (0.31, 0.27, 0.60, 0.44)),
    CropSpec("unit1/engineer.webp", 4, (0.61, 0.27, 0.89, 0.44)),
    CropSpec("unit1/doctor.webp", 4, (0.08, 0.51, 0.28, 0.69)),
    CropSpec("unit1/nurse.webp", 4, (0.35, 0.51, 0.58, 0.69)),
    CropSpec("unit1/pilot.webp", 4, (0.61, 0.51, 0.90, 0.69)),
    # Actions (PDF p.6)
    CropSpec("unit1/work.webp", 6, (0.07, 0.20, 0.30, 0.335)),
    CropSpec("unit1/build.webp", 6, (0.35, 0.20, 0.56, 0.335)),
    CropSpec("unit1/fix.webp", 6, (0.64, 0.20, 0.84, 0.335)),
    CropSpec("unit1/plant.webp", 6, (0.06, 0.39, 0.30, 0.53)),
    CropSpec("unit1/bake.webp", 6, (0.35, 0.39, 0.59, 0.53)),
    CropSpec("unit1/care.webp", 6, (0.64, 0.39, 0.85, 0.53)),
    # Phonics fl / cl / bl (PDF p.5)
    CropSpec("unit1/flag.webp", 5, (0.02, 0.23, 0.21, 0.38)),
    CropSpec("unit1/flame.webp", 5, (0.28, 0.23, 0.45, 0.38)),
    CropSpec("unit1/flap.webp", 5, (0.52, 0.23, 0.76, 0.38)),
    CropSpec("unit1/flute.webp", 5, (0.78, 0.23, 0.99, 0.38)),
    CropSpec("unit1/clock.webp", 5, (0.04, 0.528, 0.19, 0.67)),
    CropSpec("unit1/clam.webp", 5, (0.27, 0.528, 0.47, 0.67)),
    CropSpec("unit1/clap.webp", 5, (0.54, 0.528, 0.74, 0.67)),
    CropSpec("unit1/cliff.webp", 5, (0.80, 0.528, 0.99, 0.67)),
    CropSpec("unit1/black.webp", 5, (0.02, 0.840, 0.21, 0.97)),
    CropSpec("unit1/blade.webp", 5, (0.25, 0.840, 0.48, 0.97)),
    CropSpec("unit1/block.webp", 5, (0.52, 0.840, 0.74, 0.97)),
    CropSpec("unit1/blue.webp", 5, (0.78, 0.840, 0.99, 0.97)),
    # Conversation & Story (PDF p.3, p.9)
    CropSpec("unit1/conversation_home.webp", 3, (0.15, 0.17, 0.92, 0.56), framed=True),
    CropSpec("unit1/story_peacock_crane.webp", 9, (0.10, 0.22, 0.91, 0.58), framed=True),
    CropSpec("unit1/story_crane_sky.webp", 9, (0.48, 0.22, 0.91, 0.47), framed=True),

    # ==================== UNIT 2 (Occupations 2) ====================
    # Vocabs (PDF p.12)
    CropSpec("unit2/dentist.webp", 12, (0.08, 0.27, 0.28, 0.43)),
    CropSpec("unit2/cook.webp", 12, (0.32, 0.27, 0.60, 0.43)),
    CropSpec("unit2/mechanic.webp", 12, (0.65, 0.27, 0.92, 0.43)),
    CropSpec("unit2/singer.webp", 12, (0.08, 0.52, 0.26, 0.70)),
    CropSpec("unit2/farmer.webp", 12, (0.37, 0.52, 0.56, 0.70)),
    CropSpec("unit2/policeman.webp", 12, (0.70, 0.52, 0.88, 0.70)),
    # Actions (PDF p.14)
    CropSpec("unit2/bathe.webp", 14, (0.11, 0.19, 0.32, 0.315)),
    CropSpec("unit2/brush.webp", 14, (0.39, 0.19, 0.56, 0.315)),
    CropSpec("unit2/comb.webp", 14, (0.68, 0.19, 0.83, 0.315)),
    CropSpec("unit2/shave.webp", 14, (0.14, 0.355, 0.31, 0.49)),
    CropSpec("unit2/sweep.webp", 14, (0.40, 0.355, 0.57, 0.49)),
    CropSpec("unit2/mop.webp", 14, (0.68, 0.355, 0.81, 0.49)),
    # Phonics br / cr / fr (PDF p.13)
    CropSpec("unit2/bride.webp", 13, (0.07, 0.255, 0.20, 0.395)),
    CropSpec("unit2/brake.webp", 13, (0.26, 0.255, 0.45, 0.395)),
    CropSpec("unit2/brave.webp", 13, (0.49, 0.255, 0.74, 0.395)),
    CropSpec("unit2/brick.webp", 13, (0.74, 0.255, 0.97, 0.395)),
    CropSpec("unit2/crab.webp", 13, (0.04, 0.548, 0.24, 0.675)),
    CropSpec("unit2/crack.webp", 13, (0.26, 0.548, 0.48, 0.675)),
    CropSpec("unit2/crane.webp", 13, (0.51, 0.548, 0.74, 0.675)),
    CropSpec("unit2/crib.webp", 13, (0.78, 0.548, 0.95, 0.675)),
    CropSpec("unit2/frog.webp", 13, (0.045, 0.831, 0.26, 0.955)),
    CropSpec("unit2/frame.webp", 13, (0.28, 0.831, 0.47, 0.955)),
    CropSpec("unit2/front.webp", 13, (0.52, 0.831, 0.75, 0.955)),
    CropSpec("unit2/frost.webp", 13, (0.75, 0.831, 0.94, 0.955)),
    # Conversation & Story (PDF p.11, p.17)
    CropSpec("unit2/conversation_phone.webp", 11, (0.03, 0.14, 0.92, 0.50), framed=True),
    CropSpec("unit2/story_wolf_goat.webp", 17, (0.14, 0.22, 0.87, 0.58), framed=True),

    # ==================== UNIT 3 (My Things) ====================
    # Vocabs (PDF p.20)
    CropSpec("unit3/camera.webp", 20, (0.09, 0.255, 0.28, 0.38)),
    CropSpec("unit3/bicycle.webp", 20, (0.33, 0.24, 0.60, 0.38)),
    CropSpec("unit3/watch.webp", 20, (0.68, 0.24, 0.85, 0.38)),
    CropSpec("unit3/computer.webp", 20, (0.06, 0.45, 0.30, 0.58)),
    CropSpec("unit3/wallet.webp", 20, (0.39, 0.45, 0.54, 0.58)),
    CropSpec("unit3/cell_phone.webp", 20, (0.65, 0.45, 0.88, 0.58)),
    # Actions (PDF p.22)
    CropSpec("unit3/buy.webp", 22, (0.11, 0.228, 0.28, 0.34)),
    CropSpec("unit3/sell.webp", 22, (0.36, 0.21, 0.55, 0.34)),
    CropSpec("unit3/taste.webp", 22, (0.64, 0.21, 0.82, 0.34)),
    CropSpec("unit3/smell.webp", 22, (0.09, 0.39, 0.31, 0.525)),
    CropSpec("unit3/feed.webp", 22, (0.37, 0.39, 0.56, 0.525)),
    CropSpec("unit3/cook_action.webp", 22, (0.64, 0.39, 0.84, 0.52)),
    # Phonics gl / sl / pl (PDF p.21)
    CropSpec("unit3/glass.webp", 21, (0.05, 0.23, 0.18, 0.385)),
    CropSpec("unit3/globe.webp", 21, (0.29, 0.23, 0.44, 0.385)),
    CropSpec("unit3/glove.webp", 21, (0.55, 0.23, 0.72, 0.385)),
    CropSpec("unit3/glue.webp", 21, (0.78, 0.23, 0.98, 0.385)),
    CropSpec("unit3/slide.webp", 21, (0.036, 0.525, 0.24, 0.655)),
    CropSpec("unit3/sled.webp", 21, (0.26, 0.525, 0.48, 0.655)),
    CropSpec("unit3/slice.webp", 21, (0.51, 0.525, 0.74, 0.655)),
    CropSpec("unit3/slim.webp", 21, (0.80, 0.525, 0.99, 0.655)),
    CropSpec("unit3/plane.webp", 21, (0.055, 0.82, 0.23, 0.93)),
    CropSpec("unit3/plant.webp", 21, (0.33, 0.815, 0.44, 0.93)),
    CropSpec("unit3/plate.webp", 21, (0.54, 0.815, 0.72, 0.93)),
    CropSpec("unit3/plum.webp", 21, (0.80, 0.815, 0.95, 0.93)),
    # Conversation & Story (PDF p.19, p.25)
    CropSpec("unit3/conversation_restaurant.webp", 19, (0.05, 0.08, 0.96, 0.45), framed=True),
    CropSpec("unit3/story_miser.webp", 25, (0.12, 0.28, 0.90, 0.58), framed=True),

    # ==================== UNIT 4 (Sports) ====================
    # Vocabs (PDF p.28)
    CropSpec("unit4/baseball.webp", 28, (0.07, 0.26, 0.28, 0.43)),
    CropSpec("unit4/basketball.webp", 28, (0.30, 0.26, 0.60, 0.43)),
    CropSpec("unit4/ice_skating.webp", 28, (0.63, 0.26, 0.88, 0.43)),
    CropSpec("unit4/skiing.webp", 28, (0.08, 0.52, 0.28, 0.69)),
    CropSpec("unit4/soccer.webp", 28, (0.36, 0.52, 0.56, 0.69)),
    CropSpec("unit4/swimming.webp", 28, (0.62, 0.52, 0.89, 0.69)),
    # Actions (PDF p.30)
    CropSpec("unit4/ride.webp", 30, (0.14, 0.20, 0.29, 0.325)),
    CropSpec("unit4/skate.webp", 30, (0.40, 0.20, 0.56, 0.325)),
    CropSpec("unit4/ski.webp", 30, (0.67, 0.20, 0.83, 0.325)),
    CropSpec("unit4/hike.webp", 30, (0.14, 0.365, 0.29, 0.495)),
    CropSpec("unit4/sail.webp", 30, (0.41, 0.365, 0.55, 0.495)),
    CropSpec("unit4/hop.webp", 30, (0.68, 0.365, 0.82, 0.495)),
    # Phonics dr / pr / tr (PDF p.29)
    CropSpec("unit4/drum.webp", 29, (0.12, 0.345, 0.27, 0.46)),
    CropSpec("unit4/dragon.webp", 29, (0.31, 0.345, 0.48, 0.46)),
    CropSpec("unit4/dress.webp", 29, (0.56, 0.345, 0.68, 0.46)),
    CropSpec("unit4/drive.webp", 29, (0.73, 0.345, 0.92, 0.46)),
    CropSpec("unit4/prize.webp", 29, (0.14, 0.575, 0.25, 0.69)),
    CropSpec("unit4/press.webp", 29, (0.34, 0.575, 0.49, 0.69)),
    CropSpec("unit4/price.webp", 29, (0.55, 0.575, 0.69, 0.69)),
    CropSpec("unit4/print.webp", 29, (0.75, 0.575, 0.91, 0.69)),
    CropSpec("unit4/truck.webp", 29, (0.115, 0.826, 0.29, 0.925)),
    CropSpec("unit4/trace.webp", 29, (0.33, 0.826, 0.50, 0.925)),
    CropSpec("unit4/track.webp", 29, (0.53, 0.826, 0.71, 0.925)),
    CropSpec("unit4/trumpet.webp", 29, (0.74, 0.826, 0.902, 0.925)),
    # Conversation & Story (PDF p.27, p.33)
    CropSpec("unit4/conversation_ball.webp", 27, (0.04, 0.52, 0.93, 0.88), framed=True),
    CropSpec("unit4/story_crow_pitcher.webp", 33, (0.25, 0.29, 0.87, 0.59), framed=True),

    # ==================== UNIT 5 (Drinks) ====================
    # Vocabs (PDF p.36)
    CropSpec("unit5/milk.webp", 36, (0.12, 0.24, 0.31, 0.38)),
    CropSpec("unit5/juice.webp", 36, (0.40, 0.24, 0.58, 0.38)),
    CropSpec("unit5/tea.webp", 36, (0.68, 0.24, 0.83, 0.38)),
    CropSpec("unit5/coffee.webp", 36, (0.10, 0.44, 0.30, 0.57)),
    CropSpec("unit5/water.webp", 36, (0.42, 0.44, 0.56, 0.57)),
    CropSpec("unit5/soda.webp", 36, (0.69, 0.44, 0.83, 0.57)),
    # Actions (PDF p.38)
    CropSpec("unit5/burn.webp", 38, (0.09, 0.20, 0.28, 0.33)),
    CropSpec("unit5/hurt.webp", 38, (0.40, 0.20, 0.57, 0.33)),
    CropSpec("unit5/cut.webp", 38, (0.69, 0.20, 0.88, 0.33)),
    CropSpec("unit5/break.webp", 38, (0.14, 0.38, 0.27, 0.505)),
    CropSpec("unit5/fall.webp", 38, (0.41, 0.38, 0.60, 0.505)),
    CropSpec("unit5/slip.webp", 38, (0.68, 0.38, 0.92, 0.505)),
    # Phonics -ay / sn / st (PDF p.37)
    CropSpec("unit5/hay.webp", 37, (0.12, 0.355, 0.29, 0.465)),
    CropSpec("unit5/play.webp", 37, (0.33, 0.355, 0.49, 0.465)),
    CropSpec("unit5/pray.webp", 37, (0.57, 0.355, 0.69, 0.465)),
    CropSpec("unit5/tray.webp", 37, (0.74, 0.355, 0.94, 0.465)),
    CropSpec("unit5/snake.webp", 37, (0.18, 0.585, 0.30, 0.70)),
    CropSpec("unit5/snack.webp", 37, (0.45, 0.585, 0.61, 0.70)),
    CropSpec("unit5/snore.webp", 37, (0.71, 0.585, 0.91, 0.70)),
    CropSpec("unit5/stone.webp", 37, (0.17, 0.842, 0.36, 0.94)),
    CropSpec("unit5/stove.webp", 37, (0.48, 0.842, 0.61, 0.94)),
    CropSpec("unit5/stop.webp", 37, (0.72, 0.842, 0.92, 0.94)),
    # Conversation & Story (PDF p.35, p.41)
    CropSpec("unit5/conversation_hungry.webp", 35, (0.05, 0.14, 0.94, 0.51), framed=True),
    CropSpec("unit5/story_fisherman_sprat.webp", 41, (0.13, 0.28, 0.91, 0.58), framed=True),

    # ==================== UNIT 6 (At the park) ====================
    # Vocabs (PDF p.44)
    CropSpec("unit6/bench.webp", 44, (0.09, 0.27, 0.29, 0.41)),
    CropSpec("unit6/pond.webp", 44, (0.36, 0.27, 0.58, 0.41)),
    CropSpec("unit6/tree.webp", 44, (0.63, 0.27, 0.93, 0.41)),
    CropSpec("unit6/slide.webp", 44, (0.07, 0.49, 0.32, 0.67)),
    CropSpec("unit6/swing.webp", 44, (0.35, 0.49, 0.57, 0.67)),
    CropSpec("unit6/seesaw.webp", 44, (0.62, 0.49, 0.96, 0.67)),
    # Actions (PDF p.46)
    CropSpec("unit6/relax.webp", 46, (0.13, 0.21, 0.29, 0.33)),
    CropSpec("unit6/exercise.webp", 46, (0.39, 0.21, 0.55, 0.33)),
    CropSpec("unit6/kick.webp", 46, (0.66, 0.21, 0.81, 0.33)),
    CropSpec("unit6/bounce.webp", 46, (0.13, 0.37, 0.31, 0.51)),
    CropSpec("unit6/pull.webp", 46, (0.37, 0.39, 0.60, 0.51)),
    CropSpec("unit6/push.webp", 46, (0.63, 0.39, 0.86, 0.51)),
    # Phonics -ng / sm / sw (PDF p.45)
    CropSpec("unit6/king.webp", 45, (0.15, 0.335, 0.27, 0.455)),
    CropSpec("unit6/ring.webp", 45, (0.36, 0.335, 0.46, 0.455)),
    CropSpec("unit6/long.webp", 45, (0.52, 0.352, 0.73, 0.455)),
    CropSpec("unit6/song.webp", 45, (0.78, 0.352, 0.92, 0.455)),
    CropSpec("unit6/smile.webp", 45, (0.19, 0.578, 0.35, 0.685)),
    CropSpec("unit6/smell.webp", 45, (0.43, 0.578, 0.63, 0.685)),
    CropSpec("unit6/smoke.webp", 45, (0.71, 0.578, 0.88, 0.685)),
    CropSpec("unit6/swim.webp", 45, (0.18, 0.818, 0.37, 0.92)),
    CropSpec("unit6/swan.webp", 45, (0.45, 0.818, 0.61, 0.92)),
    CropSpec("unit6/sweet.webp", 45, (0.69, 0.818, 0.89, 0.92)),
    # Conversation & Story (PDF p.43, p.49)
    CropSpec("unit6/conversation_food.webp", 43, (0.05, 0.52, 0.95, 0.91), framed=True),
    CropSpec("unit6/story_cock_jewel.webp", 49, (0.26, 0.28, 0.80, 0.60), framed=True),
]


def load_ai_manifest() -> set[str]:
    if not AI_MANIFEST_PATH.exists():
        return set()
    try:
        data = json.loads(AI_MANIFEST_PATH.read_text(encoding="utf-8"))
        return set(data.get("generated", []))
    except Exception:
        return set()


def trim_scanner_margins(img: Image.Image) -> Image.Image:
    """Trims near-white scanner paper margins around isolated textbook illustrations."""
    rgb = img.convert("RGB")
    bg = Image.new("RGB", rgb.size, (255, 255, 255))
    diff = ImageChops.difference(rgb, bg).convert("L")
    # Threshold out faint paper grain (<22 brightness diff from pure white)
    mask = diff.point(lambda p: 255 if p > 22 else 0)
    bbox = mask.getbbox()
    if not bbox:
        return rgb
    x0, y0, x1, y1 = bbox
    pad = 4
    return rgb.crop((
        max(0, x0 - pad),
        max(0, y0 - pad),
        min(rgb.width, x1 + pad),
        min(rgb.height, y1 + pad),
    ))


def blend_white_paper_to_canvas(img: Image.Image) -> Image.Image:
    """Softly maps scanned white paper pixels to #FAF9F6 so isolated drawings blend seamlessly."""
    rgb = img.convert("RGB")
    pixels = rgb.load()
    if pixels is None:
        return rgb
    w, h = rgb.size
    br, bg_g, bb = BG_RGB
    for y in range(h):
        for x in range(w):
            r, g, b = pixels[x, y]
            # High-luminance, low-saturation paper pixels -> smooth blend to #FAF9F6
            hi = max(r, g, b)
            lo = min(r, g, b)
            if lo >= 232 and (hi - lo) <= 18:
                pixels[x, y] = (br, bg_g, bb)
            elif lo >= 218 and (hi - lo) <= 16:
                t = (lo - 218) / 14.0
                pixels[x, y] = (
                    int(r * (1 - t) + br * t),
                    int(g * (1 - t) + bg_g * t),
                    int(b * (1 - t) + bb * t),
                )
    return rgb


def compose_centered_square(crop: Image.Image, framed: bool) -> Image.Image:
    """Centers the processed textbook crop inside a 512x512 #FAF9F6 square."""
    canvas = Image.new("RGB", (TARGET_SIZE, TARGET_SIZE), BG_RGB)

    if framed:
        # Gentle contrast lift for full-scene panels + neat rounded card frame
        clean = ImageEnhance.Contrast(crop.convert("RGB")).enhance(1.04)
        inner = 472
        fitted = ImageOps.contain(clean, (inner, inner), method=Image.Resampling.LANCZOS)
        # Apply smooth rounded corners mask
        mask = Image.new("L", fitted.size, 0)
        ImageDraw.Draw(mask).rounded_rectangle(
            (0, 0, fitted.width, fitted.height), radius=24, fill=255
        )
        ox = (TARGET_SIZE - fitted.width) // 2
        oy = (TARGET_SIZE - fitted.height) // 2
        canvas.paste(fitted, (ox, oy), mask)
        return canvas

    # Isolated illustration: trim paper margins, blend paper into #FAF9F6, gently sharpen
    trimmed = trim_scanner_margins(crop)
    matted = blend_white_paper_to_canvas(trimmed)
    matted = ImageEnhance.Contrast(matted).enhance(1.05)
    matted = ImageEnhance.Sharpness(matted).enhance(1.12)

    inner = 448
    fitted = ImageOps.contain(matted, (inner, inner), method=Image.Resampling.LANCZOS)
    ox = (TARGET_SIZE - fitted.width) // 2
    oy = (TARGET_SIZE - fitted.height) // 2
    canvas.paste(fitted, (ox, oy))
    return canvas


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Extract textbook illustrations from book_source/smart_kids_4.pdf to 512x512 WebP."
    )
    parser.add_argument(
        "--dpi",
        type=int,
        default=280,
        help="PDF rendering resolution in DPI (default: 280).",
    )
    parser.add_argument(
        "--overwrite-ai",
        action="store_true",
        help="Also overwrite the 12 pre-generated AI storybook WebPs.",
    )
    args = parser.parse_args()

    if not PDF_PATH.exists():
        print(f"ERROR: Textbook PDF not found at {PDF_PATH}", file=sys.stderr)
        return 1

    ai_preserved = set() if args.overwrite_ai else load_ai_manifest()

    doc = pymupdf.open(PDF_PATH)
    page_cache: Dict[int, Image.Image] = {}

    extracted = 0
    preserved = 0

    for spec in CROP_SPECS:
        dest = PUBLIC_ASSETS_DIR / spec.rel_path
        if spec.rel_path in ai_preserved and dest.exists():
            preserved += 1
            continue

        if spec.pdf_page not in page_cache:
            page = doc[spec.pdf_page - 1]
            pix = page.get_pixmap(dpi=args.dpi)
            page_cache[spec.pdf_page] = Image.frombytes(
                "RGB", (pix.width, pix.height), pix.samples
            )

        page_img = page_cache[spec.pdf_page]
        pw, ph = page_img.size
        x0, y0, x1, y1 = spec.box
        raw_crop = page_img.crop((
            int(pw * x0),
            int(ph * y0),
            int(pw * x1),
            int(ph * y1),
        ))

        final_img = compose_centered_square(raw_crop, framed=spec.framed)
        dest.parent.mkdir(parents=True, exist_ok=True)
        final_img.save(dest, format="WEBP", quality=WEBP_QUALITY, method=6)
        extracted += 1

    print(
        f"Done! Extracted from PDF: {extracted} WebP assets | "
        f"Preserved AI storybook assets: {preserved} | "
        f"Total catalog: {len(CROP_SPECS)}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

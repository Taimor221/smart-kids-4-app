#!/usr/bin/env python3
"""
Pre-generated Storybook WebP Asset Generator for Smart Kids 4 (Units 1-6).

Usage:
  # Windows PowerShell:
  $env:GEMINI_API_KEY="AIza... or AQ...."
  python scripts/generate_illustrations.py

  # Optional flags:
  python scripts/generate_illustrations.py --unit 1
  python scripts/generate_illustrations.py --delay 3.0
  python scripts/generate_illustrations.py --force

Security:
  - Never stores any API key in source code.
  - Reads key strictly from environment variable GEMINI_API_KEY.
  - Supports both Vertex AI Express Mode keys (starting with "AQ.")
    and Gemini Developer API keys (starting with "AIza").
"""

from __future__ import annotations

import argparse
import base64
import io
import json
import os
import sys
import time
from pathlib import Path
from typing import Dict, List, Optional, Tuple
from urllib.parse import quote

import requests
from PIL import Image, ImageOps

STYLE_PREFIX = (
    "Charming modern children's storybook illustration, warm soft colors, "
    "expressive friendly characters, clean uncluttered composition, "
    "centered subject on a solid warm off-white background (#FAF9F6), "
    "no text, no letters, no watermark."
)

TARGET_SIZE = (512, 512)
WEBP_QUALITY = 82
BG_RGB = (250, 249, 246)  # #FAF9F6

PROJECT_ROOT = Path(__file__).resolve().parent.parent
PUBLIC_ASSETS_DIR = PROJECT_ROOT / "public" / "assets"
AI_MANIFEST_PATH = PROJECT_ROOT / "scripts" / ".generated_ai_manifest.json"

# Complete curriculum illustration catalog for Units 1-6 (153 assets)
ILLUSTRATION_CATALOG: Dict[str, List[Tuple[str, str]]] = {
    "unit1": [
        # Vocabs (Occupations 1)
        ("student.webp", "A cheerful 4th grade child student wearing a teal backpack and holding an open book, walking to school"),
        ("teacher.webp", "A warm friendly female teacher wearing a soft teal scarf standing beside a small green chalkboard with a pointer"),
        ("engineer.webp", "A friendly civil engineer wearing a yellow safety hard hat and vest holding a rolled blue architectural blueprint"),
        ("doctor.webp", "A kind smiling doctor wearing a clean white coat with a stethoscope around the neck"),
        ("nurse.webp", "A gentle friendly nurse in soft mint-teal scrubs and a white nurse cap holding a clipboard"),
        ("pilot.webp", "A confident smiling airline pilot in a navy captain uniform and cap standing near a small airplane"),
        # Actions
        ("work.webp", "A calm person sitting at a wooden desk working on a computer monitor in a tidy workspace"),
        ("build.webp", "A friendly builder wearing a yellow hard hat placing warm terracotta bricks to build a neat little wall"),
        ("fix.webp", "A smiling mechanic using a silver wrench to fix a small blue car"),
        ("plant.webp", "A happy child gently planting a young green tree sapling in rich brown soil with a watering can nearby"),
        ("bake.webp", "A cheerful baker wearing a white chef hat sliding warm golden bread into a cozy brick oven"),
        ("care.webp", "A kind caregiver gently helping a resting grandmother in a cozy chair with a warm blanket"),
        # Phonics (fl / cl / bl)
        ("flag.webp", "A bright sunny yellow triangular flag waving gently on a clean wooden flagpole"),
        ("flame.webp", "A warm cozy stylized campfire flame in soft orange and golden yellow hues"),
        ("flap.webp", "A cute little bluebird happily flapping both wings upward in midair"),
        ("flute.webp", "A handcrafted warm wooden musical flute angled gently"),
        ("clock.webp", "A classic friendly twin-bell alarm clock with clear hands and warm teal frame"),
        ("clam.webp", "A pretty golden-peach ribbed sea clam shell resting calmly"),
        ("clap.webp", "Two friendly illustrated hands clapping together with tiny soft sparkle lines"),
        ("cliff.webp", "A sunlit grassy green cliff edge overlooking calm pale blue sea water"),
        ("black.webp", "A neat artistic charcoal-black watercolor paint splash droplet"),
        ("blade.webp", "A simple rounded stainless steel butter knife blade with a teal handle"),
        ("block.webp", "A colorful smooth wooden toy building block in warm coral red"),
        ("blue.webp", "A neat artistic cobalt-blue watercolor paint splash droplet"),
        # Conversation & Story
        ("conversation_home.webp", "A daughter and her mother wearing a headscarf sitting warmly on a cozy living room sofa with a small tray and glass of soda"),
        ("story_peacock_crane.webp", "A proud colorful peacock spreading its grand feathers on green grass beside a calm graceful white crane"),
        ("story_crane_sky.webp", "A graceful white crane soaring high in a bright soft blue sky with fluffy clouds while a small peacock looks up from the ground"),
    ],
    "unit2": [
        # Vocabs (Occupations 2)
        ("dentist.webp", "A gentle smiling dentist in a soft mint coat checking a happy child patient in a dental chair"),
        ("cook.webp", "A cheerful cook wearing a tall white chef hat and red neckerchief holding a silver serving tray"),
        ("mechanic.webp", "A friendly car mechanic in blue overalls holding a wrench next to a lifted red car"),
        ("singer.webp", "A joyful young female singer wearing a headscarf singing warmly into a classic microphone"),
        ("farmer.webp", "A kind farmer in a straw sun hat and denim overalls holding a wooden pitchfork"),
        ("policeman.webp", "A friendly smiling policeman in a crisp navy uniform and peaked cap waving warmly"),
        # Actions
        ("bathe.webp", "A happy young child taking a bubbly warm bath in a classic white bathtub with a yellow rubber duck"),
        ("brush.webp", "A cheerful child brushing teeth with a toothbrush in front of a bathroom sink and mirror"),
        ("comb.webp", "A smiling young girl combing her hair neatly with a wooden hairbrush"),
        ("shave.webp", "A friendly father with white shaving foam on his cheeks calmly shaving with a safety razor"),
        ("sweep.webp", "A helpful child sweeping dry autumn leaves on the floor with a wooden broom"),
        ("mop.webp", "A neat person mopping a clean tiled floor with a soft cotton mop and bucket"),
        # Phonics (br / cr / fr)
        ("bride.webp", "A graceful smiling storybook bride in a modest flowing white gown and veil holding small flowers"),
        ("brake.webp", "A cozy storybook close-up of a shoe gently pressing a car brake pedal"),
        ("brave.webp", "A courageous storybook child explorer standing calmly beside a friendly gentle lion"),
        ("brick.webp", "A single neat warm terracotta clay building brick"),
        ("crab.webp", "A cute friendly red sea crab with smiling eyes sitting on warm sand"),
        ("crack.webp", "A small stone wall block showing a clear zigzag crack across its center"),
        ("crane.webp", "A bright yellow construction crane machine with a neat hook"),
        ("crib.webp", "A cozy wooden baby crib with a soft green patterned blanket and pillow"),
        ("frog.webp", "A cute friendly green frog sitting happily on a round green lily pad"),
        ("frame.webp", "An ornate warm golden wooden picture frame standing upright"),
        ("front.webp", "A cute tabby kitten sitting facing directly forward toward the viewer"),
        ("frost.webp", "Delicate green leaves lightly covered with sparkling white morning frost crystals"),
        # Conversation & Story
        ("conversation_phone.webp", "Two friendly boys smiling while talking to each other on handheld mobile phones in cozy bedrooms"),
        ("story_wolf_goat.webp", "A clever white goat standing safely atop a lush green grassy hill looking down at a sly grey wolf sitting below"),
    ],
    "unit3": [
        # Vocabs (My Things)
        ("camera.webp", "A sleek compact silver and teal digital camera with a wrist strap"),
        ("bicycle.webp", "A charming sky-blue children's bicycle with a front woven basket and red seat"),
        ("watch.webp", "A neat classic wristwatch with a round clear face and soft dark leather strap"),
        ("computer.webp", "A tidy desktop computer monitor, keyboard, mouse, and tower in soft slate tones"),
        ("wallet.webp", "A cute warm amber leather clasp wallet purse"),
        ("cell_phone.webp", "A modern slim smartphone with a soft teal case and clean glowing screen"),
        # Actions
        ("buy.webp", "A cheerful child paying for a carton of milk from a friendly shopkeeper at a small counter"),
        ("sell.webp", "A smiling market vendor standing behind a colorful wooden stall of fresh fruits and vegetables"),
        ("taste.webp", "A happy child tasting a delicious bite of fruit on a spoon with a delighted smile"),
        ("smell.webp", "A smiling child gently leaning down to smell a fresh white daisy flower"),
        ("feed.webp", "A kind child pouring food into a bowl to feed a cute wagging puppy"),
        ("cook_action.webp", "A warm mother stirring a steaming pot of homemade soup in a tidy kitchen"),
        # Phonics (gl / sl / pl)
        ("glass.webp", "A tall sparkling clear drinking glass with soft aqua tint"),
        ("globe.webp", "A classic colorful classroom world globe mounted on a curved stand"),
        ("glove.webp", "A cozy knitted winter mitten glove with warm geometric stripes"),
        ("glue.webp", "A friendly craft glue stick applying neat paste onto colorful craft paper"),
        ("slide.webp", "A cheerful red and yellow playground slide on a small patch of green grass"),
        ("sled.webp", "A classic green wooden winter snow sled with a pull rope"),
        ("slice.webp", "A fresh crisp red apple next to a neatly cut golden apple slice"),
        ("slim.webp", "A slender graceful little black cat sitting neatly next to a plump cat to show slim"),
        ("plane.webp", "A sleek friendly passenger airplane flying calmly through soft air"),
        ("plant.webp", "A healthy leafy green potted houseplant in a warm terracotta pot"),
        ("plate.webp", "A charming ceramic dinner plate with a subtle hand-painted rim"),
        ("plum.webp", "A ripe juicy deep-purple plum fruit with a small fresh green leaf"),
        # Conversation & Story
        ("conversation_restaurant.webp", "A polite waiter holding a small menu talking to a smiling young customer seated at a cozy checkered restaurant table with spaghetti"),
        ("story_miser.webp", "A worried bearded miser sitting beside a small dug pit under green forest trees talking to a calm wise friend"),
    ],
    "unit4": [
        # Vocabs (Sports)
        ("baseball.webp", "A cheerful child in a baseball cap swinging a wooden bat toward a baseball"),
        ("basketball.webp", "Two happy kids jumping joyfully to toss an orange basketball toward a hoop"),
        ("ice_skating.webp", "Two smiling children in warm winter hats and scarves gliding gracefully on ice skates"),
        ("skiing.webp", "A happy child in a cozy winter jacket and scarf skiing smoothly down gentle snow"),
        ("soccer.webp", "A joyful young girl kicking a classic black-and-white soccer ball on soft grass"),
        ("swimming.webp", "A cheerful child wearing swim goggles swimming smoothly in calm blue pool water"),
        # Actions
        ("ride.webp", "A smiling child wearing a safety helmet riding a red bicycle along a park path"),
        ("skate.webp", "A cheerful child wearing a helmet balancing happily on a colorful skateboard"),
        ("ski.webp", "A bundled-up child gliding smoothly on two snow skis with ski poles"),
        ("hike.webp", "An enthusiastic young hiker with a backpack and walking stick climbing a gentle green hillside trail"),
        ("sail.webp", "A smiling child sailing a small bright windsurfing boat on calm blue waves"),
        ("hop.webp", "A playful smiling child hopping happily on one foot along a sunny garden path"),
        # Phonics (dr / pr / tr)
        ("drum.webp", "A bright festive red-and-gold toy marching drum with wooden drumsticks"),
        ("dragon.webp", "A cute friendly whimsical storybook dragon in warm crimson and gold colors"),
        ("dress.webp", "A pretty cream-and-coral polka-dot children's storybook dress"),
        ("drive.webp", "A smiling child happily driving a cute little green convertible toy car"),
        ("prize.webp", "A gleaming golden trophy cup tied with a neat red ribbon"),
        ("press.webp", "A friendly hand gently pressing a large round green button"),
        ("price.webp", "A neat folded green-and-navy shirt with a small yellow price tag attached"),
        ("print.webp", "A compact home printer outputting a colorful illustrated storybook page"),
        ("truck.webp", "A friendly bright orange pickup toy truck"),
        ("trace.webp", "A smiling child's hand holding a yellow pencil carefully tracing dotted shapes on soft green paper"),
        ("track.webp", "An overhead view of a clean terracotta oval running track around a green field"),
        ("trumpet.webp", "A shiny golden brass musical trumpet"),
        # Conversation & Story
        ("conversation_ball.webp", "Two friendly boys in a sunny green park pointing toward a soccer ball tucked under a wooden park bench"),
        ("story_crow_pitcher.webp", "A clever glossy black crow carefully dropping small smooth pebbles into a tall earthen clay water pitcher in a sunny garden"),
    ],
    "unit5": [
        # Vocabs (Drinks)
        ("milk.webp", "A clean glass of fresh creamy white milk with a gentle splash"),
        ("juice.webp", "A tall glass of bright fresh orange juice surrounded by sliced ripe oranges"),
        ("tea.webp", "A warm clear glass mug of rich amber tea with a tiny mint leaf"),
        ("coffee.webp", "A cozy ceramic cup and saucer filled with warm coffee beside a few roasted coffee beans"),
        ("water.webp", "A crystal-clear glass filled with refreshing pure water"),
        ("soda.webp", "A chilled classic ruby-red soda can with cool condensation droplets"),
        # Actions
        ("burn.webp", "A surprised child pulling a hand safely back from a hot steaming iron with gentle steam puffs"),
        ("hurt.webp", "A person holding their sore lower back gently after lifting a heavy cardboard box"),
        ("cut.webp", "A careful young cook wearing a headscarf slicing vegetables neatly on a wooden cutting board"),
        ("break.webp", "A brave calm boy with a neat white arm sling and ankle bandage smiling gently"),
        ("fall.webp", "A cartoon boy gently tumbling backward down three soft indoor steps in a lighthearted storybook style"),
        ("slip.webp", "A lighthearted storybook scene of a boy slipping playfully near a bright yellow banana peel"),
        # Phonics (-ay / sn / st)
        ("hay.webp", "A neat golden tied bale of dry farm hay"),
        ("play.webp", "Two joyful children playing together on a bright yellow park seesaw"),
        ("pray.webp", "A peaceful young child standing quietly on a colorful prayer rug in devotion"),
        ("tray.webp", "A pretty patterned navy-and-silver serving tray"),
        ("snake.webp", "A cute friendly golden-yellow cartoon garden snake coiled gently with a smile"),
        ("snack.webp", "A tidy wicker basket filled with wholesome fruit slices and crackers for a snack"),
        ("snore.webp", "A cozy child sleeping soundly under a patterned quilt on a soft pillow"),
        ("stone.webp", "A smooth rounded mossy grey garden stone"),
        ("stove.webp", "A cute vintage mint-green kitchen cooking stove with oven window"),
        ("stop.webp", "A small purple car pausing politely in front of a glowing red traffic light"),
        # Conversation & Story
        ("conversation_hungry.webp", "Two friendly boys standing outside a sunny cozy house pointing happily toward a neighborhood restaurant"),
        ("story_fisherman_sprat.webp", "A gentle fisherman in a small wooden rowboat at golden sunset holding a fishing net with a tiny silver fish"),
    ],
    "unit6": [
        # Vocabs (At the park)
        ("bench.webp", "A charming classic wooden and wrought-iron park bench"),
        ("pond.webp", "A peaceful sparkling blue garden pond ringed with smooth stones and tiny lily pads"),
        ("tree.webp", "Two lush leafy green park trees with sturdy warm brown trunks"),
        ("slide.webp", "A bright cheerful red playground slide on soft green grass"),
        ("swing.webp", "A friendly coral-and-teal playground swing set with a green seat"),
        ("seesaw.webp", "A bright sunny yellow wooden playground seesaw balanced nicely"),
        # Actions
        ("relax.webp", "A peaceful person relaxing happily in a cozy hammock tied between two leafy palm trees"),
        ("exercise.webp", "A cheerful smiling person lifting two light grey dumbbells during morning exercise"),
        ("kick.webp", "An energetic young boy kicking a soccer ball forward across green grass"),
        ("bounce.webp", "A joyful child bouncing high above a round backyard mini-trampoline"),
        ("pull.webp", "A smiling person pulling a little wooden wagon loaded with garden soil"),
        ("push.webp", "A helpful person gently pushing a small red toy car forward"),
        # Phonics (-ng / sm / sw)
        ("king.webp", "A friendly storybook king wearing a golden crown and warm red royal cape"),
        ("ring.webp", "A gleaming golden finger ring topped with a sparkling emerald jewel"),
        ("long.webp", "Two wooden pencils side by side, one noticeably long and one short, with a subtle arrow pointing to the long one"),
        ("song.webp", "A joyful child singing a happy song with colorful floating musical notes"),
        ("smile.webp", "A happy young girl with braided hair giving a big warm friendly smile"),
        ("smell.webp", "A cute brown puppy happily sniffing its food bowl"),
        ("smoke.webp", "A cozy yellow storybook cottage with a gentle puff of white smoke rising from its chimney"),
        ("swim.webp", "A cheerful swimmer gliding smoothly across calm turquoise water"),
        ("swan.webp", "A graceful white-and-sage storybook swan floating serenely on a small pond"),
        ("sweet.webp", "An assortment of colorful wrapped candies and a scoop of chocolate ice cream"),
        # Conversation & Story
        ("conversation_food.webp", "Two friendly boys sitting at a cozy cafe table sharing orange juice and talking about pizza and spaghetti"),
        ("story_cock_jewel.webp", "A proud colorful farm rooster with bright feathers standing near a wooden fence discovering a sparkling blue jewel beside golden corn grains"),
    ],
}


def load_ai_manifest() -> set[str]:
    if not AI_MANIFEST_PATH.exists():
        return set()
    try:
        data = json.loads(AI_MANIFEST_PATH.read_text(encoding="utf-8"))
        return set(data.get("generated", []))
    except Exception:
        return set()


def save_ai_manifest(generated: set[str]) -> None:
    AI_MANIFEST_PATH.parent.mkdir(parents=True, exist_ok=True)
    AI_MANIFEST_PATH.write_text(
        json.dumps({"generated": sorted(generated)}, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )


def save_as_webp_512(raw_image_bytes: bytes, dest_path: Path) -> None:
    """Center-fits/crops an image to 512x512 on #FAF9F6 and saves compressed WebP (q=82)."""
    with Image.open(io.BytesIO(raw_image_bytes)) as img:
        if img.mode in ("RGBA", "LA") or (img.mode == "P" and "transparency" in img.info):
            rgba = img.convert("RGBA")
            canvas = Image.new("RGB", rgba.size, BG_RGB)
            canvas.paste(rgba, mask=rgba.split()[-1])
            rgb = canvas
        else:
            rgb = img.convert("RGB")

        fitted = ImageOps.fit(rgb, TARGET_SIZE, method=Image.Resampling.LANCZOS)
        dest_path.parent.mkdir(parents=True, exist_ok=True)
        fitted.save(dest_path, format="WEBP", quality=WEBP_QUALITY, method=6)


def call_imagen_model(prompt: str, api_key: str, timeout: int = 60) -> Tuple[Optional[bytes], Optional[str]]:
    """Attempts Imagen 3 (`imagen-3.0-generate-002`) via Vertex Express (AQ.) or Gemini API (AIza)."""
    model = "imagen-3.0-generate-002"
    if api_key.startswith("AQ."):
        url = (
            f"https://aiplatform.googleapis.com/v1/publishers/google/models/"
            f"{model}:predict?key={quote(api_key, safe='')}"
        )
        headers = {"Content-Type": "application/json"}
    else:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:predict"
        headers = {"Content-Type": "application/json", "x-goog-api-key": api_key}

    payload = {
        "instances": [{"prompt": prompt}],
        "parameters": {
            "sampleCount": 1,
            "aspectRatio": "1:1",
            "outputOptions": {"mimeType": "image/png"},
        },
    }

    resp = requests.post(url, headers=headers, json=payload, timeout=timeout)
    if not resp.ok:
        return None, f"[{model}] HTTP {resp.status_code}: {resp.text[:220]}"

    data = resp.json()
    preds = data.get("predictions") or []
    if preds and preds[0].get("bytesBase64Encoded"):
        return base64.b64decode(preds[0]["bytesBase64Encoded"]), None
    return None, f"[{model}] Response contained no image bytes."


def call_gemini_flash_image(prompt: str, api_key: str, timeout: int = 60) -> Tuple[Optional[bytes], Optional[str]]:
    """Attempts Gemini 2.5 Flash Image (`gemini-2.5-flash-image`) via Vertex Express (AQ.) or Gemini API (AIza)."""
    model = "gemini-2.5-flash-image"
    if api_key.startswith("AQ."):
        url = (
            f"https://aiplatform.googleapis.com/v1/publishers/google/models/"
            f"{model}:generateContent?key={quote(api_key, safe='')}"
        )
        headers = {"Content-Type": "application/json"}
    else:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
        headers = {"Content-Type": "application/json", "x-goog-api-key": api_key}

    payload = {
        "contents": [{"role": "user", "parts": [{"text": prompt}]}],
        "generationConfig": {"responseModalities": ["IMAGE"]},
    }

    resp = requests.post(url, headers=headers, json=payload, timeout=timeout)
    if not resp.ok:
        return None, f"[{model}] HTTP {resp.status_code}: {resp.text[:220]}"

    data = resp.json()
    candidates = data.get("candidates") or []
    for cand in candidates:
        for part in (cand.get("content") or {}).get("parts") or []:
            inline = part.get("inlineData") or part.get("inline_data")
            if inline and inline.get("data"):
                return base64.b64decode(inline["data"]), None

    return None, f"[{model}] Response contained no inline image data."


def generate_single_image(prompt: str, api_key: str, max_retries: int = 3) -> bytes:
    """Tries Imagen 3 then Gemini 2.5 Flash Image, with exponential backoff on HTTP 429/503."""
    full_prompt = f"{STYLE_PREFIX} Subject: {prompt}"
    last_err = "Unknown image generation error"

    for attempt in range(1, max_retries + 1):
        for fn in (call_imagen_model, call_gemini_flash_image):
            try:
                img_bytes, err = fn(full_prompt, api_key)
                if img_bytes:
                    return img_bytes
                if err:
                    last_err = err
                    if "HTTP 429" in err or "HTTP 503" in err:
                        wait_s = 4.0 * attempt
                        print(f"  Rate-limited/busy ({err[:60]}). Sleeping {wait_s:.1f}s...")
                        time.sleep(wait_s)
            except requests.RequestException as exc:
                last_err = str(exc)

    raise RuntimeError(last_err)


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Generate 512x512 WebP storybook illustrations for Smart Kids 4 (Units 1-6)."
    )
    parser.add_argument(
        "--unit",
        type=str,
        default="all",
        help="Generate only one unit (e.g. '1' or 'unit1') or 'all' (default).",
    )
    parser.add_argument(
        "--delay",
        type=float,
        default=2.0,
        help="Delay in seconds between API requests to avoid HTTP 429 throttling (default: 2.0).",
    )
    parser.add_argument(
        "--force",
        action="store_true",
        help="Regenerate even if the image is already present in the AI manifest.",
    )
    args = parser.parse_args()

    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        print(
            "ERROR: Environment variable GEMINI_API_KEY is not set.\n"
            "Set it first (never hardcode it in source files):\n"
            "  PowerShell: $env:GEMINI_API_KEY='YOUR_KEY'\n"
            "  Bash:       export GEMINI_API_KEY='YOUR_KEY'",
            file=sys.stderr,
        )
        return 1

    unit_filter = args.unit.lower().strip()
    if unit_filter != "all" and unit_filter.isdigit():
        unit_filter = f"unit{unit_filter}"

    selected_units = (
        list(ILLUSTRATION_CATALOG.keys())
        if unit_filter == "all"
        else [u for u in ILLUSTRATION_CATALOG if u == unit_filter]
    )
    if not selected_units:
        print(f"ERROR: Unknown unit '{args.unit}'. Valid: 1..6 or 'all'.", file=sys.stderr)
        return 1

    ai_manifest = load_ai_manifest()
    total = sum(len(ILLUSTRATION_CATALOG[u]) for u in selected_units)
    done = 0
    skipped = 0
    failed = 0

    key_mode = "Vertex AI Express Mode (AQ.)" if api_key.startswith("AQ.") else "Gemini API (AIza)"
    print(f"Smart Kids 4 Asset Generator | Mode: {key_mode} | Targets: {total} images")

    for unit_name in selected_units:
        for filename, subject in ILLUSTRATION_CATALOG[unit_name]:
            rel_key = f"{unit_name}/{filename}"
            dest = PUBLIC_ASSETS_DIR / unit_name / filename

            # Idempotent skip: already exists AND confirmed AI-generated (or no fallback manifest used)
            if not args.force and dest.exists() and (rel_key in ai_manifest or not AI_MANIFEST_PATH.exists()):
                skipped += 1
                print(f"[SKIP] {rel_key} (already exists)")
                continue

            print(f"[GEN ] {rel_key} ...")
            try:
                raw_bytes = generate_single_image(subject, api_key)
                save_as_webp_512(raw_bytes, dest)
                ai_manifest.add(rel_key)
                save_ai_manifest(ai_manifest)
                done += 1
                print(f"[ OK ] Saved {dest.relative_to(PROJECT_ROOT)} ({dest.stat().st_size // 1024} KB)")
            except Exception as exc:
                failed += 1
                print(f"[FAIL] {rel_key}: {exc}", file=sys.stderr)

            if args.delay > 0:
                time.sleep(args.delay)

    print(f"\nSummary: generated={done}, skipped={skipped}, failed={failed}, total={total}")
    return 0 if failed == 0 else 2


if __name__ == "__main__":
    raise SystemExit(main())

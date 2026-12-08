"""Paths and constants shared by every script. Change them here, nowhere else."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]  # the ml/ folder
DATA_DIR = ROOT / "data"
RAW_DIR = DATA_DIR / "raw"              # downloaded clips, same layout as the R2 bucket (spk_x/clp_y.webm)
PROCESSED_DIR = DATA_DIR / "processed"  # 16 kHz mono WAV, same names, .wav extension
MANIFEST_PATH = DATA_DIR / "clips.csv"  # exported from the admin page
FEATURES_PATH = DATA_DIR / "features.csv"
MODELS_DIR = ROOT / "models"

SAMPLE_RATE = 16_000        # Hz; most speech models expect this
CLIP_SECONDS = 5.0          # every clip is trimmed or padded to this length
CLIP_SAMPLES = int(SAMPLE_RATE * CLIP_SECONDS)
MIN_CLIP_SECONDS = 2.0      # the recorder enforces the same minimum

MANIFEST_COLUMNS = ("file", "label", "speaker", "generator", "split")
LABELS = ("real", "ai")
SPLITS = ("train", "val", "test", "test_unseen_generator")
UNSEEN_SPLIT = "test_unseen_generator"

RANDOM_SEED = 42
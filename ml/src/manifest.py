"""Load and check the clip list exported from the admin page (data/clips.csv).

Run from the ml/ folder:  python -m src.manifest
"""
from __future__ import annotations

import hashlib
import sys
from pathlib import Path

import pandas as pd

from src import config


def load_manifest(path: Path | str = config.MANIFEST_PATH) -> pd.DataFrame:
    """Read clips.csv as text and add a `path` column pointing at each local audio file."""
    df = pd.read_csv(path, dtype=str, keep_default_na=False)
    df.columns = [c.strip().lower() for c in df.columns]
    for col in df.columns:
        df[col] = df[col].str.strip()
    if "generator" in df.columns:
        df["generator"] = df["generator"].str.lstrip("'")  # the export defuses leading = + - @ with an apostrophe
    if "file" in df.columns:
        df["path"] = df["file"].map(lambda f: config.RAW_DIR / f)
    return df


def validate_manifest(df: pd.DataFrame, check_files: bool = True) -> list[str]:
    """Return a list of problems. An empty list means the manifest is safe to use."""
    missing_cols = [c for c in config.MANIFEST_COLUMNS if c not in df.columns]
    if missing_cols:
        return [f"Missing columns: {', '.join(missing_cols)}"]
    if df.empty:
        return ["The manifest has no rows."]

    problems: list[str] = []

    def report(mask: pd.Series, message: str) -> None:
        n = int(mask.sum())
        if n:
            examples = ", ".join(df.loc[mask, "file"].head(3))
            problems.append(f"{message}: {n} row(s), e.g. {examples or '(empty file name)'}")

    real = df["label"] == "real"
    ai = df["label"] == "ai"
    unseen = df["split"] == config.UNSEEN_SPLIT

    report(df["file"] == "", "Empty file name")
    report(df["speaker"] == "", "Empty speaker")
    report(~df["label"].isin(config.LABELS), f"Label is not one of {config.LABELS}")
    report(~df["split"].isin(config.SPLITS), f"Split is not one of {config.SPLITS}")
    report(real & (df["generator"] != ""), "Real clip has a generator")
    report(ai & (df["generator"] == ""), "AI clip has no generator")
    report(real & unseen, f"Real clip in {config.UNSEEN_SPLIT} (that split is AI only)")
    report(df.duplicated("file", keep=False), "File listed more than once")

    # One speaker must not appear in two splits (the unseen-generator split is exempt: it holds AI clips only).
    spread = df[~unseen].groupby("speaker")["split"].nunique()
    leaking = spread[spread > 1].index
    if len(leaking):
        problems.append(f"Speaker appears in more than one split: {', '.join(leaking[:5])}")

    # A held-out generator must not also be used for training or validation.
    held_out = set(df.loc[unseen, "generator"]) - {""}
    report(~unseen & df["generator"].isin(held_out), "Held-out generator also appears outside its test split")

    if check_files:
        exists = df["path"].map(lambda p: Path(p).is_file())
        report(~exists, f"Audio file not found under {config.RAW_DIR}")

    return problems


def _sha256(path: Path, chunk: int = 1 << 20) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        while block := f.read(chunk):
            h.update(block)
    return h.hexdigest()


def find_duplicates(df: pd.DataFrame) -> pd.DataFrame:
    """Return clips whose audio bytes are identical, grouped by hash. Missing files are skipped."""
    rows = []
    for file in df["file"]:
        path = config.RAW_DIR / file
        if path.is_file():
            rows.append((file, _sha256(path)))
    hashes = pd.DataFrame(rows, columns=["file", "sha256"])
    dupes = hashes[hashes.duplicated("sha256", keep=False)]
    cols = ["file", "label", "speaker", "generator", "split"]
    return dupes.merge(df[cols], on="file").sort_values(["sha256", "file"]).reset_index(drop=True)


def main() -> int:
    df = load_manifest()
    print(f"{len(df)} clips, {df['speaker'].nunique()} speakers\n")
    print(df.groupby(["split", "label"]).size().unstack(fill_value=0), "\n")

    problems = validate_manifest(df)
    dupes = find_duplicates(df)

    for p in problems:
        print("PROBLEM:", p)
    if not dupes.empty:
        print(f"\nPROBLEM: {len(dupes)} clips share identical audio:\n{dupes.to_string(index=False)}")
    if not problems and dupes.empty:
        print("Manifest looks good.")
    return 1 if problems or not dupes.empty else 0


if __name__ == "__main__":
    sys.exit(main())
"""
03_extract_video_keypoints.py
=============================
Extracts holistic keypoints from the FSL-105 video dataset using MediaPipe,
normalizes them, resamples to a fixed number of frames, and saves to .npz.

Expected dataset layout:
  ml/datasets/fsl_105/
    videos/          ← all .mp4 video files
    train.csv        ← columns: filename, class_id
    test.csv         ← columns: filename, class_id
    labels.csv       ← columns: class_id, sign_name, category

Output:
  ml/outputs/video_keypoints_train.npz  →  X_train (N, 40, 258), y_train (N,)
  ml/outputs/video_keypoints_test.npz   →  X_test  (M, 40, 258), y_test  (M,)
  ml/outputs/sign_labels.json           →  {class_id: {name, category}}

⚠ This script is SLOW (2130 videos × ~120 frames each).
   Expect ~1-3 hours on a laptop.  Run it once, then reuse the .npz files.
   A Google Colab notebook is also provided for faster processing.
"""

import os
import sys
import json
import numpy as np
import pandas as pd
from tqdm import tqdm

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from preprocessing import extract_video_keypoints, FEATURES_PER_FRAME_PADDED

# ── Configuration ──────────────────────────────────────────────────
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATASET_DIR = os.path.join(BASE_DIR, "datasets", "fsl_105")
OUTPUT_DIR = os.path.join(BASE_DIR, "outputs")

TARGET_FRAMES = 40  # Fixed sequence length for the GRU


def load_csv_split(csv_path: str, videos_dir: str):
    """
    Load a CSV split file (train.csv or test.csv).
    Returns list of (video_path, class_id) tuples.
    """
    df = pd.read_csv(csv_path)

    # Normalize column names (strip whitespace, lowercase)
    df.columns = [c.strip().lower() for c in df.columns]

    # Try to find the right columns
    # Common patterns: filename/video, class_id/label/class
    filename_col = None
    for candidate in ["vid_path", "filename", "video", "file", "video_name"]:
        if candidate in df.columns:
            filename_col = candidate
            break

    classid_col = None
    for candidate in ["id_label", "class_id", "classid", "class", "label", "label_id"]:
        if candidate in df.columns:
            classid_col = candidate
            break

    if filename_col is None or classid_col is None:
        print(f"  Available columns: {list(df.columns)}")
        # Fall back to positional
        filename_col = df.columns[0]
        classid_col = df.columns[1]
        print(f"  Using columns: filename={filename_col}, class_id={classid_col}")

    entries = []
    for _, row in df.iterrows():
        video_file = str(row[filename_col]).strip()
        class_id = int(row[classid_col])

        # Try multiple candidate paths to find the video file
        possible_paths = [
            os.path.join(DATASET_DIR, video_file),
            os.path.join(videos_dir, video_file),
            os.path.join(DATASET_DIR, os.path.basename(video_file)),
            os.path.join(videos_dir, os.path.basename(video_file)),
        ]
        # Also handle stripped "clips/" prefix if video_file starts with clips/
        if video_file.startswith("clips/") or video_file.startswith("clips\\"):
            rel_sub = video_file.split("clips", 1)[1].lstrip("/\\")
            possible_paths.append(os.path.join(videos_dir, rel_sub))
            possible_paths.append(os.path.join(DATASET_DIR, rel_sub))

        video_path = None
        for p in possible_paths:
            if os.path.exists(p):
                video_path = p
                break
            for ext in [".MOV", ".mov", ".mp4", ".MP4"]:
                if os.path.exists(p + ext):
                    video_path = p + ext
                    break
            if video_path:
                break

        if video_path is None:
            continue

        entries.append((video_path, class_id))

    return entries


def process_split(entries, split_name):
    """
    Process a list of (video_path, class_id) entries.
    Returns X (N, TARGET_FRAMES, 258) and y (N,) arrays.
    """
    all_features = []
    all_labels = []
    errors = 0

    for video_path, class_id in tqdm(entries, desc=f"  {split_name}", unit="video"):
        try:
            keypoints = extract_video_keypoints(video_path, TARGET_FRAMES)
            all_features.append(keypoints)
            all_labels.append(class_id)
        except Exception as e:
            errors += 1
            if errors <= 5:  # only print first 5 errors
                print(f"    ⚠ Error processing {os.path.basename(video_path)}: {e}")

    if errors > 0:
        print(f"    Total errors: {errors}")

    X = np.array(all_features, dtype=np.float32)
    y = np.array(all_labels, dtype=np.int32)
    return X, y


def main():
    os.makedirs(OUTPUT_DIR, exist_ok=True)

    # ── 1. Find the videos directory ──────────────────────────────
    # The dataset may have videos directly in fsl_105/ or in a subfolder
    videos_dir = DATASET_DIR
    for candidate in ["videos", "Videos", "data", "clips"]:
        test_dir = os.path.join(DATASET_DIR, candidate)
        if os.path.isdir(test_dir):
            videos_dir = test_dir
            break

    # ── 2. Find CSV files ─────────────────────────────────────────
    train_csv = None
    test_csv = None
    labels_csv = None

    for f in os.listdir(DATASET_DIR):
        fl = f.lower()
        full = os.path.join(DATASET_DIR, f)
        if "train" in fl and fl.endswith(".csv"):
            train_csv = full
        elif "test" in fl and fl.endswith(".csv"):
            test_csv = full
        elif "label" in fl and fl.endswith(".csv"):
            labels_csv = full

    if train_csv is None or test_csv is None:
        print("ERROR: Could not find train.csv and test.csv in:")
        print(f"  {DATASET_DIR}")
        print("Files found:", os.listdir(DATASET_DIR))
        sys.exit(1)

    print(f"Dataset directory : {DATASET_DIR}")
    print(f"Videos directory  : {videos_dir}")
    print(f"Train CSV         : {train_csv}")
    print(f"Test CSV          : {test_csv}")
    print(f"Labels CSV        : {labels_csv}")
    print(f"Target frames     : {TARGET_FRAMES}")
    print()

    # ── 3. Load labels ────────────────────────────────────────────
    sign_labels = {}
    if labels_csv:
        ldf = pd.read_csv(labels_csv)
        ldf.columns = [c.strip().lower() for c in ldf.columns]

        # Try to identify columns
        id_col = None
        for candidate in ["class_id", "classid", "id", "label_id"]:
            if candidate in ldf.columns:
                id_col = candidate
                break
        if id_col is None:
            id_col = ldf.columns[0]

        name_col = None
        for candidate in ["sign_name", "name", "sign", "gloss", "word", "label"]:
            if candidate in ldf.columns:
                name_col = candidate
                break
        if name_col is None:
            name_col = ldf.columns[1]

        cat_col = None
        for candidate in ["category", "cat", "type"]:
            if candidate in ldf.columns:
                cat_col = candidate
                break

        for _, row in ldf.iterrows():
            cid = int(row[id_col])
            entry = {"name": str(row[name_col]).strip()}
            if cat_col:
                entry["category"] = str(row[cat_col]).strip()
            sign_labels[cid] = entry

        print(f"Loaded {len(sign_labels)} sign labels")
    else:
        print("⚠ No labels.csv found. Labels will be numeric only.")
    print()

    # ── 4. Process training split ─────────────────────────────────
    print("Loading training split...")
    train_entries = load_csv_split(train_csv, videos_dir)
    print(f"  Found {len(train_entries)} training videos")

    X_train, y_train = process_split(train_entries, "Training")
    print(f"  X_train shape: {X_train.shape}")
    print()

    # ── 5. Process test split ─────────────────────────────────────
    print("Loading test split...")
    test_entries = load_csv_split(test_csv, videos_dir)
    print(f"  Found {len(test_entries)} test videos")

    X_test, y_test = process_split(test_entries, "Testing")
    print(f"  X_test shape: {X_test.shape}")
    print()

    # ── 6. Save everything ────────────────────────────────────────
    train_npz = os.path.join(OUTPUT_DIR, "video_keypoints_train.npz")
    test_npz = os.path.join(OUTPUT_DIR, "video_keypoints_test.npz")
    labels_json = os.path.join(OUTPUT_DIR, "sign_labels.json")

    np.savez_compressed(train_npz, X=X_train, y=y_train)
    np.savez_compressed(test_npz, X=X_test, y=y_test)

    # Convert int keys to string for JSON
    json_labels = {str(k): v for k, v in sign_labels.items()}
    with open(labels_json, "w", encoding="utf-8") as f:
        json.dump(json_labels, f, indent=2, ensure_ascii=False)

    print("=" * 55)
    print("  VIDEO KEYPOINT EXTRACTION COMPLETE")
    print("=" * 55)
    print(f"  Training samples : {X_train.shape[0]}")
    print(f"  Test samples     : {X_test.shape[0]}")
    print(f"  Frames per clip  : {TARGET_FRAMES}")
    print(f"  Features / frame : {FEATURES_PER_FRAME_PADDED}")
    print(f"  Train keypoints  : {train_npz}")
    print(f"  Test keypoints   : {test_npz}")
    print(f"  Sign labels      : {labels_json}")
    print("=" * 55)


if __name__ == "__main__":
    main()

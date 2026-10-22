"""
01_extract_letter_keypoints.py
==============================
Extracts hand landmarks from the FSL letter dataset images using MediaPipe,
normalizes them, and saves to a NumPy file for fast training later.

Expected dataset layout:
  ml/datasets/fsl_letters/
    A/ (450 images)
    B/ (450 images)
    ...
    Z/ (450 images)

We EXCLUDE J and Z (they require motion).

Output:
  ml/outputs/letter_keypoints.npz  →  contains X (N, 63) and y (N,) arrays
  ml/outputs/letter_labels.json    →  maps class index → letter name
"""

import os
import sys
import json
import numpy as np
from tqdm import tqdm
import cv2

# Add the ml/ folder to the path so we can import preprocessing
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from preprocessing import extract_hand_landmarks_from_image, normalize_hand_landmarks

# ── Configuration ──────────────────────────────────────────────────
DATASET_DIR = os.path.join(os.path.dirname(__file__), "datasets", "fsl_letters")
OUTPUT_DIR = os.path.join(os.path.dirname(__file__), "outputs")
EXCLUDE_LETTERS = {"J", "Z"}  # require motion

IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}


def main():
    os.makedirs(OUTPUT_DIR, exist_ok=True)

    # ── 1. Discover all letter folders ────────────────────────────
    if not os.path.isdir(DATASET_DIR):
        print(f"ERROR: Dataset folder not found at:\n  {DATASET_DIR}")
        print("Please download and extract the FSL Dataset into that folder.")
        print("Each letter should be its own subfolder (A/, B/, C/, ...).")
        sys.exit(1)

    # Get all single-letter subdirectories
    letter_dirs = sorted([
        d for d in os.listdir(DATASET_DIR)
        if os.path.isdir(os.path.join(DATASET_DIR, d))
        and d.upper() not in EXCLUDE_LETTERS
    ])

    if len(letter_dirs) == 0:
        print("ERROR: No letter subfolders found inside the dataset folder.")
        print(f"  Looked in: {DATASET_DIR}")
        sys.exit(1)

    print(f"Found {len(letter_dirs)} letter folders (excluding J, Z):")
    print(f"  {', '.join(letter_dirs)}")
    print()

    # ── 2. Build label mapping ────────────────────────────────────
    # Sort letters so the index is consistent: A=0, B=1, C=2, ...
    label_to_index = {letter.upper(): i for i, letter in enumerate(letter_dirs)}
    index_to_label = {i: letter.upper() for letter, i in label_to_index.items()}

    # ── 3. Extract keypoints from every image ─────────────────────
    all_features = []  # list of (63,) arrays
    all_labels = []    # list of int class indices
    skipped = 0
    total = 0

    for letter_name in letter_dirs:
        folder_path = os.path.join(DATASET_DIR, letter_name)
        image_files = sorted([
            f for f in os.listdir(folder_path)
            if os.path.splitext(f)[1].lower() in IMAGE_EXTENSIONS
        ])

        label_idx = label_to_index[letter_name.upper()]

        for img_file in tqdm(image_files, desc=f"Letter {letter_name.upper()}", unit="img"):
            total += 1
            img_path = os.path.join(folder_path, img_file)
            image_bgr = cv2.imread(img_path)

            if image_bgr is None:
                skipped += 1
                continue

            landmarks = extract_hand_landmarks_from_image(image_bgr)
            if landmarks is None:
                skipped += 1
                continue

            features = normalize_hand_landmarks(landmarks)
            all_features.append(features)
            all_labels.append(label_idx)

    # ── 4. Save results ───────────────────────────────────────────
    X = np.array(all_features, dtype=np.float32)
    y = np.array(all_labels, dtype=np.int32)

    npz_path = os.path.join(OUTPUT_DIR, "letter_keypoints.npz")
    np.savez_compressed(npz_path, X=X, y=y)

    labels_path = os.path.join(OUTPUT_DIR, "letter_labels.json")
    with open(labels_path, "w") as f:
        json.dump(index_to_label, f, indent=2)

    # ── 5. Summary ────────────────────────────────────────────────
    print()
    print("=" * 50)
    print("  LETTER KEYPOINT EXTRACTION COMPLETE")
    print("=" * 50)
    print(f"  Total images processed : {total}")
    print(f"  Successful extractions : {len(all_features)}")
    print(f"  Skipped (no hand found): {skipped}")
    print(f"  Feature shape          : {X.shape}  (samples, features)")
    print(f"  Classes                : {len(index_to_label)}")
    print(f"  Saved keypoints to     : {npz_path}")
    print(f"  Saved labels to        : {labels_path}")
    print("=" * 50)

    if skipped > total * 0.15:
        print()
        print("[WARNING] More than 15% of images were skipped.")
        print("   This may happen if images are very small or hands are occluded.")
        print("   Check a few skipped images manually to see if there's a pattern.")


if __name__ == "__main__":
    main()

"""
test_sign_model.py
==================
Quick-test script: predict the FSL sign in a single video.

Usage:
    python test_sign_model.py <path_to_video>

Example:
    python test_sign_model.py datasets/fsl_105/videos/sample_001.mp4
"""

import os
import sys
import json
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from preprocessing import preprocess_single_video

# ── Paths ──────────────────────────────────────────────────────────
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.join(BASE_DIR, "models", "sign_model.keras")
LABELS_PATH = os.path.join(BASE_DIR, "models", "sign_labels.json")

TARGET_FRAMES = 40


def predict_sign(video_path: str):
    """
    Predict the FSL sign in a video.
    Returns (predicted_sign, confidence, top5_predictions).
    """
    os.environ["TF_CPP_MIN_LOG_LEVEL"] = "2"
    import tensorflow as tf

    model = tf.keras.models.load_model(MODEL_PATH)
    with open(LABELS_PATH, encoding="utf-8") as f:
        sign_labels = json.load(f)

    # Preprocess
    keypoints = preprocess_single_video(video_path, TARGET_FRAMES)
    # Add batch dimension: (1, 40, 258)
    keypoints_batch = np.expand_dims(keypoints, axis=0)

    # Predict
    probs = model.predict(keypoints_batch, verbose=0)[0]
    pred_class = int(np.argmax(probs))
    confidence = float(probs[pred_class])

    # Get sign name
    if str(pred_class) in sign_labels:
        sign_info = sign_labels[str(pred_class)]
        sign_name = sign_info.get("name", str(pred_class))
        category = sign_info.get("category", "")
    else:
        sign_name = f"Class {pred_class}"
        category = ""

    # Top-5
    top5_indices = np.argsort(probs)[::-1][:5]
    top5 = []
    for idx in top5_indices:
        idx = int(idx)
        if str(idx) in sign_labels:
            name = sign_labels[str(idx)].get("name", str(idx))
        else:
            name = f"Class {idx}"
        top5.append((name, float(probs[idx])))

    return sign_name, category, confidence, top5


def main():
    if len(sys.argv) < 2:
        print("Usage: python test_sign_model.py <path_or_sign_name>")
        print("Examples:")
        print("    python test_sign_model.py HELLO")
        print("    python test_sign_model.py 4")
        print("    python test_sign_model.py datasets/fsl_105/clips/4/2.MOV")
        sys.exit(1)

    target = sys.argv[1]
    video_path = None

    # 1. Check if it's an existing file path
    if os.path.exists(target):
        video_path = target
    # 2. Check if it's relative to datasets/fsl_105/
    elif os.path.exists(os.path.join(BASE_DIR, "datasets", "fsl_105", target)):
        video_path = os.path.join(BASE_DIR, "datasets", "fsl_105", target)
    # 3. Check if target is a number (class ID)
    elif target.isdigit() and os.path.isdir(os.path.join(BASE_DIR, "datasets", "fsl_105", "clips", target)):
        folder = os.path.join(BASE_DIR, "datasets", "fsl_105", "clips", target)
        vids = [f for f in os.listdir(folder) if f.lower().endswith((".mov", ".mp4"))]
        if vids:
            video_path = os.path.join(folder, vids[0])
    # 4. Check if target matches a sign name in sign_labels.json
    elif os.path.exists(LABELS_PATH):
        with open(LABELS_PATH, encoding="utf-8") as f:
            sign_labels = json.load(f)
        query = target.strip().upper()
        for cid, info in sign_labels.items():
            if info.get("name", "").upper() == query:
                folder = os.path.join(BASE_DIR, "datasets", "fsl_105", "clips", str(cid))
                if os.path.isdir(folder):
                    vids = [f for f in os.listdir(folder) if f.lower().endswith((".mov", ".mp4"))]
                    if vids:
                        video_path = os.path.join(folder, vids[0])
                        break

    if not video_path or not os.path.exists(video_path):
        print(f"ERROR: Could not find video for: {target}")
        sys.exit(1)

    if not os.path.exists(MODEL_PATH):
        print(f"ERROR: Model not found at: {MODEL_PATH}")
        print("Train it first with: python 04_train_sign_model.py")
        sys.exit(1)

    print(f"Processing video: {video_path}")
    sign_name, category, confidence, top5 = predict_sign(video_path)

    print()
    print("=" * 45)
    print(f"  Predicted Sign : {sign_name}")
    if category:
        print(f"  Category       : {category}")
    print(f"  Confidence     : {confidence:.1%}")
    print("=" * 45)

    print("\n  Top 5 predictions:")
    for i, (name, prob) in enumerate(top5, 1):
        marker = " <--" if name == sign_name else ""
        print(f"    {i}. {name}: {prob:.1%}{marker}")


if __name__ == "__main__":
    main()

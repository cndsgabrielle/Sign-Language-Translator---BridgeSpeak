"""
test_letter_model.py
====================
Quick-test script: predict the FSL letter in a single image.

Usage:
    python test_letter_model.py <path_to_image>

Example:
    python test_letter_model.py datasets/fsl_letters/A/img_001.jpg
"""

import os
import sys
import json
import joblib
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from preprocessing import preprocess_single_image

# ── Paths ──────────────────────────────────────────────────────────
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.join(BASE_DIR, "models", "letter_model.joblib")
LABELS_PATH = os.path.join(BASE_DIR, "models", "letter_labels.json")


def predict_letter(image_path: str):
    """
    Predict the FSL letter in an image.
    Returns (predicted_letter, confidence, all_probabilities).
    """
    # Load model and labels
    pipeline = joblib.load(MODEL_PATH)
    with open(LABELS_PATH) as f:
        index_to_label = {int(k): v for k, v in json.load(f).items()}

    # Preprocess
    features = preprocess_single_image(image_path)
    if features is None:
        return None, 0.0, {}

    # Predict
    features_2d = features.reshape(1, -1)  # SVM expects (n_samples, n_features)
    prediction = pipeline.predict(features_2d)[0]
    probabilities = pipeline.predict_proba(features_2d)[0]

    predicted_letter = index_to_label[prediction]
    confidence = probabilities[prediction]

    # Build a dict of all probabilities
    all_probs = {
        index_to_label[i]: float(p) for i, p in enumerate(probabilities)
    }

    return predicted_letter, confidence, all_probs


def main():
    if len(sys.argv) < 2:
        print("Usage: python test_letter_model.py <letter_or_image_path>")
        print("Examples:")
        print("    python test_letter_model.py B")
        print("    python test_letter_model.py datasets/fsl_letters/B")
        print("    python test_letter_model.py datasets/fsl_letters/A/100.jpg")
        sys.exit(1)

    target = sys.argv[1]

    # Support passing just a letter like "B" or a folder like "datasets/fsl_letters/B"
    if os.path.isdir(target):
        images = [f for f in os.listdir(target) if f.lower().endswith((".jpg", ".jpeg", ".png", ".webp"))]
        if not images:
            print(f"ERROR: No images found in directory: {target}")
            sys.exit(1)
        image_path = os.path.join(target, images[0])
    elif os.path.isdir(os.path.join(BASE_DIR, "datasets", "fsl_letters", target.upper())):
        folder = os.path.join(BASE_DIR, "datasets", "fsl_letters", target.upper())
        images = [f for f in os.listdir(folder) if f.lower().endswith((".jpg", ".jpeg", ".png", ".webp"))]
        if not images:
            print(f"ERROR: No images found for letter: {target}")
            sys.exit(1)
        image_path = os.path.join(folder, images[0])
    else:
        image_path = target

    if not os.path.exists(image_path):
        print(f"ERROR: File not found: {image_path}")
        sys.exit(1)

    if not os.path.exists(MODEL_PATH):
        print(f"ERROR: Model not found at: {MODEL_PATH}")
        print("Train it first with: python 02_train_letter_model.py")
        sys.exit(1)

    print(f"Testing on image: {image_path}")
    letter, confidence, all_probs = predict_letter(image_path)

    if letter is None:
        print("[!] No hand detected in the image.")
        print("    Try with a clearer image where the full hand is visible.")
        sys.exit(1)

    print()
    print("=" * 40)
    print(f"  Predicted Letter : {letter}")
    print(f"  Confidence       : {confidence:.1%}")
    print("=" * 40)

    # Show top-5 predictions
    sorted_probs = sorted(all_probs.items(), key=lambda x: x[1], reverse=True)
    print("\n  Top 5 predictions:")
    for i, (ltr, prob) in enumerate(sorted_probs[:5], 1):
        marker = " <--" if ltr == letter else ""
        print(f"    {i}. {ltr}: {prob:.1%}{marker}")


if __name__ == "__main__":
    main()

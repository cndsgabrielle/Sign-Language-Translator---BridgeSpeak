"""
02_train_letter_model.py
========================
Trains an SVM classifier on the extracted letter keypoints.

Input:
  ml/outputs/letter_keypoints.npz   (from 01_extract_letter_keypoints.py)
  ml/outputs/letter_labels.json

Output:
  ml/models/letter_model.joblib
  ml/models/letter_labels.json      (copy of labels, kept next to the model)
  ml/outputs/letter_metrics.txt     (accuracy, precision, recall, F1)
  ml/outputs/letter_confusion_matrix.png
"""

import os
import sys
import json
import shutil
import numpy as np
import matplotlib
matplotlib.use("Agg")  # non-interactive backend for saving plots
import matplotlib.pyplot as plt
import seaborn as sns
from sklearn.model_selection import StratifiedKFold, cross_val_score
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC
from sklearn.pipeline import Pipeline
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    classification_report,
    confusion_matrix,
)
import joblib

# ── Paths ──────────────────────────────────────────────────────────
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
OUTPUT_DIR = os.path.join(BASE_DIR, "outputs")
MODELS_DIR = os.path.join(BASE_DIR, "models")

NPZ_PATH = os.path.join(OUTPUT_DIR, "letter_keypoints.npz")
LABELS_PATH = os.path.join(OUTPUT_DIR, "letter_labels.json")


def main():
    os.makedirs(MODELS_DIR, exist_ok=True)

    # ── 1. Load data ──────────────────────────────────────────────
    if not os.path.exists(NPZ_PATH):
        print(f"ERROR: Keypoints file not found at: {NPZ_PATH}")
        print("Run 01_extract_letter_keypoints.py first.")
        sys.exit(1)

    data = np.load(NPZ_PATH)
    X, y = data["X"], data["y"]

    with open(LABELS_PATH) as f:
        index_to_label = json.load(f)
    # JSON keys are strings → convert to int keys
    index_to_label = {int(k): v for k, v in index_to_label.items()}
    label_names = [index_to_label[i] for i in sorted(index_to_label)]
    n_classes = len(label_names)

    print(f"Loaded {X.shape[0]} samples, {X.shape[1]} features, {n_classes} classes")
    print(f"Classes: {', '.join(label_names)}")
    print()

    # ── 2. Train/test split ───────────────────────────────────────
    # Use stratified 80/20 split (same ratio the video dataset uses)
    from sklearn.model_selection import train_test_split
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.20, random_state=42, stratify=y,
    )
    print(f"Training set: {X_train.shape[0]} samples")
    print(f"Test set    : {X_test.shape[0]} samples")
    print()

    # ── 3. Build pipeline ─────────────────────────────────────────
    # StandardScaler → SVM with RBF kernel
    # The scaler is INSIDE the pipeline, so it gets saved with the model
    # and applied automatically at inference time.
    pipeline = Pipeline([
        ("scaler", StandardScaler()),
        ("svm", SVC(
            kernel="rbf",
            C=10.0,            # regularization (tuned via experimentation)
            gamma="scale",     # good default for scaled data
            probability=True,  # needed for confidence scores
            random_state=42,
        )),
    ])

    # ── 4. Cross-validate on training set ─────────────────────────
    print("Running 5-fold cross-validation on training set...")
    cv_scores = cross_val_score(
        pipeline, X_train, y_train, cv=5, scoring="accuracy", n_jobs=-1,
    )
    print(f"  CV accuracy: {cv_scores.mean():.4f} ± {cv_scores.std():.4f}")
    print()

    # ── 5. Train final model on full training set ─────────────────
    print("Training final model on full training set...")
    pipeline.fit(X_train, y_train)
    print("  Done!")
    print()

    # ── 6. Evaluate on test set ───────────────────────────────────
    y_pred = pipeline.predict(X_test)

    acc = accuracy_score(y_test, y_pred)
    prec = precision_score(y_test, y_pred, average="weighted")
    rec = recall_score(y_test, y_pred, average="weighted")
    f1 = f1_score(y_test, y_pred, average="weighted")

    print("=" * 50)
    print("  TEST SET METRICS")
    print("=" * 50)
    print(f"  Accuracy  : {acc:.4f}  ({acc*100:.1f}%)")
    print(f"  Precision : {prec:.4f}")
    print(f"  Recall    : {rec:.4f}")
    print(f"  F1-score  : {f1:.4f}")
    print("=" * 50)
    print()

    # Per-class report
    report = classification_report(y_test, y_pred, target_names=label_names)
    print("Per-class classification report:")
    print(report)

    # ── 7. Confusion matrix ───────────────────────────────────────
    cm = confusion_matrix(y_test, y_pred)
    fig, ax = plt.subplots(figsize=(14, 12))
    sns.heatmap(
        cm, annot=True, fmt="d", cmap="Blues",
        xticklabels=label_names, yticklabels=label_names, ax=ax,
    )
    ax.set_xlabel("Predicted")
    ax.set_ylabel("Actual")
    ax.set_title(f"Letter Model Confusion Matrix (Accuracy: {acc:.1%})")
    plt.tight_layout()

    cm_path = os.path.join(OUTPUT_DIR, "letter_confusion_matrix.png")
    fig.savefig(cm_path, dpi=150)
    plt.close(fig)
    print(f"Confusion matrix saved to: {cm_path}")

    # ── 8. Save model ─────────────────────────────────────────────
    model_path = os.path.join(MODELS_DIR, "letter_model.joblib")
    joblib.dump(pipeline, model_path)
    print(f"Model saved to: {model_path}")

    # Copy labels next to the model
    model_labels_path = os.path.join(MODELS_DIR, "letter_labels.json")
    shutil.copy2(LABELS_PATH, model_labels_path)
    print(f"Labels saved to: {model_labels_path}")

    # ── 9. Save metrics to file ───────────────────────────────────
    metrics_path = os.path.join(OUTPUT_DIR, "letter_metrics.txt")
    with open(metrics_path, "w") as f:
        f.write("BridgeSpeak – Letter Model Test Metrics\n")
        f.write("=" * 50 + "\n")
        f.write(f"Total test samples: {len(y_test)}\n")
        f.write(f"Accuracy  : {acc:.4f} ({acc*100:.1f}%)\n")
        f.write(f"Precision : {prec:.4f}\n")
        f.write(f"Recall    : {rec:.4f}\n")
        f.write(f"F1-score  : {f1:.4f}\n\n")
        f.write(f"CV accuracy (5-fold): {cv_scores.mean():.4f} ± {cv_scores.std():.4f}\n\n")
        f.write("Per-class report:\n")
        f.write(report)
    print(f"Metrics saved to: {metrics_path}")

    print()
    print("[SUCCESS] Letter model training complete!")
    print("   You can now test it with: python test_letter_model.py <image_path>")


if __name__ == "__main__":
    main()

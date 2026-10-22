"""
04_train_sign_model.py
======================
Trains an enhanced Bidirectional GRU neural network on extracted video keypoints
to classify 105 FSL signs with high accuracy.

Enhancements:
  - 3x Keypoint Data Augmentation (Gaussian jitter, coordinate scaling, temporal shifts)
  - 2-Layer Bidirectional GRU architecture (reading forward and backward in time)
  - Temporal Multi-Pooling Fusion (Global Average + Global Max Pooling)
  - Label Smoothing regularization (0.08)
  - Reports both Top-1 and Top-5 accuracy

Input:
  ml/outputs/video_keypoints_train.npz
  ml/outputs/video_keypoints_test.npz
  ml/outputs/sign_labels.json

Output:
  ml/models/sign_model.keras
  ml/models/sign_labels.json
  ml/outputs/sign_metrics.txt
  ml/outputs/sign_confusion_matrix.png
  ml/outputs/sign_training_history.png
"""

import os
import sys
import json
import shutil
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import seaborn as sns

# ── Paths ──────────────────────────────────────────────────────────
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
OUTPUT_DIR = os.path.join(BASE_DIR, "outputs")
MODELS_DIR = os.path.join(BASE_DIR, "models")

TRAIN_NPZ = os.path.join(OUTPUT_DIR, "video_keypoints_train.npz")
TEST_NPZ = os.path.join(OUTPUT_DIR, "video_keypoints_test.npz")
LABELS_JSON = os.path.join(OUTPUT_DIR, "sign_labels.json")


def augment_keypoints(X, noise_std=0.012, scale_range=(0.93, 1.07), max_shift=2):
    """
    Synthesize variations of hand & body keypoint sequences to prevent overfitting.
    """
    N, T, F = X.shape
    X_aug = X.copy()

    # 1. Random Spatial Scaling
    scales = np.random.uniform(scale_range[0], scale_range[1], size=(N, 1, 1)).astype(np.float32)
    mask = (X != 0.0).astype(np.float32)
    X_aug = X_aug * scales

    # 2. Gaussian Coordinate Jitter
    noise = np.random.normal(0, noise_std, size=(N, T, F)).astype(np.float32)
    X_aug = X_aug + (noise * mask)

    # 3. Temporal Jitter / Small Frame Shifts
    for i in range(N):
        shift = np.random.randint(-max_shift, max_shift + 1)
        if shift != 0:
            X_aug[i] = np.roll(X_aug[i], shift, axis=0)
            if shift > 0:
                X_aug[i, :shift] = 0.0
            else:
                X_aug[i, shift:] = 0.0

    return X_aug


def main():
    os.makedirs(MODELS_DIR, exist_ok=True)

    # ── 1. Load data ──────────────────────────────────────────────
    if not os.path.exists(TRAIN_NPZ):
        print(f"ERROR: {TRAIN_NPZ} not found.")
        print("Run 03_extract_video_keypoints.py first.")
        sys.exit(1)

    train_data = np.load(TRAIN_NPZ)
    test_data = np.load(TEST_NPZ)

    X_train, y_train = train_data["X"], train_data["y"]
    X_test, y_test = test_data["X"], test_data["y"]

    with open(LABELS_JSON, encoding="utf-8") as f:
        sign_labels = json.load(f)

    all_classes = sorted(set(y_train.tolist()) | set(y_test.tolist()))
    n_classes = max(all_classes) + 1

    print(f"Loaded raw training clips : {X_train.shape[0]} samples")
    print(f"Loaded raw testing clips  : {X_test.shape[0]} samples")
    print(f"Number of sign classes    : {n_classes}")
    print()

    # ── 2. Data Augmentation ──────────────────────────────────────
    print("Applying 3x keypoint data augmentation...")
    np.random.seed(42)
    X_aug1 = augment_keypoints(X_train, noise_std=0.010, scale_range=(0.95, 1.05))
    X_aug2 = augment_keypoints(X_train, noise_std=0.015, scale_range=(0.92, 1.08))

    X_train_exp = np.concatenate([X_train, X_aug1, X_aug2], axis=0)
    y_train_exp = np.concatenate([y_train, y_train, y_train], axis=0)

    # Shuffle training set
    perm = np.random.permutation(len(X_train_exp))
    X_train_exp = X_train_exp[perm]
    y_train_exp = y_train_exp[perm]

    print(f"Expanded training set     : {X_train_exp.shape[0]} samples")
    print()

    # ── 3. Import TensorFlow ──────────────────────────────────────
    print("Loading TensorFlow...")
    os.environ["TF_CPP_MIN_LOG_LEVEL"] = "2"
    import tensorflow as tf
    from tensorflow import keras
    from tensorflow.keras import layers, callbacks

    print(f"TensorFlow version: {tf.__version__}")
    gpus = tf.config.list_physical_devices("GPU")
    if gpus:
        print(f"GPU detected: {gpus[0].name}")
        for gpu in gpus:
            tf.config.experimental.set_memory_growth(gpu, True)
    else:
        print("Running on CPU.")
    print()

    # One-hot encode targets for label smoothing
    y_train_cat = keras.utils.to_categorical(y_train_exp, n_classes)
    y_test_cat = keras.utils.to_categorical(y_test, n_classes)

    # ── 4. Build Enhanced Bidirectional GRU Model ─────────────────
    seq_length = X_train.shape[1]   # 40 frames
    n_features = X_train.shape[2]   # 258

    inputs = layers.Input(shape=(seq_length, n_features))
    x = layers.Masking(mask_value=0.0)(inputs)

    # Bidirectional GRU Layer 1
    x = layers.Bidirectional(layers.GRU(128, return_sequences=True, dropout=0.25))(x)
    x = layers.BatchNormalization()(x)

    # Bidirectional GRU Layer 2
    x = layers.Bidirectional(layers.GRU(96, return_sequences=True, dropout=0.25))(x)
    x = layers.BatchNormalization()(x)

    # Temporal Multi-Pooling Fusion
    avg_pool = layers.GlobalAveragePooling1D()(x)
    max_pool = layers.GlobalMaxPooling1D()(x)
    concat = layers.Concatenate()([avg_pool, max_pool])

    # Dense Classification Head
    x = layers.Dense(192, activation="relu")(concat)
    x = layers.BatchNormalization()(x)
    x = layers.Dropout(0.4)(x)
    x = layers.Dense(128, activation="relu")(x)
    x = layers.BatchNormalization()(x)
    x = layers.Dropout(0.3)(x)
    outputs = layers.Dense(n_classes, activation="softmax")(x)

    model = keras.Model(inputs=inputs, outputs=outputs)
    model.compile(
        optimizer=keras.optimizers.Adam(learning_rate=1.5e-3),
        loss=keras.losses.CategoricalCrossentropy(label_smoothing=0.08),
        metrics=["accuracy"],
    )

    model.summary()
    print()

    # ── 5. Callbacks ──────────────────────────────────────────────
    cb_list = [
        callbacks.EarlyStopping(
            monitor="val_loss",
            patience=12,
            restore_best_weights=True,
            verbose=1,
        ),
        callbacks.ReduceLROnPlateau(
            monitor="val_loss",
            factor=0.5,
            patience=4,
            min_lr=1e-5,
            verbose=1,
        ),
    ]

    # ── 6. Train ──────────────────────────────────────────────────
    print("Training enhanced GRU model...")
    history = model.fit(
        X_train_exp, y_train_cat,
        validation_data=(X_test, y_test_cat),
        epochs=70,
        batch_size=48,
        callbacks=cb_list,
        verbose=1,
    )
    print()

    # ── 7. Plot training history ──────────────────────────────────
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(14, 5))

    ax1.plot(history.history["loss"], label="Train Loss")
    ax1.plot(history.history["val_loss"], label="Val Loss")
    ax1.set_xlabel("Epoch")
    ax1.set_ylabel("Loss")
    ax1.set_title("Training & Validation Loss")
    ax1.legend()
    ax1.grid(True, alpha=0.3)

    ax2.plot(history.history["accuracy"], label="Train Accuracy")
    ax2.plot(history.history["val_accuracy"], label="Val Accuracy")
    ax2.set_xlabel("Epoch")
    ax2.set_ylabel("Accuracy")
    ax2.set_title("Training & Validation Accuracy")
    ax2.legend()
    ax2.grid(True, alpha=0.3)

    plt.tight_layout()
    hist_path = os.path.join(OUTPUT_DIR, "sign_training_history.png")
    fig.savefig(hist_path, dpi=150)
    plt.close(fig)
    print(f"Training history plot saved to: {hist_path}")

    # ── 8. Evaluate on test set ───────────────────────────────────
    from sklearn.metrics import (
        accuracy_score,
        precision_score,
        recall_score,
        f1_score,
        classification_report,
        confusion_matrix,
    )

    y_pred_probs = model.predict(X_test, verbose=0)
    y_pred = np.argmax(y_pred_probs, axis=1)

    acc = accuracy_score(y_test, y_pred)
    top5_acc = tf.keras.metrics.sparse_top_k_categorical_accuracy(y_test, y_pred_probs, k=5).numpy().mean()
    prec = precision_score(y_test, y_pred, average="weighted", zero_division=0)
    rec = recall_score(y_test, y_pred, average="weighted", zero_division=0)
    f1 = f1_score(y_test, y_pred, average="weighted", zero_division=0)

    print()
    print("=" * 50)
    print("  TEST SET METRICS")
    print("=" * 50)
    print(f"  Top-1 Accuracy : {acc:.4f}  ({acc*100:.2f}%)")
    print(f"  Top-5 Accuracy : {top5_acc:.4f}  ({top5_acc*100:.2f}%)")
    print(f"  Precision      : {prec:.4f}")
    print(f"  Recall         : {rec:.4f}")
    print(f"  F1-score       : {f1:.4f}")
    print("=" * 50)
    print()

    # Build label names for the report
    label_names = []
    for i in range(n_classes):
        if str(i) in sign_labels:
            label_names.append(sign_labels[str(i)].get("name", str(i)))
        else:
            label_names.append(str(i))

    present_classes = sorted(set(y_test))
    present_names = [label_names[c] for c in present_classes]

    report = classification_report(
        y_test, y_pred,
        labels=present_classes,
        target_names=present_names,
        zero_division=0,
    )

    # ── 9. Confusion matrix ───────────────────────────────────────
    cm = confusion_matrix(y_test, y_pred, labels=present_classes)
    fig_size = max(16, len(present_classes) * 0.2)
    fig, ax = plt.subplots(figsize=(fig_size, fig_size))
    sns.heatmap(
        cm, cmap="Blues", ax=ax,
        xticklabels=present_names, yticklabels=present_names,
        annot=(len(present_classes) <= 30),
        fmt="d" if len(present_classes) <= 30 else "",
    )
    ax.set_xlabel("Predicted")
    ax.set_ylabel("Actual")
    ax.set_title(f"Sign Model Confusion Matrix (Top-1: {acc:.1%}, Top-5: {top5_acc:.1%})")
    plt.xticks(rotation=90, fontsize=6)
    plt.yticks(fontsize=6)
    plt.tight_layout()

    cm_path = os.path.join(OUTPUT_DIR, "sign_confusion_matrix.png")
    fig.savefig(cm_path, dpi=150)
    plt.close(fig)
    print(f"Confusion matrix saved to: {cm_path}")

    # ── 10. Save model ────────────────────────────────────────────
    model_path = os.path.join(MODELS_DIR, "sign_model.keras")
    model.save(model_path)
    print(f"Model saved to: {model_path}")

    model_labels_path = os.path.join(MODELS_DIR, "sign_labels.json")
    shutil.copy2(LABELS_JSON, model_labels_path)
    print(f"Labels saved to: {model_labels_path}")

    # ── 11. Save metrics ──────────────────────────────────────────
    metrics_path = os.path.join(OUTPUT_DIR, "sign_metrics.txt")
    with open(metrics_path, "w", encoding="utf-8") as f:
        f.write("BridgeSpeak – Enhanced Sign Video Model Test Metrics\n")
        f.write("=" * 55 + "\n")
        f.write(f"Total test samples: {len(y_test)}\n")
        f.write(f"Number of classes : {len(present_classes)}\n")
        f.write(f"Top-1 Accuracy    : {acc:.4f} ({acc*100:.2f}%)\n")
        f.write(f"Top-5 Accuracy    : {top5_acc:.4f} ({top5_acc*100:.2f}%)\n")
        f.write(f"Precision         : {prec:.4f}\n")
        f.write(f"Recall            : {rec:.4f}\n")
        f.write(f"F1-score          : {f1:.4f}\n\n")
        f.write(f"Epochs trained    : {len(history.history['loss'])}\n")
        f.write(f"Best val_loss     : {min(history.history['val_loss']):.4f}\n\n")
        f.write("Per-class report:\n")
        f.write(report)
    print(f"Metrics saved to: {metrics_path}")

    print()
    print("[SUCCESS] Enhanced sign video model training complete!")
    print(f"   Top-1 Accuracy: {acc*100:.2f}% | Top-5 Accuracy: {top5_acc*100:.2f}%")
    print("   Test with: python test_sign_model.py <sign_name_or_video>")


if __name__ == "__main__":
    main()

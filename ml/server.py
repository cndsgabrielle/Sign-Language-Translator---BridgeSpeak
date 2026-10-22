"""
server.py – BridgeSpeak Flask API Server
========================================
Serves predictions for:
  - POST /predict-letter  (SVM model on FSL alphabet images)
  - POST /predict-video   (GRU model on FSL sign videos)
"""

import os
os.environ["OMP_NUM_THREADS"] = "1"
os.environ["OPENBLAS_NUM_THREADS"] = "1"
os.environ["MKL_NUM_THREADS"] = "1"
os.environ["VECLIB_MAXIMUM_THREADS"] = "1"
os.environ["NUMEXPR_NUM_THREADS"] = "1"
os.environ["TF_CPP_MIN_LOG_LEVEL"] = "2"
os.environ["TF_ENABLE_ONEDNN_OPTS"] = "0"

import json
import tempfile
import joblib
import cv2
import numpy as np
from flask import Flask, request, jsonify
from flask_cors import CORS

from preprocessing import (
    extract_hand_landmarks_from_image,
    normalize_hand_landmarks,
    preprocess_single_video,
)
from fsl_dictionary import FSL_105_DICTIONARY, FSL_LETTER_DICTIONARY

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODELS_DIR = os.path.join(BASE_DIR, "models")
LETTER_MODEL_PATH = os.path.join(MODELS_DIR, "letter_model.joblib")
LETTER_LABELS_PATH = os.path.join(MODELS_DIR, "letter_labels.json")
SIGN_MODEL_PATH = os.path.join(MODELS_DIR, "sign_model.keras")
SIGN_LABELS_PATH = os.path.join(MODELS_DIR, "sign_labels.json")

app = Flask(__name__)
CORS(app)  # Enable CORS for the front-end (http://localhost:5173)

# Load Letter Model
letter_pipeline = None
letter_labels = {}
if os.path.exists(LETTER_MODEL_PATH) and os.path.exists(LETTER_LABELS_PATH):
    try:
        letter_pipeline = joblib.load(LETTER_MODEL_PATH)
        with open(LETTER_LABELS_PATH, "r", encoding="utf-8") as f:
            letter_labels = {int(k): v for k, v in json.load(f).items()}
        print(f"[OK] Loaded letter model with {len(letter_labels)} classes.")
    except Exception as e:
        print(f"[ERROR] Failed to load letter model: {e}")
else:
    print("[WARNING] Letter model not found. Train it with 02_train_letter_model.py")

# Load Sign Video Model
sign_model = None
sign_labels = {}
if os.path.exists(SIGN_MODEL_PATH) and os.path.exists(SIGN_LABELS_PATH):
    try:
        os.environ["TF_CPP_MIN_LOG_LEVEL"] = "2"
        os.environ["TF_ENABLE_ONEDNN_OPTS"] = "0"
        import tensorflow as tf
        tf.config.threading.set_intra_op_parallelism_threads(1)
        tf.config.threading.set_inter_op_parallelism_threads(1)
        sign_model = tf.keras.models.load_model(SIGN_MODEL_PATH, compile=False)
        with open(SIGN_LABELS_PATH, "r", encoding="utf-8") as f:
            sign_labels = json.load(f)
        print(f"[OK] Loaded sign video model with {len(sign_labels)} classes (lightweight mode).")
    except Exception as e:
        print(f"[ERROR] Failed to load sign video model: {e}")
else:
    print("[WARNING] Sign model not found. Train it with 04_train_sign_model.py")


@app.route("/", methods=["GET"])
@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "healthy",
        "service": "BridgeSpeak API",
        "letter_model": letter_pipeline is not None,
        "sign_model": sign_model is not None,
    })


@app.route("/predict-letter", methods=["POST"])
def predict_letter():
    if letter_pipeline is None:
        return jsonify({"error": "Letter model is not loaded on the server."}), 500

    if "file" not in request.files:
        return jsonify({"error": "No file uploaded. Please upload an image file under the 'file' field."}), 400

    file = request.files["file"]
    if file.filename == "":
        return jsonify({"error": "Empty filename."}), 400

    # Read image from stream
    try:
        file_bytes = np.frombuffer(file.read(), np.uint8)
        image_bgr = cv2.imdecode(file_bytes, cv2.IMREAD_COLOR)
        if image_bgr is None:
            return jsonify({"error": "Invalid image format. Could not decode image."}), 400
    except Exception as e:
        return jsonify({"error": f"Error reading image: {str(e)}"}), 400

    # Extract 21 hand landmarks using MediaPipe
    landmarks = extract_hand_landmarks_from_image(image_bgr)
    if landmarks is None:
        return jsonify({
            "error": "No hand detected in the image. Please make sure your hand is well-lit and clearly visible in the frame."
        }), 400

    # Normalize to 63 features
    features = normalize_hand_landmarks(landmarks).reshape(1, -1)

    # Predict with SVM pipeline
    probabilities = letter_pipeline.predict_proba(features)[0]
    predicted_idx = int(np.argmax(probabilities))
    predicted_letter = letter_labels.get(predicted_idx, "Unknown")
    confidence = float(probabilities[predicted_idx])

    # Look up authentic Filipino information from dictionary
    letter_info = FSL_LETTER_DICTIONARY.get(predicted_letter, {})
    filipino_sign = letter_info.get("filipino", f"Titik {predicted_letter}")
    english_sign = letter_info.get("english", f"Letter {predicted_letter}")
    category = letter_info.get("category", "Pagbabaybay · Alphabet")
    meaning = letter_info.get(
        "meaning",
        f"Porma ng kamay sa alpabeto ng Filipino Sign Language para sa titik {predicted_letter}."
    )

    # Build top alternatives (excluding the winner)
    sorted_indices = np.argsort(probabilities)[::-1]
    alternatives = []
    for idx in sorted_indices[1:5]:
        alt_code = letter_labels.get(int(idx), "Unknown")
        alt_info = FSL_LETTER_DICTIONARY.get(alt_code, {})
        alternatives.append({
            "sign": alt_info.get("filipino", alt_code),
            "english": alt_info.get("english", f"Letter {alt_code}"),
            "confidence": float(probabilities[idx]),
        })

    return jsonify({
        "sign": filipino_sign,
        "english": english_sign,
        "category": category,
        "meaning": meaning,
        "explanation": meaning,
        "confidence": confidence,
        "alternatives": alternatives,
    })


@app.route("/predict-video", methods=["POST"])
def predict_video():
    if sign_model is None:
        return jsonify({"error": "Sign video model is not loaded on the server."}), 500

    if "file" not in request.files:
        return jsonify({"error": "No file uploaded. Please upload a video file under the 'file' field."}), 400

    file = request.files["file"]
    if file.filename == "":
        return jsonify({"error": "Empty filename."}), 400

    suffix = os.path.splitext(file.filename)[1] or ".mp4"
    tmp_path = None
    try:
        with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as tmp:
            tmp_path = tmp.name
            file.save(tmp_path)

        keypoints = preprocess_single_video(tmp_path, target_frames=40)
        keypoints_batch = np.expand_dims(keypoints, axis=0)

        # Direct forward pass without heavy .predict() pipeline
        preds = sign_model(keypoints_batch, training=False)
        probs = np.array(preds)[0]
        del keypoints_batch

        if np.isnan(probs).any():
            probs = np.nan_to_num(probs, nan=0.0)
            probs_sum = probs.sum()
            if probs_sum > 0:
                probs = probs / probs_sum
            else:
                probs = np.ones_like(probs) / len(probs)
        pred_class = int(np.argmax(probs))
        confidence = float(probs[pred_class])

        sign_info = sign_labels.get(str(pred_class), {})
        raw_name = sign_info.get("name", f"Class {pred_class}")
        raw_category = sign_info.get("category", "FSL sign")

        # Look up authentic Filipino information from dictionary
        fsl_info = FSL_105_DICTIONARY.get(pred_class, {})
        filipino_sign = fsl_info.get("filipino", raw_name.title())
        english_sign = fsl_info.get("english", raw_name.title())
        category = fsl_info.get("category", raw_category)
        meaning = fsl_info.get("meaning", f"Isang karaniwang senyas sa Filipino Sign Language para sa '{english_sign}'.")

        sorted_indices = np.argsort(probs)[::-1]
        alternatives = []
        for idx in sorted_indices[1:5]:
            alt_info = sign_labels.get(str(int(idx)), {})
            alt_fsl = FSL_105_DICTIONARY.get(int(idx), {})
            alternatives.append({
                "sign": alt_fsl.get("filipino", alt_info.get("name", f"Class {idx}")),
                "english": alt_fsl.get("english", alt_info.get("name", f"Class {idx}")),
                "confidence": float(probs[idx]),
            })

        return jsonify({
            "sign": filipino_sign,
            "english": english_sign,
            "category": category,
            "meaning": meaning,
            "explanation": meaning,
            "confidence": confidence,
            "alternatives": alternatives,
        })
    except Exception as e:
        return jsonify({"error": f"Error processing video: {str(e)}"}), 500
    finally:
        if tmp_path and os.path.exists(tmp_path):
            try:
                os.remove(tmp_path)
            except Exception:
                pass
        import gc
        gc.collect()


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    print("=" * 50)
    print(f"  BridgeSpeak Flask API running on port {port}")
    print(f"  Letter Model: {'Ready' if letter_pipeline else 'Missing'}")
    print(f"  Sign Model  : {'Ready' if sign_model else 'Missing'}")
    print("=" * 50)
    app.run(host="0.0.0.0", port=port, debug=False)

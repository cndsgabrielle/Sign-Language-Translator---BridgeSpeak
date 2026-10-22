"""
preprocessing.py  –  Shared preprocessing for BridgeSpeak
==========================================================
This is the SINGLE SOURCE OF TRUTH for all MediaPipe extraction,
normalization, and padding/resampling logic.

Import these functions in training scripts AND in the Flask backend
so that training and inference use identical preprocessing.

Functions
---------
extract_hand_landmarks_from_image(image_bgr)
    → numpy array of shape (21, 3) or None

normalize_hand_landmarks(landmarks_21x3)
    → numpy array of shape (63,) — flattened, wrist-centered, scale-normalized

extract_holistic_keypoints_from_frame(frame_bgr)
    → numpy array of shape (258,) or zeros

normalize_holistic_keypoints(keypoints_258)
    → numpy array of shape (258,) — shoulder-centered, scale-normalized

extract_video_keypoints(video_path, target_frames=40)
    → numpy array of shape (target_frames, 258)

preprocess_single_image(image_path_or_bgr)
    → numpy array of shape (63,) ready for the letter SVM

preprocess_single_video(video_path, target_frames=40)
    → numpy array of shape (target_frames, 258) ready for the sign GRU
"""

import os
import cv2
import numpy as np
import mediapipe as mp

# Defensive check for mp.solutions across various MediaPipe package builds
try:
    if not hasattr(mp, "solutions"):
        import mediapipe.python.solutions as mp_solutions
        mp.solutions = mp_solutions
except Exception:
    pass


# ═══════════════════════════════════════════════════════════════════
# MediaPipe model singletons – created once, reused across calls
# ═══════════════════════════════════════════════════════════════════

_mp_hands = None
_mp_holistic = None


def _get_hands_model():
    """Lazy-load the MediaPipe Hands model (singleton)."""
    global _mp_hands
    if _mp_hands is None:
        _mp_hands = mp.solutions.hands.Hands(
            static_image_mode=True,   # True for single images
            max_num_hands=1,          # FSL letters use one hand
            min_detection_confidence=0.5,
        )
    return _mp_hands


def _get_holistic_model():
    """Lazy-load the MediaPipe Holistic model (singleton)."""
    global _mp_holistic
    if _mp_holistic is None:
        _mp_holistic = mp.solutions.holistic.Holistic(
            static_image_mode=False,  # False for video sequences
            model_complexity=1,
            min_detection_confidence=0.5,
            min_tracking_confidence=0.5,
        )
    return _mp_holistic


# ═══════════════════════════════════════════════════════════════════
# LETTER MODEL helpers  (static images → 21 hand landmarks)
# ═══════════════════════════════════════════════════════════════════

def extract_hand_landmarks_from_image(image_bgr: np.ndarray):
    """
    Run MediaPipe Hands on a BGR image.

    Returns
    -------
    np.ndarray of shape (21, 3) with (x, y, z) per landmark,
    or None if no hand was detected.
    """
    hands = _get_hands_model()
    image_rgb = cv2.cvtColor(image_bgr, cv2.COLOR_BGR2RGB)
    results = hands.process(image_rgb)

    if results.multi_hand_landmarks:
        hand = results.multi_hand_landmarks[0]  # take the first hand
        landmarks = np.array(
            [[lm.x, lm.y, lm.z] for lm in hand.landmark],
            dtype=np.float32,
        )  # shape (21, 3)
        return landmarks
    return None


def normalize_hand_landmarks(landmarks_21x3: np.ndarray) -> np.ndarray:
    """
    Normalize 21 hand landmarks:
      1. Center on the wrist (landmark 0).
      2. Scale so that the max distance from wrist = 1.0.
      3. Flatten to a 1-D vector of length 63.

    Parameters
    ----------
    landmarks_21x3 : np.ndarray of shape (21, 3)

    Returns
    -------
    np.ndarray of shape (63,)
    """
    wrist = landmarks_21x3[0]
    centered = landmarks_21x3 - wrist  # translate wrist to origin

    # Scale: divide by the max Euclidean distance from the wrist
    distances = np.linalg.norm(centered, axis=1)
    max_dist = distances.max()
    if max_dist > 0:
        centered = centered / max_dist

    return centered.flatten().astype(np.float32)  # (63,)


# ═══════════════════════════════════════════════════════════════════
# SIGN VIDEO MODEL helpers  (video frames → holistic keypoints)
# ═══════════════════════════════════════════════════════════════════

# Keypoint counts per landmark group
_N_POSE = 33       # pose landmarks
_N_FACE = 468      # face mesh landmarks (we keep only 10 key ones)
_N_HAND = 21       # per hand

# We keep a SUBSET of face landmarks to reduce dimensionality:
# eyebrow inner, eye outer, nose tip, mouth corners, chin
_FACE_SUBSET_INDICES = [70, 105, 107, 336, 334, 300, 1, 61, 291, 199]
_N_FACE_SUBSET = len(_FACE_SUBSET_INDICES)  # 10

# Total features per frame:
#   pose (33×3=99) + face_subset (10×3=30) + left_hand (21×3=63) + right_hand (21×3=63) = 255
# We pad with 3 extra zeros to get a round 258 (divisible by 3)
FEATURES_PER_FRAME = (_N_POSE + _N_FACE_SUBSET + _N_HAND + _N_HAND) * 3  # 255
FEATURES_PER_FRAME_PADDED = 258  # nice round number


def _results_to_keypoints(results) -> np.ndarray:
    """Convert MediaPipe Holistic results into a (258,) padded feature vector."""
    def _to_array(landmark_list, n_landmarks, subset_indices=None):
        if landmark_list is None:
            if subset_indices is not None:
                return np.zeros(len(subset_indices) * 3, dtype=np.float32)
            return np.zeros(n_landmarks * 3, dtype=np.float32)
        all_lm = np.array(
            [[lm.x, lm.y, lm.z] for lm in landmark_list.landmark],
            dtype=np.float32,
        )
        if subset_indices is not None:
            all_lm = all_lm[subset_indices]
        return all_lm.flatten()

    pose = _to_array(results.pose_landmarks, _N_POSE)
    face = _to_array(results.face_landmarks, _N_FACE, _FACE_SUBSET_INDICES)
    lh   = _to_array(results.left_hand_landmarks, _N_HAND)
    rh   = _to_array(results.right_hand_landmarks, _N_HAND)

    combined = np.concatenate([pose, face, lh, rh])  # (255,)
    padded = np.zeros(FEATURES_PER_FRAME_PADDED, dtype=np.float32)
    padded[: len(combined)] = combined
    return padded


def extract_holistic_keypoints_from_frame(frame_bgr: np.ndarray) -> np.ndarray:
    """
    Run MediaPipe Holistic on a single BGR frame.

    Returns
    -------
    np.ndarray of shape (258,)
    """
    h, w = frame_bgr.shape[:2]
    max_dim = 480
    if max(h, w) > max_dim:
        scale = max_dim / float(max(h, w))
        frame_bgr = cv2.resize(frame_bgr, (int(w * scale), int(h * scale)), interpolation=cv2.INTER_AREA)

    holistic = _get_holistic_model()
    frame_rgb = cv2.cvtColor(frame_bgr, cv2.COLOR_BGR2RGB)
    results = holistic.process(frame_rgb)
    return _results_to_keypoints(results)


def normalize_holistic_keypoints(keypoints: np.ndarray) -> np.ndarray:
    """
    Normalize a (258,) holistic keypoint vector relative to the
    signer's shoulders (pose landmarks 11 and 12).

    The pose section is the first 99 values (33 landmarks × 3).
    Landmarks 11 and 12 are left and right shoulders.

    Steps:
      1. Compute shoulder midpoint.
      2. Subtract midpoint from all (x, y, z) triplets.
      3. Scale by inter-shoulder distance.

    Returns
    -------
    np.ndarray of shape (258,)
    """
    kp = keypoints.copy()

    # Reshape the pose portion to (33, 3) to find shoulders
    pose_section = kp[:99].reshape(33, 3)
    left_shoulder = pose_section[11]
    right_shoulder = pose_section[12]

    midpoint = (left_shoulder + right_shoulder) / 2.0
    shoulder_dist = np.linalg.norm(left_shoulder - right_shoulder)

    if shoulder_dist < 1e-6:
        # Shoulders not detected or overlapping → skip normalization
        return kp

    # Reshape ALL keypoints as (N, 3) triplets, center & scale
    n_triplets = FEATURES_PER_FRAME_PADDED // 3  # 86
    triplets = kp[: n_triplets * 3].reshape(n_triplets, 3)
    triplets = (triplets - midpoint) / shoulder_dist
    kp[: n_triplets * 3] = triplets.flatten()

    return kp.astype(np.float32)


def resample_or_pad(sequence: np.ndarray, target_frames: int) -> np.ndarray:
    """
    Resample a variable-length sequence to a fixed number of frames.

    - If the sequence is longer than target_frames, uniformly subsample.
    - If shorter, pad with zeros at the end.
    - If exactly the right length, return as-is.

    Parameters
    ----------
    sequence : np.ndarray of shape (T, D)
    target_frames : int

    Returns
    -------
    np.ndarray of shape (target_frames, D)
    """
    T, D = sequence.shape
    if T == target_frames:
        return sequence
    elif T > target_frames:
        # Uniform subsample: pick evenly-spaced indices
        indices = np.linspace(0, T - 1, target_frames, dtype=int)
        return sequence[indices]
    else:
        # Zero-pad at the end
        padded = np.zeros((target_frames, D), dtype=np.float32)
        padded[:T] = sequence
        return padded


def extract_video_keypoints(
    video_path: str,
    target_frames: int = 40,
) -> np.ndarray:
    """
    End-to-end: read a video → extract + normalize holistic keypoints
    per frame → resample/pad to target_frames.

    Returns
    -------
    np.ndarray of shape (target_frames, 258)
    """
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        raise FileNotFoundError(f"Cannot open video: {video_path}")

    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    target_indices = None
    if total_frames > target_frames:
        target_indices = set(np.linspace(0, total_frames - 1, target_frames, dtype=int))

    frames_keypoints = []
    frame_idx = 0

    with mp.solutions.holistic.Holistic(
        static_image_mode=False,
        model_complexity=0,
        min_detection_confidence=0.5,
        min_tracking_confidence=0.5,
    ) as holistic:
        while True:
            ret, frame = cap.read()
            if not ret:
                break

            # Only process frames that match the targeted indices
            if target_indices is None or frame_idx in target_indices:
                h, w = frame.shape[:2]
                max_dim = 480
                if max(h, w) > max_dim:
                    scale = max_dim / float(max(h, w))
                    frame = cv2.resize(frame, (int(w * scale), int(h * scale)), interpolation=cv2.INTER_AREA)

                frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
                results = holistic.process(frame_rgb)
                kp = _results_to_keypoints(results)
                kp = normalize_holistic_keypoints(kp)
                frames_keypoints.append(kp)

            frame_idx += 1
            if target_indices is not None and len(frames_keypoints) >= target_frames:
                break

    cap.release()
    import gc
    gc.collect()

    if len(frames_keypoints) == 0:
        # Return zeros if video is empty / corrupt
        return np.zeros((target_frames, FEATURES_PER_FRAME_PADDED), dtype=np.float32)

    sequence = np.array(frames_keypoints, dtype=np.float32)  # (T, 258)
    return resample_or_pad(sequence, target_frames)


# ═══════════════════════════════════════════════════════════════════
# HIGH-LEVEL CONVENIENCE FUNCTIONS  (used by Flask & test scripts)
# ═══════════════════════════════════════════════════════════════════

def preprocess_single_image(image_input) -> np.ndarray | None:
    """
    Preprocess a single image for the letter SVM model.

    Parameters
    ----------
    image_input : str (file path) or np.ndarray (BGR image)

    Returns
    -------
    np.ndarray of shape (63,) or None if no hand detected.
    """
    if isinstance(image_input, str):
        image_bgr = cv2.imread(image_input)
        if image_bgr is None:
            raise FileNotFoundError(f"Cannot read image: {image_input}")
    else:
        image_bgr = image_input

    landmarks = extract_hand_landmarks_from_image(image_bgr)
    if landmarks is None:
        return None
    return normalize_hand_landmarks(landmarks)


def preprocess_single_video(video_path: str, target_frames: int = 40) -> np.ndarray:
    """
    Preprocess a single video for the sign GRU model.

    Parameters
    ----------
    video_path : str
    target_frames : int

    Returns
    -------
    np.ndarray of shape (target_frames, 258)
    """
    return extract_video_keypoints(video_path, target_frames)

"""
AI inference service for virtual try-on via the FASHN API
(https://docs.fashn.ai/).

Design goals:
  * never crash the request thread on a provider error
  * bounded polling for the async prediction result
  * deterministic, typed return value
  * optional simulation mode for local development / demos with no API key
"""
import base64
import logging
import time

import requests

logger = logging.getLogger(__name__)

FASHN_API_BASE = "https://api.fashn.ai/v1"

# VOSKI categories -> FASHN categories
_CATEGORY_MAP = {
    "upper_body": "tops",
    "lower_body": "bottoms",
    "dresses": "one-pieces",
}

_TERMINAL_STATUSES = {"completed", "failed", "canceled", "time_out"}


class AIResult:
    def __init__(self, success, url=None, mode="simulated", error=None):
        self.success = success
        self.url = url
        self.mode = mode
        self.error = error


def _image_to_data_uri(path):
    ext = path.rsplit(".", 1)[-1].lower()
    mime = "image/png" if ext == "png" else "image/jpeg"
    with open(path, "rb") as f:
        encoded = base64.b64encode(f.read()).decode("ascii")
    return f"data:{mime};base64,{encoded}"


def _build_inputs(config, person_uri, garment_uri, category):
    """Build the per-model `inputs` block. tryon-max and tryon-v1.6 have different
    schemas (verified against the live API), so we branch on the model name."""
    model = config.get("FASHN_MODEL_NAME", "tryon-max")
    out_fmt = config.get("FASHN_OUTPUT_FORMAT", "png")

    if model.startswith("tryon-max"):
        # Highest-fidelity model: garment is `product_image`; quality lever is
        # `resolution` (1k|2k|4k). Category/segmentation are handled internally.
        return {
            "model_image": person_uri,
            "product_image": garment_uri,
            "resolution": config.get("FASHN_RESOLUTION", "4k"),
            "output_format": out_fmt,
        }

    # tryon-v1.6 (and similar): garment is `garment_image`; quality lever is `mode`.
    return {
        "model_image": person_uri,
        "garment_image": garment_uri,
        "category": _CATEGORY_MAP.get(category, "auto"),
        "mode": config.get("FASHN_MODE", "quality"),
        "output_format": out_fmt,
    }


def _run_fashn(config, person_path, garment_path, category, poll_timeout=180, poll_interval=3):
    api_key = config["FASHN_API_KEY"]
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }

    payload = {
        "model_name": config.get("FASHN_MODEL_NAME", "tryon-max"),
        "inputs": _build_inputs(
            config,
            _image_to_data_uri(person_path),
            _image_to_data_uri(garment_path),
            category,
        ),
    }
    logger.info(
        "FASHN /run model=%s resolution/mode=%s",
        payload["model_name"],
        payload["inputs"].get("resolution") or payload["inputs"].get("mode"),
    )

    resp = requests.post(f"{FASHN_API_BASE}/run", json=payload, headers=headers, timeout=30)
    resp.raise_for_status()
    prediction_id = resp.json()["id"]

    deadline = time.monotonic() + poll_timeout
    while time.monotonic() < deadline:
        status_resp = requests.get(f"{FASHN_API_BASE}/status/{prediction_id}", headers=headers, timeout=30)
        status_resp.raise_for_status()
        data = status_resp.json()
        status = data.get("status")

        if status == "completed":
            output = data.get("output") or []
            if not output:
                raise ValueError("FASHN returned no output images.")
            return str(output[0])

        if status in _TERMINAL_STATUSES:
            raise ValueError(f"FASHN prediction {status}: {data.get('error')}")

        time.sleep(poll_interval)

    raise TimeoutError(f"FASHN prediction {prediction_id} did not finish within {poll_timeout}s.")


def run_tryon(config, person_path, garment_path, garment_des="", category="upper_body",
              max_retries=2):
    """
    Execute a virtual try-on. Returns an AIResult.

    If a FASHN API key is configured it calls the real model (with retries).
    Otherwise, if AI_ALLOW_SIMULATION is on, it returns a demo image so the UX is
    still exercisable locally. If simulation is off and no key exists, it errors.
    """
    api_key = config.get("FASHN_API_KEY", "")
    if api_key:
        last_error = None
        for attempt in range(1, max_retries + 1):
            try:
                logger.info("FASHN try-on attempt %s/%s", attempt, max_retries)
                url = _run_fashn(config, person_path, garment_path, category)
                logger.info("FASHN try-on succeeded.")
                return AIResult(True, url=url, mode="live")
            except Exception as exc:  # noqa: BLE001 - provider can raise many types
                last_error = str(exc)
                logger.warning("Try-on attempt %s failed: %s", attempt, last_error)
                if attempt < max_retries:
                    time.sleep(min(2 ** attempt, 8))
        # All retries exhausted
        if config.get("AI_ALLOW_SIMULATION"):
            logger.error("Try-on failed after retries; falling back to simulation.")
            return _simulate(last_error)
        return AIResult(False, mode="live", error=f"AI inference failed: {last_error}")

    # No API key configured
    if config.get("AI_ALLOW_SIMULATION"):
        logger.warning("No FASHN_API_KEY set - running simulated try-on.")
        return _simulate()
    return AIResult(
        False, mode="live",
        error="AI inference is not configured (missing FASHN_API_KEY).",
    )


def _simulate(note=None):
    # Short, deterministic delay to mimic latency without blocking workers long.
    time.sleep(1.5)
    demo_url = "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=800&q=80"
    return AIResult(True, url=demo_url, mode="simulated", error=note)

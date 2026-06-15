"""
Secure file-upload handling.

Defence in depth:
  * extension allow-list
  * MIME/content sniffing via Pillow (rejects files that aren't real images)
  * size limit is enforced globally by Flask MAX_CONTENT_LENGTH
  * randomised, path-traversal-safe filenames (uuid + secure_filename)
  * images are re-encoded, which strips EXIF/metadata and any polyglot payloads
"""
import os
import uuid
import io
from werkzeug.utils import secure_filename
from PIL import Image, UnidentifiedImageError

PIL_FORMAT = {"png": "PNG", "jpg": "JPEG", "jpeg": "JPEG", "webp": "WEBP"}


def _ext(filename: str) -> str:
    return filename.rsplit(".", 1)[1].lower() if "." in filename else ""


def is_allowed(filename: str, allowed: set) -> bool:
    return "." in filename and _ext(filename) in allowed


class UploadError(Exception):
    pass


def save_image(file_storage, folder: str, prefix: str, allowed: set) -> str:
    """
    Validate and persist an uploaded image. Returns the stored filename.
    Raises UploadError on any problem.
    """
    if not file_storage or file_storage.filename == "":
        raise UploadError("No file provided.")

    if not is_allowed(file_storage.filename, allowed):
        raise UploadError("Unsupported file type. Allowed: PNG, JPG, JPEG, WEBP.")

    ext = _ext(file_storage.filename)
    raw = file_storage.read()
    if not raw:
        raise UploadError("Empty file.")

    # Verify it is genuinely an image, then re-encode to strip metadata/payloads.
    try:
        img = Image.open(io.BytesIO(raw))
        img.verify()  # integrity check
        img = Image.open(io.BytesIO(raw))  # reopen (verify consumes the file)
        img = img.convert("RGB") if ext in ("jpg", "jpeg") else img.convert("RGBA") if ext == "png" else img.convert("RGB")
    except (UnidentifiedImageError, OSError):
        raise UploadError("File is not a valid image.")

    os.makedirs(folder, exist_ok=True)
    safe_base = secure_filename(file_storage.filename) or "upload.jpg"
    stored_name = f"{prefix}_{uuid.uuid4().hex}_{safe_base}"
    # normalise extension on the stored name
    stored_name = stored_name.rsplit(".", 1)[0] + "." + ext
    dest = os.path.join(folder, stored_name)

    # Re-encode (strips EXIF/polyglot payloads) at near-lossless quality so we don't
    # degrade fidelity before sending to the AI model. No resizing/cropping is done —
    # the original resolution is preserved (important for tryon-max up to 4K).
    save_kwargs = {}
    if ext in ("jpg", "jpeg"):
        save_kwargs = {"quality": 95, "subsampling": 0, "optimize": True}
    img.save(dest, PIL_FORMAT[ext], **save_kwargs)
    return stored_name


def remove_files(folder: str, *filenames):
    for name in filenames:
        if not name:
            continue
        try:
            os.remove(os.path.join(folder, name))
        except OSError:
            pass

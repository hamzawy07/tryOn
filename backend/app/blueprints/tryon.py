"""Virtual try-on endpoints."""
from flask import Blueprint, request, current_app, g
from app.extensions import db, limiter
from app.models import TryOnResult
from app.services.storage import save_image, remove_files, UploadError
from app.services.ai_service import run_tryon
from app.utils.security import ok, err
from app.utils.decorators import auth_required, optional_auth

bp = Blueprint("tryon", __name__, url_prefix="/api")


@bp.post("/tryon")
@limiter.limit("15 per hour")
@optional_auth  # works for guests; saves history when logged in
def create_tryon():
    cfg = current_app.config
    upload_dir = cfg["UPLOAD_FOLDER"]
    allowed = cfg["ALLOWED_EXTENSIONS"]

    if "person_image" not in request.files or "cloth_image" not in request.files:
        return err("Both 'person_image' and 'cloth_image' are required.", 400)

    category = (request.form.get("category") or "upper_body").strip()
    garment_label = (request.form.get("garment_label") or "").strip()[:160]

    # 1) Validate & store both uploads securely
    try:
        person_name = save_image(request.files["person_image"], upload_dir, "person", allowed)
        garment_name = save_image(request.files["cloth_image"], upload_dir, "cloth", allowed)
    except UploadError as e:
        return err(str(e), 400)

    person_path = f"{upload_dir}/{person_name}"
    garment_path = f"{upload_dir}/{garment_name}"

    # 2) Create a pending record
    record = TryOnResult(
        user_id=g.current_user.id if g.current_user else None,
        person_image=person_name,
        garment_image=garment_name,
        garment_label=garment_label or None,
        category=category,
        status="pending",
    )
    db.session.add(record)
    db.session.commit()

    # 3) Run inference
    result = run_tryon(
        cfg, person_path, garment_path,
        garment_des=garment_label, category=category,
    )

    # 4) Persist outcome; clean up source uploads (we keep only references)
    remove_files(upload_dir, person_name, garment_name)
    if result.success:
        record.status = "done"
        record.result_url = result.url
        record.mode = result.mode
        record.error = result.error
        db.session.commit()
        return ok({
            "id": record.id,
            "tryon_image_url": result.url,
            "mode": result.mode,
        })

    record.status = "failed"
    record.error = result.error
    db.session.commit()
    return err(result.error or "AI generation failed.", 502)


@bp.get("/tryon/history")
@auth_required
def history():
    items = (
        TryOnResult.query.filter_by(user_id=g.current_user.id)
        .order_by(TryOnResult.created_at.desc())
        .limit(50)
        .all()
    )
    return ok({"results": [i.to_dict() for i in items]})

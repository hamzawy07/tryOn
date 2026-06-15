"""Stores every virtual try-on generation, linked to the requesting user."""
from app.extensions import db
from app.models.base import TimestampMixin


class TryOnResult(TimestampMixin, db.Model):
    __tablename__ = "tryon_results"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=True, index=True
    )

    person_image = db.Column(db.String(255), nullable=True)   # stored filename
    garment_image = db.Column(db.String(255), nullable=True)
    garment_label = db.Column(db.String(160), nullable=True)
    category = db.Column(db.String(40), default="upper_body", nullable=False)

    result_url = db.Column(db.Text, nullable=True)            # output image URL/path
    mode = db.Column(db.String(20), default="simulated", nullable=False)  # live | simulated
    status = db.Column(db.String(20), default="pending", nullable=False)  # pending|done|failed
    error = db.Column(db.Text, nullable=True)
    replicate_id = db.Column(db.String(100), nullable=True)   # Replicate prediction ID

    user = db.relationship("User", back_populates="tryons")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "garment_label": self.garment_label,
            "category": self.category,
            "result_url": self.result_url,
            "mode": self.mode,
            "status": self.status,
            "replicate_id": self.replicate_id,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }

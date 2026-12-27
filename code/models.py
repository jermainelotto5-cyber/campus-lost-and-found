"""The rules of the system: allowed values, input checking, searching and counting.

Nothing here knows about web pages or the database, so it is easy to test.
"""
import re
from datetime import date, datetime

CATEGORIES = {
    "electronics": "💻", "clothing": "👕", "accessories": "⌚", "books": "📚",
    "keys": "🔑", "wallet": "👛", "bag": "🎒", "sports": "⚽",
    "documents": "📄", "other": "📦",
}
TYPES = ("lost", "found")
ITEM_STATUSES = ("open", "claimed", "returned", "expired")
CLAIM_DECISIONS = ("approved", "rejected")
VISIBILITIES = ("admin_only", "public")

ITEM_TEXT_FIELDS = (
    "title", "description", "location", "date", "contact_name", "contact_email",
    "contact_phone", "returned_to_name", "returned_to_email",
)
EMAIL_PATTERN = re.compile(r"[^@\s]+@[^@\s]+\.[^@\s]+")
MAX_LENGTH = 2000


def _clean(form, name):
    return (form.get(name) or "").strip()


def _check_email(value, label, errors):
    if value and not EMAIL_PATTERN.fullmatch(value):
        errors.append(f"{label} is not a valid email address.")


def _check_lengths(data, errors):
    for name, value in data.items():
        if isinstance(value, str) and len(value) > MAX_LENGTH:
            errors.append(f"{name.replace('_', ' ').capitalize()} is too long.")


def read_item_form(form):
    """Turn the submitted item form into (data, errors)."""
    data = {name: _clean(form, name) for name in ITEM_TEXT_FIELDS}
    data["category"] = _clean(form, "category") or "other"
    data["type"] = _clean(form, "type") or "found"
    data["status"] = _clean(form, "status") or "open"
    data["contact_visibility"] = _clean(form, "contact_visibility") or "admin_only"
    data["returned_visibility"] = _clean(form, "returned_visibility") or "admin_only"

    errors = []
    if not data["title"]:
        errors.append("Title is required.")
    if not data["location"]:
        errors.append("Location is required.")
    for field, allowed in (
        ("category", CATEGORIES), ("type", TYPES), ("status", ITEM_STATUSES),
        ("contact_visibility", VISIBILITIES), ("returned_visibility", VISIBILITIES),
    ):
        if data[field] not in allowed:
            errors.append(f"Unknown {field.replace('_', ' ')}.")
    if data["date"]:
        try:
            date.fromisoformat(data["date"])
        except ValueError:
            errors.append("Date must look like 2026-04-28.")
    else:
        data["date"] = None  # the database column accepts "no date", not ""
    _check_email(data["contact_email"], "Contact email", errors)
    _check_email(data["returned_to_email"], "Returned-to email", errors)
    _check_lengths(data, errors)
    return data, errors


def read_claim_form(form):
    """Turn the submitted claim form into (data, errors)."""
    data = {name: _clean(form, name)
            for name in ("message", "proof_description", "claimant_email", "claimant_phone")}
    errors = []
    if not data["message"]:
        errors.append("Please explain why this is your item.")
    if not data["claimant_email"]:
        errors.append("Your email is required.")
    _check_email(data["claimant_email"], "Your email", errors)
    _check_lengths(data, errors)
    return data, errors


def filter_items(items, search="", type="all", category="all", status="all"):
    """Keep the items that match the search text AND every chosen filter."""
    text = search.strip().lower()

    def matches(item):
        searchable = (item.get("title"), item.get("description"), item.get("location"))
        return (
            (not text or any(text in (value or "").lower() for value in searchable))
            and (type == "all" or item["type"] == type)
            and (category == "all" or item["category"] == category)
            and (status == "all" or item["status"] == status)
        )

    return [item for item in items if matches(item)]


def count_items(items):
    """The totals shown on the home page and the admin dashboard."""
    return {
        "total": len(items),
        "lost": sum(i["type"] == "lost" for i in items),
        "found": sum(i["type"] == "found" for i in items),
        "open": sum(i["status"] == "open" for i in items),
        "returned": sum(i["status"] == "returned" for i in items),
    }


def nice_date(value):
    """'2026-04-28' -> 'Apr 28, 2026'."""
    if not value:
        return "Unknown date"
    try:
        day = datetime.fromisoformat(value)
    except ValueError:
        return "Unknown date"
    return f"{day:%b} {day.day}, {day.year}"

"""A stand-in for the database that keeps made-up data in memory.

It has the same methods as SupabaseStore, so the app cannot tell the difference.
Used by the automatic tests and by DEMO=1. Data is lost when the app stops.
"""
import uuid
from datetime import datetime, timezone

from supabase_store import NotSignedIn, StoreError

PRIVATE = {
    "contact_visibility": ("contact_name", "contact_email", "contact_phone"),
    "returned_visibility": ("returned_to_name", "returned_to_email"),
}
SAMPLES = [
    ("Black Phone", "electronics", "found", "open", "Engineering Building, 2nd Floor", "2026-04-28"),
    ("Silver House Keys", "keys", "found", "open", "Outside Main Library", "2026-05-02"),
    ("Blue Winter Jacket", "clothing", "lost", "open", "Student Center Lounge", "2026-03-07"),
    ("Brown Leather Wallet", "wallet", "lost", "returned", "Cafeteria", "2026-02-11"),
    ("Statistics Textbook", "books", "found", "claimed", "Library, Room 3", "2026-03-19"),
]


class DemoStore:
    def __init__(self, admin_email):
        self.admin_email = admin_email
        self.users, self.items, self.claims = {}, {}, {}
        self._add_user("admin", admin_email, "admin-demo")
        self._add_user("student", "student@example.com", "student-demo")
        for title, category, type_, status, location, day in SAMPLES:
            self._insert(self.items, {
                "title": title, "description": f"Sample record: {title.lower()}.",
                "category": category, "type": type_, "status": status, "location": location,
                "date": day, "image_url": "", "contact_name": "Demo Person",
                "contact_email": "person@example.com", "contact_phone": "",
                "contact_visibility": "admin_only", "returned_to_name": "",
                "returned_to_email": "", "returned_visibility": "admin_only",
                "created_by": admin_email,
            })

    # --- helpers --------------------------------------------------------
    def _add_user(self, user_id, email, password):
        self.users[f"token-{user_id}"] = {"id": user_id, "email": email, "password": password}

    @staticmethod
    def _insert(table, data):
        row = {"id": str(uuid.uuid4()), "created_at": datetime.now(timezone.utc).isoformat(), **data}
        table[row["id"]] = row
        return row

    def _who(self, token, admin=False):
        user = self.users.get(token)
        if not user:
            raise NotSignedIn("Please sign in again.")
        if admin and user["email"] != self.admin_email:
            raise StoreError("Only the administrator can do that.")
        return user

    @staticmethod
    def _hide_private(item):
        item = dict(item, created_by=None)
        for switch, fields in PRIVATE.items():
            if item[switch] != "public":
                item.update(dict.fromkeys(fields))
        return item

    # --- accounts -------------------------------------------------------
    def sign_in(self, email, password):
        for token, user in self.users.items():
            if user["email"] == email.lower() and user["password"] == password:
                return {"id": user["id"], "email": user["email"], "token": token}
        raise StoreError("Invalid login credentials")

    def sign_up(self, name, email, password):
        if any(user["email"] == email.lower() for user in self.users.values()):
            raise StoreError("User already registered")
        self._add_user(str(uuid.uuid4()), email.lower(), password)
        return self.sign_in(email, password)

    # --- items ----------------------------------------------------------
    def list_items(self, admin_token=None):
        rows = sorted(self.items.values(), key=lambda row: row["created_at"], reverse=True)
        if admin_token:
            self._who(admin_token, admin=True)
            return rows
        return [self._hide_private(row) for row in rows]

    def get_item(self, item_id, admin_token=None):
        return next((i for i in self.list_items(admin_token) if i["id"] == item_id), None)

    def add_item(self, token, data):
        self._who(token, admin=True)
        return self._insert(self.items, data)

    def update_item(self, token, item_id, changes):
        self._who(token, admin=True)
        self.items[item_id].update(changes)

    def delete_item(self, token, item_id):
        self._who(token, admin=True)
        del self.items[item_id]
        self.claims = {k: c for k, c in self.claims.items() if c["item_id"] != item_id}

    def upload_image(self, token, extension, content_type, content):
        raise StoreError("Photos cannot be uploaded in demo mode.")

    # --- claims ---------------------------------------------------------
    def list_claims(self, token, user_id=None):
        user = self._who(token)
        is_admin = user["email"] == self.admin_email
        return [c for c in sorted(self.claims.values(), key=lambda c: c["created_at"], reverse=True)
                if (is_admin or c["user_id"] == user["id"]) and user_id in (None, c["user_id"])]

    def add_claim(self, token, data):
        user = self._who(token)
        if data["user_id"] != user["id"]:
            raise StoreError("You can only claim for yourself.")
        self._insert(self.claims, {"status": "pending", **data})

    def set_claim_status(self, token, claim_id, status):
        self._who(token, admin=True)
        self.claims[claim_id]["status"] = status

"""Talks to the Supabase database over its web (REST) interface."""
import uuid

import requests

TIMEOUT = 15  # seconds


class StoreError(Exception):
    """Something went wrong; the message is safe to show to the user."""


class NotSignedIn(StoreError):
    """The login is missing or has expired."""


class SupabaseStore:
    def __init__(self, url, key):
        self.url = url.rstrip("/")
        self.key = key

    def _call(self, method, path, token=None, **kwargs):
        headers = {"apikey": self.key, **kwargs.pop("headers", {})}
        # The user's own token goes with every request, so the database knows
        # who is asking and can apply its Row Level Security rules.
        if token:
            headers["Authorization"] = f"Bearer {token}"
        try:
            reply = requests.request(method, self.url + path, headers=headers,
                                     timeout=TIMEOUT, **kwargs)
        except requests.RequestException as error:
            raise StoreError("Can't reach the server. Check your connection and try again.") from error
        if reply.ok:
            return reply.json() if reply.content else None
        try:
            body = reply.json()
        except ValueError:
            body = {}
        message = body.get("msg") or body.get("message") or "The server refused the request."
        if token and reply.status_code == 401:
            raise NotSignedIn("Your session has ended. Please sign in again.")
        raise StoreError(message)

    # --- accounts -------------------------------------------------------
    def sign_in(self, email, password):
        data = self._call("POST", "/auth/v1/token", params={"grant_type": "password"},
                          json={"email": email, "password": password})
        return self._user(data)

    def sign_up(self, name, email, password):
        """Returns the user, or None when the email must be confirmed first."""
        data = self._call("POST", "/auth/v1/signup",
                          json={"email": email, "password": password, "data": {"full_name": name}})
        return self._user(data) if data.get("access_token") else None

    @staticmethod
    def _user(data):
        user = data["user"]
        return {"id": user["id"], "email": user["email"], "token": data["access_token"]}

    # --- items ----------------------------------------------------------
    def list_items(self, admin_token=None):
        """Everyone gets public_items(), which hides private contact details.
        Only the admin reads the real table."""
        if admin_token:
            return self._call("GET", "/rest/v1/items", admin_token,
                              params={"select": "*", "order": "created_at.desc"})
        return self._call("GET", "/rest/v1/rpc/public_items",
                          params={"select": "*", "order": "created_at.desc"})

    def get_item(self, item_id, admin_token=None):
        path = "/rest/v1/items" if admin_token else "/rest/v1/rpc/public_items"
        rows = self._call("GET", path, admin_token, params={"select": "*", "id": f"eq.{item_id}"})
        return rows[0] if rows else None

    def add_item(self, token, data):
        rows = self._call("POST", "/rest/v1/items", token, json=data,
                          headers={"Prefer": "return=representation"})
        return rows[0]

    def update_item(self, token, item_id, changes):
        self._change("PATCH", "items", token, item_id, json=changes)

    def delete_item(self, token, item_id):
        self._change("DELETE", "items", token, item_id)

    def _change(self, method, table, token, row_id, **kwargs):
        # A blocked change is not an error in PostgREST: it just touches no rows.
        rows = self._call(method, f"/rest/v1/{table}", token, params={"id": f"eq.{row_id}"},
                          headers={"Prefer": "return=representation"}, **kwargs)
        if not rows:
            raise StoreError("Nothing was changed: the record is gone or you may not edit it.")

    def upload_image(self, token, extension, content_type, content):
        name = f"{uuid.uuid4()}.{extension}"
        self._call("POST", f"/storage/v1/object/item-images/{name}", token,
                   data=content, headers={"Content-Type": content_type})
        return f"{self.url}/storage/v1/object/public/item-images/{name}"

    # --- claims ---------------------------------------------------------
    def list_claims(self, token, user_id=None):
        params = {"select": "*", "order": "created_at.desc"}
        if user_id:
            params["user_id"] = f"eq.{user_id}"
        return self._call("GET", "/rest/v1/claims", token, params=params)

    def add_claim(self, token, data):
        self._call("POST", "/rest/v1/claims", token, json=data)

    def set_claim_status(self, token, claim_id, status):
        self._change("PATCH", "claims", token, claim_id, json={"status": status})

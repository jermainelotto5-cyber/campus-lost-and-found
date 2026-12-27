"""CampusFind - a web-based lost and found system for a university campus.

Run it with:  python app.py      then open http://127.0.0.1:5000
"""
import hmac
import secrets
from functools import wraps

from flask import (Flask, abort, flash, g, redirect, render_template, request,
                   session, url_for)

import config
import models
from demo_store import DemoStore
from supabase_store import NotSignedIn, StoreError, SupabaseStore

IMAGE_TYPES = {"image/jpeg": "jpg", "image/png": "png", "image/webp": "webp"}


def create_app(store=None):
    app = Flask(__name__)
    app.config.update(
        SECRET_KEY=config.SECRET_KEY,
        SESSION_COOKIE_HTTPONLY=True,
        SESSION_COOKIE_SAMESITE="Lax",
        MAX_CONTENT_LENGTH=5 * 1024 * 1024,  # photos up to 5 MB
    )
    if store is None:
        store = (DemoStore(config.ADMIN_EMAIL) if config.DEMO
                 else SupabaseStore(config.SUPABASE_URL, config.SUPABASE_KEY))

    # ------------------------------------------------------------------
    # Things that happen around every request
    # ------------------------------------------------------------------
    @app.before_request
    def load_user_and_check_form():
        g.user = session.get("user")
        g.is_admin = bool(g.user) and g.user["email"].lower() == config.ADMIN_EMAIL
        g.token = g.user["token"] if g.user else None
        g.admin_token = g.token if g.is_admin else None
        # Every form carries a secret that other websites cannot know (CSRF protection).
        if request.method == "POST":
            sent = request.form.get("csrf", "")
            if not hmac.compare_digest(sent.encode(), session.get("csrf", "").encode()) or not sent:
                abort(400, "This form has expired. Go back, reload the page and try again.")

    @app.context_processor
    def template_values():
        session.setdefault("csrf", secrets.token_urlsafe(24))
        return {"user": g.get("user"), "is_admin": g.get("is_admin", False),
                "csrf": session["csrf"], "categories": models.CATEGORIES,
                "statuses": models.ITEM_STATUSES, "demo": isinstance(store, DemoStore)}

    app.template_filter("nice_date")(models.nice_date)

    @app.errorhandler(NotSignedIn)
    def session_ended(error):
        session.pop("user", None)
        flash(str(error), "error")
        return redirect(url_for("login"))

    @app.errorhandler(StoreError)
    def store_failed(error):
        return render_template("message.html", title="Something went wrong", text=str(error)), 502

    @app.errorhandler(400)
    @app.errorhandler(403)
    @app.errorhandler(404)
    @app.errorhandler(413)
    def page_error(error):
        return render_template("message.html", title=error.name, text=error.description), error.code

    def signed_in(view):
        @wraps(view)
        def wrapper(*args, **kwargs):
            if not g.user:
                flash("Please sign in first.", "info")
                return redirect(url_for("login", next=request.path))
            return view(*args, **kwargs)
        return wrapper

    def admin_only(view):
        @wraps(view)
        @signed_in
        def wrapper(*args, **kwargs):
            if not g.is_admin:
                abort(403, "Only Lost & Found Office staff can open this page.")
            return view(*args, **kwargs)
        return wrapper

    def find_item(item_id):
        item = store.get_item(str(item_id), g.admin_token)
        return item or abort(404, "This item does not exist or was removed.")

    # ------------------------------------------------------------------
    # Pages everyone can see
    # ------------------------------------------------------------------
    @app.get("/")
    def home():
        items = store.list_items()
        recent = models.filter_items(items, status="open")[:6]
        return render_template("home.html", counts=models.count_items(items), recent=recent)

    @app.get("/browse")
    def browse():
        filters = {"search": request.args.get("search", "")}
        for name in ("type", "category", "status"):
            filters[name] = request.args.get(name, "all")
        items = models.filter_items(store.list_items(), **filters)
        return render_template("browse.html", items=items, filters=filters)

    @app.get("/office")
    def office():
        return render_template("office.html")

    @app.get("/items/<uuid:item_id>")
    def item_details(item_id):
        item = find_item(item_id)
        claims = store.list_claims(g.token) if g.user else []
        claims = [c for c in claims if c["item_id"] == item["id"]]
        mine = next((c for c in claims if c["user_id"] == g.user["id"]), None) if g.user else None
        return render_template("item.html", item=item, claims=claims, my_claim=mine)

    # ------------------------------------------------------------------
    # Accounts
    # ------------------------------------------------------------------
    def start_session(user):
        session.clear()  # a fresh session, so an old CSRF secret is never reused
        session["user"] = user

    @app.route("/login", methods=["GET", "POST"])
    def login():
        target = request.args.get("next", "")
        # Only ever send people to a page of this website.
        if not target.startswith("/") or target.startswith(("//", "/\\")):
            target = url_for("home")
        if request.method == "POST":
            try:
                start_session(store.sign_in(request.form.get("email", "").strip(),
                                            request.form.get("password", "")))
            except StoreError as error:
                flash(str(error), "error")
            else:
                flash("Welcome back!", "success")
                return redirect(target)
        return render_template("login.html", mode="login")

    @app.route("/signup", methods=["GET", "POST"])
    def signup():
        if request.method == "POST":
            password = request.form.get("password", "")
            if len(password) < 6:
                flash("The password needs at least 6 characters.", "error")
                return render_template("login.html", mode="signup")
            try:
                user = store.sign_up(request.form.get("name", "").strip(),
                                     request.form.get("email", "").strip(), password)
            except StoreError as error:
                flash(str(error), "error")
            else:
                if user:
                    start_session(user)
                    return redirect(url_for("home"))
                flash("Check your inbox to confirm your email, then sign in.", "info")
                return redirect(url_for("login"))
        return render_template("login.html", mode="signup")

    @app.post("/logout")
    def logout():
        session.clear()
        return redirect(url_for("home"))

    # ------------------------------------------------------------------
    # Claims by students and staff
    # ------------------------------------------------------------------
    @app.route("/items/<uuid:item_id>/claim", methods=["GET", "POST"])
    @signed_in
    def claim_item(item_id):
        item = find_item(item_id)
        already = any(c["item_id"] == item["id"]
                      for c in store.list_claims(g.token, g.user["id"]))
        if item["status"] != "open" or already:
            flash("This item cannot be claimed." if not already
                  else "You already submitted a claim for this item.", "error")
            return redirect(url_for("item_details", item_id=item_id))
        if request.method == "POST":
            data, errors = models.read_claim_form(request.form)
            if not errors:
                store.add_claim(g.token, {**data, "item_id": item["id"], "user_id": g.user["id"]})
                flash("Claim submitted! The office will review it shortly.", "success")
                return redirect(url_for("my_claims"))
            for error in errors:
                flash(error, "error")
        return render_template("claim.html", item=item, form=request.form)

    @app.get("/my-claims")
    @signed_in
    def my_claims():
        titles = {item["id"]: item["title"] for item in store.list_items()}
        return render_template("my_claims.html", titles=titles,
                               claims=store.list_claims(g.token, g.user["id"]))

    # ------------------------------------------------------------------
    # Administration
    # ------------------------------------------------------------------
    @app.get("/admin")
    @admin_only
    def admin():
        items = store.list_items(g.token)
        claims = store.list_claims(g.token)
        counts = models.count_items(items)
        counts["pending"] = sum(c["status"] == "pending" for c in claims)
        search = request.args.get("search", "")
        return render_template("admin.html", counts=counts, claims=claims, search=search,
                               items=models.filter_items(items, search),
                               titles={i["id"]: i["title"] for i in items})

    def save_item(item, save):
        """Shared by 'add' and 'edit': check the form, upload the photo, save."""
        if request.method == "POST":
            data, errors = models.read_item_form(request.form)
            photo = request.files.get("photo")
            if photo and photo.filename and photo.mimetype not in IMAGE_TYPES:
                errors.append("The photo must be a JPG, PNG or WebP image.")
            if not errors:
                if photo and photo.filename:
                    data["image_url"] = store.upload_image(
                        g.token, IMAGE_TYPES[photo.mimetype], photo.mimetype, photo.read())
                save(data)
                flash("Item saved.", "success")
                return redirect(url_for("admin"))
            for error in errors:
                flash(error, "error")
            item = {**item, **data}
        return render_template("item_form.html", item=item)

    @app.route("/admin/items/new", methods=["GET", "POST"])
    @admin_only
    def add_item():
        return save_item({}, lambda data: store.add_item(
            g.token, {**data, "created_by": g.user["email"]}))

    @app.route("/admin/items/<uuid:item_id>/edit", methods=["GET", "POST"])
    @admin_only
    def edit_item(item_id):
        return save_item(find_item(item_id),
                         lambda data: store.update_item(g.token, str(item_id), data))

    @app.post("/admin/items/<uuid:item_id>/delete")
    @admin_only
    def delete_item(item_id):
        find_item(item_id)
        store.delete_item(g.token, str(item_id))
        flash("Item deleted.", "success")
        return redirect(url_for("admin"))

    @app.post("/admin/claims/<uuid:claim_id>")
    @admin_only
    def decide_claim(claim_id):
        decision = request.form.get("decision")
        claim = next((c for c in store.list_claims(g.token) if c["id"] == str(claim_id)), None)
        if not claim or decision not in models.CLAIM_DECISIONS:
            abort(404, "This claim does not exist.")
        store.set_claim_status(g.token, claim["id"], decision)
        if decision == "approved":
            store.update_item(g.token, claim["item_id"], {"status": "claimed"})
        flash(f"Claim {decision}.", "success")
        return redirect(url_for("admin"))

    return app


if __name__ == "__main__":
    create_app().run(host="127.0.0.1", port=5000)

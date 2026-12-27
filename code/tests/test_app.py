"""Run with:  python -m pytest      (uses made-up data, never the real database)"""
import re
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).parents[1]))
import config
import models
from app import create_app
from demo_store import DemoStore

STUDENT = ("student@example.com", "student-demo")
ADMIN = (config.ADMIN_EMAIL, "admin-demo")
CLAIM = {"message": "It has my initials inside", "claimant_email": "student@example.com"}


@pytest.fixture
def store():
    return DemoStore(config.ADMIN_EMAIL)


@pytest.fixture
def app(store):
    return create_app(store)


def post(client, path, **data):
    page = client.get("/login").get_data(as_text=True)
    if 'name="csrf"' not in page:
        page = client.get("/").get_data(as_text=True)
    data["csrf"] = re.search(r'name="csrf" value="([^"]+)"', page).group(1)
    return client.post(path, data=data, follow_redirects=True)


def signed_in(app, who):
    client = app.test_client()
    post(client, "/login", email=who[0], password=who[1])
    return client


def item_called(store, title):
    return next(i for i in store.items.values() if i["title"] == title)


# --- rules -------------------------------------------------------------
def test_search_and_filters(store):
    items = store.list_items()
    names = lambda **f: {i["title"] for i in models.filter_items(items, **f)}
    assert names(search="LIBRARY") == {"Silver House Keys", "Statistics Textbook"}
    assert names(type="lost") == {"Blue Winter Jacket", "Brown Leather Wallet"}
    assert names(type="lost", status="open") == {"Blue Winter Jacket"}
    assert names(search="unicorn") == set()


def test_counts(store):
    assert models.count_items(store.list_items()) == {
        "total": 5, "lost": 2, "found": 3, "open": 3, "returned": 1}


@pytest.mark.parametrize("change, message", [
    ({"title": ""}, "Title is required."),
    ({"location": " "}, "Location is required."),
    ({"category": "spaceship"}, "Unknown category."),
    ({"date": "yesterday"}, "Date must look like 2026-04-28."),
    ({"contact_email": "nope"}, "Contact email is not a valid email address."),
    ({"title": "x" * 2001}, "Title is too long."),
])
def test_bad_item_is_refused(change, message):
    _, errors = models.read_item_form({"title": "Bag", "location": "Gym", **change})
    assert errors == [message]


def test_empty_date_becomes_none():
    data, errors = models.read_item_form({"title": "Bag", "location": "Gym", "date": ""})
    assert not errors and data["date"] is None


def test_dates_are_readable():
    assert models.nice_date("2026-04-08") == "Apr 8, 2026"
    assert models.nice_date(None) == models.nice_date("junk") == "Unknown date"


# --- pages -------------------------------------------------------------
@pytest.mark.parametrize("path", ["/", "/browse", "/office", "/login", "/signup"])
def test_public_pages_open(app, path):
    assert app.test_client().get(path).status_code == 200


def test_missing_item_is_404(app):
    assert app.test_client().get("/items/00000000-0000-0000-0000-000000000000").status_code == 404


def test_private_contact_is_hidden_until_public(app, store):
    item = item_called(store, "Black Phone")
    url = f"/items/{item['id']}"
    assert "person@example.com" not in app.test_client().get(url).get_data(as_text=True)
    assert "person@example.com" in signed_in(app, ADMIN).get(url).get_data(as_text=True)
    item["contact_visibility"] = "public"
    assert "person@example.com" in app.test_client().get(url).get_data(as_text=True)


def test_typed_html_is_not_run(app, store):
    item_called(store, "Black Phone")["title"] = "<script>bad()</script>"
    page = app.test_client().get("/browse").get_data(as_text=True)
    assert "<script>bad" not in page and "&lt;script&gt;bad" in page


# --- security ----------------------------------------------------------
def test_form_without_secret_is_refused(app):
    assert app.test_client().post("/login", data={"email": "a", "password": "b"}).status_code == 400


def test_wrong_password(app):
    client = signed_in(app, (STUDENT[0], "wrong"))
    assert client.get("/my-claims").status_code == 302


@pytest.mark.parametrize("target", ["//evil.example", "/\\evil.example", "https://evil.example"])
def test_login_never_leaves_the_site(app, target):
    client = app.test_client()
    page = client.get("/login").get_data(as_text=True)
    csrf = re.search(r'name="csrf" value="([^"]+)"', page).group(1)
    reply = client.post("/login", query_string={"next": target},
                        data={"email": STUDENT[0], "password": STUDENT[1], "csrf": csrf})
    assert reply.headers["Location"] == "/"


def test_admin_pages_are_closed_to_others(app, store):
    item_id = item_called(store, "Black Phone")["id"]
    assert app.test_client().get("/admin").status_code == 302
    student = signed_in(app, STUDENT)
    assert student.get("/admin").status_code == 403
    assert post(student, f"/admin/items/{item_id}/delete").status_code == 403
    assert item_id in store.items


# --- whole stories -----------------------------------------------------
def test_claim_is_made_and_approved(app, store):
    item = item_called(store, "Black Phone")
    student, admin = signed_in(app, STUDENT), signed_in(app, ADMIN)
    assert "Claim submitted" in post(student, f"/items/{item['id']}/claim", **CLAIM).get_data(as_text=True)
    claim = next(iter(store.claims.values()))
    assert claim["status"] == "pending" and claim["user_id"] == "student"

    post(admin, f"/admin/claims/{claim['id']}", decision="approved")
    assert claim["status"] == "approved" and item["status"] == "claimed"
    assert "student ID to collect" in student.get("/my-claims").get_data(as_text=True)


def test_rejected_claim_leaves_item_open(app, store):
    item = item_called(store, "Black Phone")
    post(signed_in(app, STUDENT), f"/items/{item['id']}/claim", **CLAIM)
    claim = next(iter(store.claims.values()))
    post(signed_in(app, ADMIN), f"/admin/claims/{claim['id']}", decision="rejected")
    assert claim["status"] == "rejected" and item["status"] == "open"


def test_cannot_claim_twice_or_claim_returned_item(app, store):
    student = signed_in(app, STUDENT)
    phone = item_called(store, "Black Phone")["id"]
    wallet = item_called(store, "Brown Leather Wallet")["id"]
    for item_id in (phone, phone, wallet):
        post(student, f"/items/{item_id}/claim", **CLAIM)
    assert [c["item_id"] for c in store.claims.values()] == [phone]


def test_admin_adds_edits_and_deletes(app, store):
    admin = signed_in(app, ADMIN)
    post(admin, "/admin/items/new", title="Red Umbrella", location="Gym")
    item = item_called(store, "Red Umbrella")
    assert item["created_by"] == config.ADMIN_EMAIL and item["status"] == "open"
    post(admin, f"/admin/items/{item['id']}/edit", title="Red Umbrella", location="Gym", status="returned")
    assert item["status"] == "returned"
    post(admin, f"/admin/items/{item['id']}/delete")
    assert item["id"] not in store.items


def test_new_account_can_sign_up(app):
    client = app.test_client()
    post(client, "/signup", name="Ada", email="ada@example.com", password="secret1")
    assert client.get("/my-claims").status_code == 200

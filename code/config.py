"""Settings for CampusFind. Every value can be overridden with an environment variable."""
import os
import secrets

SUPABASE_URL = os.environ.get("SUPABASE_URL", "https://siqkbfztrotafztuncti.supabase.co")

# This is the PUBLIC (browser) key. It is already visible to every visitor of the
# website. It gives no special power: the database's Row Level Security rules
# decide what each person may read or change. Never put the secret/service key here.
SUPABASE_KEY = os.environ.get(
    "SUPABASE_KEY",
    "sb_publishable_ZptyZfwW3GpMhy5JthGA5A_eCqunZTD",
)

# The one account that may manage items and claims. The same address is checked
# again inside the database by the is_admin() function.
ADMIN_EMAIL = os.environ.get("ADMIN_EMAIL", "20234702@std.neu.edu.tr").lower()

# Signs the login cookie. A random key means everyone is signed out on restart.
SECRET_KEY = os.environ.get("SECRET_KEY") or secrets.token_hex(32)

# DEMO=1 runs the app on made-up data held in memory (no internet or password needed).
DEMO = os.environ.get("DEMO") == "1"

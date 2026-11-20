import os
from pathlib import Path
from urllib.parse import urlparse
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

SECRET_KEY = os.getenv("SECRET_KEY", "dev-only-change-this-secret")
DEBUG = os.getenv("DEBUG", "False").lower() == "true"

_raw_hosts = os.getenv("ALLOWED_HOSTS", "127.0.0.1,localhost").split(",")
ALLOWED_HOSTS = []
for _h in _raw_hosts:
    _h = _h.strip()
    if not _h:
        continue
    if "://" in _h:
        _parsed_h = urlparse(_h).netloc
        if _parsed_h:
            _h = _parsed_h
    _h = _h.rstrip("/")
    if ":" in _h and not _h.startswith("["):
        _h = _h.split(":")[0]
    if _h and _h not in ALLOWED_HOSTS:
        ALLOWED_HOSTS.append(_h)

render_hostname = os.getenv("RENDER_EXTERNAL_HOSTNAME")
if render_hostname and render_hostname not in ALLOWED_HOSTS:
    ALLOWED_HOSTS.append(render_hostname)

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "corsheaders",
    "rest_framework",
    "hotel",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.debug",
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "config.wsgi.application"
ASGI_APPLICATION = "config.asgi.application"

# Database: Supports DATABASE_URL (Render), PostgreSQL, and SQLite
DB_ENGINE = os.getenv("DB_ENGINE", "sqlite").lower()
DB_PASSWORD = os.getenv("DB_PASSWORD", "")
database_url = os.getenv("DATABASE_URL")

if database_url:
    parsed_db = urlparse(database_url)
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.postgresql",
            "NAME": parsed_db.path.lstrip("/"),
            "USER": parsed_db.username or "postgres",
            "PASSWORD": parsed_db.password or "",
            "HOST": parsed_db.hostname or "127.0.0.1",
            "PORT": str(parsed_db.port or 5432),
            "CONN_MAX_AGE": 60,
        }
    }
elif "sqlite" in DB_ENGINE:
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.sqlite3",
            "NAME": BASE_DIR / "db.sqlite3",
        }
    }
elif "postgres" in DB_ENGINE or (DB_PASSWORD and DB_PASSWORD != "your_postgres_password"):
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.postgresql",
            "NAME": os.getenv("DB_NAME", "mulberry_hotel"),
            "USER": os.getenv("DB_USER", "postgres"),
            "PASSWORD": DB_PASSWORD,
            "HOST": os.getenv("DB_HOST", "127.0.0.1"),
            "PORT": os.getenv("DB_PORT", "5432"),
            "CONN_MAX_AGE": 60,
        }
    }
else:
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.sqlite3",
            "NAME": BASE_DIR / "db.sqlite3",
        }
    }

_raw_cors = os.getenv("CORS_ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
CORS_ALLOWED_ORIGINS = []
for _origin in _raw_cors:
    _origin = _origin.strip()
    if not _origin:
        continue
    _parsed = urlparse(_origin)
    if _parsed.scheme and _parsed.netloc:
        CORS_ALLOWED_ORIGINS.append(f"{_parsed.scheme}://{_parsed.netloc}")
    else:
        CORS_ALLOWED_ORIGINS.append(_origin.rstrip("/"))

if DEBUG:
    CORS_ALLOWED_ORIGIN_REGEXES = [
        r"^http://localhost:\d+$",
        r"^http://127\.0\.0\.1:\d+$",
    ]

REST_FRAMEWORK = {
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.AllowAny"],
    "DEFAULT_THROTTLE_CLASSES": ["rest_framework.throttling.AnonRateThrottle"],
    "DEFAULT_THROTTLE_RATES": {
        "anon": "1000/hour" if DEBUG else "60/hour",
    },
}

LANGUAGE_CODE = "en-us"
TIME_ZONE = "Asia/Kolkata"
USE_I18N = True
USE_TZ = True

STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"

MEDIA_URL = "media/"
MEDIA_ROOT = BASE_DIR / "media"

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# Email and Notification Settings
EMAIL_BACKEND = os.getenv("EMAIL_BACKEND", "django.core.mail.backends.console.email.backend")
DEFAULT_FROM_EMAIL = os.getenv("DEFAULT_FROM_EMAIL", "reservations@mulberryhotel.com")
HOTEL_STAFF_EMAIL = os.getenv("HOTEL_STAFF_EMAIL", "concierge@mulberryhotel.com")
HOTEL_WHATSAPP = os.getenv("HOTEL_WHATSAPP", "919548814363")

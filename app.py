from __future__ import annotations

import json
import os
import re
import secrets
import time
from datetime import datetime, timedelta, timezone
from functools import wraps
from urllib.parse import urlencode

import requests
from flask import (
    Flask,
    Response,
    g,
    jsonify,
    redirect,
    render_template,
    request,
    session,
)
from werkzeug.middleware.proxy_fix import ProxyFix
from werkzeug.security import check_password_hash, generate_password_hash

from db_layer import DBWrapper, IS_POSTGRES, init_schema
from gpx_engine import parse_and_convert_gpx
from aolon_image_engine import (
    build_indoor_tcx_xml,
    is_image_payload,
    parse_aolon_summary_image,
)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, "data")
DB_PATH = os.path.join(DATA_DIR, "fitness.db")
SECRET_PATH = os.path.join(DATA_DIR, ".secret_key")
WIB = timezone(timedelta(hours=7))

try:
    os.makedirs(DATA_DIR, exist_ok=True)
except OSError:
    pass


def get_or_create_secret():
    env_key = (os.environ.get("SECRET_KEY") or "").strip()
    if env_key:
        return env_key
    if os.path.exists(SECRET_PATH):
        with open(SECRET_PATH, "r", encoding="utf-8") as f:
            key = f.read().strip()
            if key:
                return key
    key = secrets.token_hex(32)
    try:
        with open(SECRET_PATH, "w", encoding="utf-8") as f:
            f.write(key)
    except OSError:
        pass
    return key


app = Flask(
    __name__,
    template_folder=os.path.join(BASE_DIR, "templates"),
    static_folder=os.path.join(BASE_DIR, "static"),
)
# Trust reverse proxy headers (X-Forwarded-Proto/Host) on Vercel/Render so Strava OAuth uses https://
app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1, x_host=1, x_prefix=1)
app.secret_key = get_or_create_secret()
app.config["PERMANENT_SESSION_LIFETIME"] = timedelta(days=30)
app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"
app.config["SESSION_COOKIE_SECURE"] = bool(
    os.environ.get("VERCEL") or os.environ.get("RENDER") or os.environ.get("HTTPS_ONLY")
)
app.config["MAX_CONTENT_LENGTH"] = 25 * 1024 * 1024  # 25 MB max GPX


def get_db() -> DBWrapper:
    if "db" not in g:
        g.db = DBWrapper(DB_PATH)
    return g.db


@app.teardown_appcontext
def close_db(exc):
    db = g.pop("db", None)
    if db is not None:
        db.close()


@app.after_request
def no_cache_api(resp):
    if request.path.startswith("/api/"):
        resp.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
        resp.headers["Pragma"] = "no-cache"
    return resp


def init_db():
    db = DBWrapper(DB_PATH)
    try:
        init_schema(db)
    finally:
        db.close()


def seed_initial_user_and_data():
    """Seed default personal account 'khaiz' with his real Strava + Aolon GPX data on first launch."""
    db = DBWrapper(DB_PATH)
    try:
        existing = db.execute("SELECT id FROM users WHERE username = ?", ("khaiz",)).fetchone()
        if existing:
            return

        now_iso = datetime.now(WIB).isoformat()
        uid = db.insert_returning_id(
            """
            INSERT INTO users (username, display_name, password_hash, height_cm, target_weight_kg, max_hr, smoke_quota, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            ("khaiz", "Khaiz Firdaus", generate_password_hash("lari10k"), 170.0, 68.0, 195, 5, now_iso),
        )

        # 1. Seed real Dec 27 Aolon GPX if available
        seed_gpx_path = os.path.join(DATA_DIR, "seed_2026-12-27_aolon.gpx")
        if os.path.exists(seed_gpx_path):
            with open(seed_gpx_path, "r", encoding="utf-8", errors="replace") as f:
                parsed = parse_and_convert_gpx(f.read(), "2026-12-27_06-10-04_Lari_luar_ruangan.gpx", max_hr_ref=195)
            parsed["title"] = "Lari Pagi 5K (Aolon Navi R5)"
            db.execute(
                """
                INSERT INTO runs (
                    user_id, title, run_date, start_time_iso, source, distance_km,
                    moving_time_s, elapsed_time_s, avg_pace_s, avg_hr, max_hr,
                    avg_cadence, run_cadence, run_time_s, walk_time_s, elev_gain_m, calories,
                    splits_json, hr_zones_json, route_points_json, hr_series_json, cad_series_json, ele_series_json,
                    raw_gpx_filename, strava_gpx_xml, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    uid, parsed["title"], parsed["run_date"], parsed["start_time_iso"], parsed["source"],
                    parsed["distance_km"], parsed["moving_time_s"], parsed["elapsed_time_s"], parsed["avg_pace_s"],
                    parsed["avg_hr"], parsed["max_hr"], parsed["avg_cadence"], parsed["run_cadence"],
                    parsed["run_time_s"], parsed["walk_time_s"], parsed["elev_gain_m"], parsed["calories"],
                    json.dumps(parsed["splits"]), json.dumps(parsed["hr_zones"]), json.dumps(parsed["route_points"]),
                    json.dumps(parsed["hr_series"]), json.dumps(parsed["cad_series"]), json.dumps(parsed["ele_series"]),
                    parsed["raw_gpx_filename"], parsed["strava_gpx_xml"], now_iso,
                ),
            )

        # 2. Seed earlier 4 real Strava runs for complete timeline & PR history
        historical_runs = [
            (
                "sebelum bobo", "2026-12-20", "2026-12-19T23:03:00Z", "Strava History",
                3.02, 1473, 1536, 487, 8, 233,
                [{"km": 1, "pace_s": 429, "elev_net": -5}, {"km": 2, "pace_s": 513, "elev_net": 0}, {"km": 3, "pace_s": 520, "elev_net": 5}],
            ),
            (
                "kamis pagii", "2026-12-03", "2026-12-02T23:56:00Z", "Strava History",
                6.47, 3849, 3868, 595, 25, 500,
                [
                    {"km": 1, "pace_s": 593, "elev_net": -5}, {"km": 2, "pace_s": 550, "elev_net": -5},
                    {"km": 3, "pace_s": 620, "elev_net": -5}, {"km": 4, "pace_s": 619, "elev_net": 4},
                    {"km": 5, "pace_s": 583, "elev_net": 6}, {"km": 6, "pace_s": 603, "elev_net": 1},
                ],
            ),
            (
                "SARAPAN JALAN PAGI", "2026-11-22", "2026-11-21T22:58:00Z", "Strava History",
                5.19, 2914, 3809, 561, 16, 401,
                [
                    {"km": 1, "pace_s": 562, "elev_net": -4}, {"km": 2, "pace_s": 508, "elev_net": -5},
                    {"km": 3, "pace_s": 569, "elev_net": -1}, {"km": 4, "pace_s": 652, "elev_net": 6},
                    {"km": 5, "pace_s": 543, "elev_net": 5},
                ],
            ),
            (
                "first running", "2026-11-20", "2026-11-20T10:28:00Z", "Strava History",
                5.90, 3219, 4010, 545, 14, 455,
                [
                    {"km": 1, "pace_s": 521, "elev_net": -2}, {"km": 2, "pace_s": 544, "elev_net": -7},
                    {"km": 3, "pace_s": 555, "elev_net": -3}, {"km": 4, "pace_s": 577, "elev_net": 5},
                    {"km": 5, "pace_s": 546, "elev_net": 7},
                ],
            ),
        ]
        for title, rdate, start_iso, src, dist, mtime, etime, pace, elev, cal, splits in historical_runs:
            db.execute(
                """
                INSERT INTO runs (
                    user_id, title, run_date, start_time_iso, source, distance_km,
                    moving_time_s, elapsed_time_s, avg_pace_s, elev_gain_m, calories,
                    splits_json, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (uid, title, rdate, start_iso, src, dist, mtime, etime, pace, elev, cal, json.dumps(splits), now_iso),
            )

        # 3. Seed real baseline daily log (Dec 27, 2026)
        db.execute(
            """
            INSERT INTO daily_logs (user_id, log_date, weight_kg, waist_cm, sleep_minutes, vo2max, cigarettes, protein_ok, notes, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (uid, "2026-12-27", 75.0, None, 310, 40, 5, 1, "Debut Aolon Navi R5 — PR 5K baru, sarapan ikan bandeng!", now_iso),
        )
        db.commit()
    finally:
        db.close()


def login_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        uid = session.get("user_id")
        if not uid:
            return jsonify({"error": "Silakan login terlebih dahulu"}), 401
        return fn(*args, **kwargs)
    return wrapper


def serialize_run_summary(row):
    r = dict(row)
    return {
        "id": r["id"],
        "title": r["title"],
        "run_date": r["run_date"],
        "start_time_iso": r["start_time_iso"],
        "source": r["source"],
        "distance_km": r["distance_km"],
        "moving_time_s": r["moving_time_s"],
        "elapsed_time_s": r["elapsed_time_s"],
        "avg_pace_s": r["avg_pace_s"],
        "avg_hr": r["avg_hr"],
        "max_hr": r["max_hr"],
        "avg_cadence": r["avg_cadence"],
        "run_cadence": r["run_cadence"],
        "run_time_s": r["run_time_s"],
        "walk_time_s": r["walk_time_s"],
        "elev_gain_m": r["elev_gain_m"],
        "calories": r["calories"],
        "splits": json.loads(r["splits_json"] or "[]"),
        "hr_zones": json.loads(r["hr_zones_json"] or "[]"),
        "has_strava_gpx": bool(r["strava_gpx_xml"]),
        "strava_activity_id": r.get("strava_activity_id"),
        "has_map": len(json.loads(r["route_points_json"] or "[]")) > 1,
    }


def serialize_run_detail(row):
    r = dict(row)
    data = serialize_run_summary(r)
    data["route_points"] = json.loads(r["route_points_json"] or "[]")
    data["hr_series"] = json.loads(r["hr_series_json"] or "[]")
    data["cad_series"] = json.loads(r["cad_series_json"] or "[]")
    data["ele_series"] = json.loads(r["ele_series_json"] or "[]")
    return data


def get_public_user(row):
    u = dict(row)
    return {
        "id": u["id"],
        "username": u["username"],
        "display_name": u["display_name"],
        "height_cm": u["height_cm"],
        "target_weight_kg": u["target_weight_kg"],
        "max_hr": u["max_hr"],
        "smoke_quota": u["smoke_quota"],
        "strava_client_id": u.get("strava_client_id") or "",
        "strava_has_secret": bool(u.get("strava_client_secret")),
        "strava_connected": bool(u.get("strava_refresh_token")),
        "strava_athlete_name": u.get("strava_athlete_name") or "",
        "strava_auto_upload": bool(u.get("strava_auto_upload")),
        "shortcut_token": u.get("shortcut_token") or "",
    }


def ensure_shortcut_token(db: DBWrapper, uid: int) -> str:
    row = db.execute("SELECT shortcut_token FROM users WHERE id = ?", (uid,)).fetchone()
    if row and row["shortcut_token"]:
        return row["shortcut_token"]
    tok = secrets.token_urlsafe(24)
    db.execute("UPDATE users SET shortcut_token = ? WHERE id = ?", (tok, uid))
    db.commit()
    return tok


def ensure_strava_access_token(db: DBWrapper, uid: int):
    u = db.execute("SELECT * FROM users WHERE id = ?", (uid,)).fetchone()
    if not u or not u["strava_refresh_token"] or not u["strava_client_id"] or not u["strava_client_secret"]:
        raise RuntimeError("Akun Strava belum terhubung. Hubungkan dulu di Pengaturan.")
    now_ts = int(time.time())
    if u["strava_access_token"] and u["strava_expires_at"] and (u["strava_expires_at"] - now_ts) > 120:
        return u["strava_access_token"]
    resp = requests.post(
        "https://www.strava.com/oauth/token",
        data={
            "client_id": u["strava_client_id"],
            "client_secret": u["strava_client_secret"],
            "grant_type": "refresh_token",
            "refresh_token": u["strava_refresh_token"],
        },
        timeout=20,
    )
    if not resp.ok:
        raise RuntimeError(f"Gagal refresh token Strava (HTTP {resp.status_code}). Coba hubungkan ulang di Pengaturan.")
    tok = resp.json()
    db.execute(
        "UPDATE users SET strava_access_token=?, strava_refresh_token=?, strava_expires_at=? WHERE id=?",
        (tok["access_token"], tok.get("refresh_token", u["strava_refresh_token"]), tok.get("expires_at", now_ts + 18000), uid),
    )
    db.commit()
    return tok["access_token"]


def push_run_to_strava(db: DBWrapper, uid: int, run_row):
    if not run_row["strava_gpx_xml"]:
        raise RuntimeError("Aktivitas ini tidak memiliki file GPX untuk dikirim ke Strava.")
    token = ensure_strava_access_token(db, uid)
    safe_name = "".join(c if c.isalnum() or c in ("-", "_") else "_" for c in run_row["title"]).strip("_")
    filename = f"{run_row['run_date']}_{safe_name or 'Run'}.gpx"

    up_resp = requests.post(
        "https://www.strava.com/api/v3/uploads",
        headers={"Authorization": f"Bearer {token}"},
        files={"file": (filename, run_row["strava_gpx_xml"].encode("utf-8"), "application/gpx+xml")},
        data={
            "data_type": "gpx",
            "name": run_row["title"],
            "sport_type": "Run",
            "description": "Recorded with Aolon Navi R5 · Synced via Khaiz Fit",
        },
        timeout=30,
    )
    if not up_resp.ok:
        detail = up_resp.text[:200]
        try:
            detail = up_resp.json().get("message") or detail
        except Exception:
            pass
        raise RuntimeError(f"Strava menolak upload (HTTP {up_resp.status_code}): {detail}")

    up_data = up_resp.json()
    upload_id = up_data.get("id")
    activity_id = up_data.get("activity_id")
    err_msg = up_data.get("error")

    for _ in range(7):
        if activity_id or err_msg or not upload_id:
            break
        time.sleep(1.5)
        st = requests.get(
            f"https://www.strava.com/api/v3/uploads/{upload_id}",
            headers={"Authorization": f"Bearer {token}"},
            timeout=15,
        )
        if st.ok:
            sdata = st.json()
            activity_id = sdata.get("activity_id")
            err_msg = sdata.get("error")

    if err_msg:
        m = re.search(r"duplicate of activity (\d+)", err_msg, re.IGNORECASE)
        if m:
            dup_id = m.group(1)
            db.execute("UPDATE runs SET strava_activity_id=? WHERE id=?", (dup_id, run_row["id"]))
            db.commit()
            return {
                "ok": True,
                "duplicate": True,
                "activity_id": dup_id,
                "url": f"https://www.strava.com/activities/{dup_id}",
                "message": f"Aktivitas ini sudah ada di Strava (ID {dup_id}). Link sudah ditautkan!",
            }
        raise RuntimeError(f"Strava error: {err_msg}")

    if activity_id:
        aid_str = str(activity_id)
        db.execute("UPDATE runs SET strava_activity_id=? WHERE id=?", (aid_str, run_row["id"]))
        db.commit()
        return {
            "ok": True,
            "activity_id": aid_str,
            "url": f"https://www.strava.com/activities/{aid_str}",
            "message": "Berhasil terkirim langsung ke Strava lengkap dengan HR & Cadence!",
        }

    return {
        "ok": True,
        "pending": True,
        "upload_id": upload_id,
        "message": "File diterima Strava dan sedang diproses — cek feed Strava dalam beberapa detik!",
    }


ACTIVITY_TO_STRAVA_SPORT = {
    "Futsal": "Soccer",
    "Sepak Bola": "Soccer",
    "Badminton": "Badminton",
    "Bersepeda": "Ride",
    "Jalan Cepat": "Walk",
    "Lainnya": "Workout",
}


def push_activity_to_strava(
    db: DBWrapper,
    uid: int,
    act_row,
    hr_series=None,
    strava_sport_override: str | None = None,
    duration_s_override: int | None = None,
    max_polls: int = 3,
):
    """
    Push an indoor/non-GPS activity (e.g. Futsal from Aolon image or manual entry) to Strava.
    Primary path: indoor Garmin TCX v2 upload with Calories + HeartRateBpm trackpoints so
    Strava displays full HR graph, Avg/Max HR, and Calories.
    Fallback path: Strava manual POST /api/v3/activities if TCX is rejected.
    """
    token = ensure_strava_access_token(db, uid)
    act = dict(act_row)
    act_type = act.get("activity_type") or "Futsal"
    strava_sport = strava_sport_override or ACTIVITY_TO_STRAVA_SPORT.get(act_type, "Workout")
    duration_min = int(act.get("duration_min") or 45)
    duration_s = int(duration_s_override or (duration_min * 60))
    calories = int(act.get("calories") or round(duration_min * 7.0))
    avg_hr = act.get("avg_hr")
    max_hr = act.get("max_hr")
    log_date = act.get("log_date") or datetime.now(WIB).strftime("%Y-%m-%d")

    start_time_iso = (act.get("start_time_iso") or "").strip()
    if not start_time_iso:
        # Default to 19:00 WIB (12:00 UTC) on log_date if start time wasn't provided
        start_time_iso = f"{log_date}T12:00:00Z"

    title = f"{act_type} (Aolon)" if act.get("source") == "Aolon Image" else act_type
    hr_note = f" · HR {avg_hr}/{max_hr or avg_hr} bpm" if avg_hr else ""
    extra_notes = f" · {act['notes']}" if act.get("notes") else ""
    description = f"{act_type} {duration_min} mnt · {calories} kkal{hr_note}{extra_notes} · Synced via Khaiz Fit"

    tcx_xml = build_indoor_tcx_xml(
        title=title,
        start_time_iso=start_time_iso,
        duration_s=duration_s,
        calories=calories,
        avg_hr=avg_hr,
        max_hr=max_hr,
        hr_series=hr_series,
        strava_sport_type=strava_sport,
    )
    safe_name = "".join(c if c.isalnum() or c in ("-", "_") else "_" for c in act_type).strip("_") or "Activity"
    filename = f"{log_date}_{safe_name}.tcx"

    up_resp = requests.post(
        "https://www.strava.com/api/v3/uploads",
        headers={"Authorization": f"Bearer {token}"},
        files={"file": (filename, tcx_xml.encode("utf-8"), "application/vnd.garmin.tcx+xml")},
        data={
            "data_type": "tcx",
            "name": title,
            "sport_type": strava_sport,
            "description": description,
            "trainer": "1",
        },
        timeout=25,
    )

    activity_id = None
    err_msg = None
    upload_id = None

    if up_resp.ok:
        up_data = up_resp.json()
        upload_id = up_data.get("id")
        activity_id = up_data.get("activity_id")
        err_msg = up_data.get("error")

        for _ in range(max_polls):
            if activity_id or err_msg or not upload_id:
                break
            time.sleep(1.2)
            st = requests.get(
                f"https://www.strava.com/api/v3/uploads/{upload_id}",
                headers={"Authorization": f"Bearer {token}"},
                timeout=10,
            )
            if st.ok:
                sdata = st.json()
                activity_id = sdata.get("activity_id")
                err_msg = sdata.get("error")
    else:
        err_msg = f"HTTP {up_resp.status_code}: {up_resp.text[:160]}"

    if err_msg:
        m = re.search(r"duplicate of activity (\d+)", err_msg, re.IGNORECASE)
        if m:
            dup_id = m.group(1)
            db.execute("UPDATE activity_logs SET strava_activity_id=? WHERE id=?", (dup_id, act["id"]))
            db.commit()
            return {
                "ok": True,
                "duplicate": True,
                "activity_id": dup_id,
                "url": f"https://www.strava.com/activities/{dup_id}",
                "message": f"Aktivitas ini sudah ada di Strava (ID {dup_id}). Link sudah ditautkan!",
            }
        # Fallback to manual Strava activity creation so upload still succeeds
        try:
            start_dt_utc = datetime.strptime(start_time_iso, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc)
            start_local_iso = start_dt_utc.astimezone(WIB).strftime("%Y-%m-%dT%H:%M:%SZ")
        except Exception:
            start_local_iso = f"{log_date}T19:00:00Z"

        man_resp = requests.post(
            "https://www.strava.com/api/v3/activities",
            headers={"Authorization": f"Bearer {token}"},
            data={
                "name": title,
                "sport_type": strava_sport,
                "start_date_local": start_local_iso,
                "elapsed_time": duration_s,
                "description": description,
                "trainer": 1,
            },
            timeout=15,
        )
        if not man_resp.ok:
            raise RuntimeError(f"Strava gagal (TCX: {err_msg}; Manual: HTTP {man_resp.status_code})")
        mdata = man_resp.json()
        aid_str = str(mdata.get("id"))
        db.execute("UPDATE activity_logs SET strava_activity_id=? WHERE id=?", (aid_str, act["id"]))
        db.commit()
        return {
            "ok": True,
            "activity_id": aid_str,
            "url": f"https://www.strava.com/activities/{aid_str}",
            "message": f"Berhasil terkirim ke Strava sebagai {strava_sport}!",
        }

    if activity_id:
        aid_str = str(activity_id)
        # Ensure exact sport_type (e.g. Soccer) & title after TCX processing
        try:
            requests.put(
                f"https://www.strava.com/api/v3/activities/{aid_str}",
                headers={"Authorization": f"Bearer {token}"},
                json={"name": title, "sport_type": strava_sport, "description": description},
                timeout=8,
            )
        except Exception:
            pass
        db.execute("UPDATE activity_logs SET strava_activity_id=? WHERE id=?", (aid_str, act["id"]))
        db.commit()
        return {
            "ok": True,
            "activity_id": aid_str,
            "url": f"https://www.strava.com/activities/{aid_str}",
            "message": f"Berhasil terkirim ke Strava ({strava_sport}) lengkap dengan HR & Kalori!",
        }

    return {
        "ok": True,
        "pending": True,
        "upload_id": upload_id,
        "message": f"File {strava_sport} diterima Strava & sedang diproses — cek feed Strava dalam beberapa detik!",
    }


def save_parsed_aolon_image(db: DBWrapper, uid: int, parsed: dict, auto_push_strava: bool = True, max_polls: int = 3):
    """Save parsed Aolon indoor workout image into activity_logs (deduped) and optionally push to Strava."""
    now_iso = datetime.now(WIB).isoformat()
    act_type = parsed["activity_type"]
    log_date = parsed["log_date"]
    duration_min = parsed["duration_min"]
    calories = parsed["calories"]
    avg_hr = parsed.get("avg_hr")
    max_hr = parsed.get("max_hr")
    intensity = parsed.get("intensity") or "Sedang"
    start_time_iso = parsed.get("start_time_iso") or f"{log_date}T12:00:00Z"

    note_parts = []
    if avg_hr:
        note_parts.append(f"HR {avg_hr}/{max_hr or avg_hr} bpm")
    if parsed.get("raw_title") and parsed["raw_title"].lower() != act_type.lower():
        note_parts.append(parsed["raw_title"])
    notes = " · ".join(note_parts)

    existing = db.execute(
        """
        SELECT * FROM activity_logs
        WHERE user_id = ? AND log_date = ? AND activity_type = ? AND duration_min = ? AND calories = ?
        ORDER BY id DESC LIMIT 1
        """,
        (uid, log_date, act_type, duration_min, calories),
    ).fetchone()

    duplicate_local = False
    if existing:
        duplicate_local = True
        act_id = existing["id"]
        db.execute(
            """
            UPDATE activity_logs
            SET avg_hr = COALESCE(?, avg_hr),
                max_hr = COALESCE(?, max_hr),
                start_time_iso = COALESCE(?, start_time_iso),
                source = 'Aolon Image',
                notes = CASE WHEN notes = '' THEN ? ELSE notes END
            WHERE id = ?
            """,
            (avg_hr, max_hr, start_time_iso, notes, act_id),
        )
        db.commit()
    else:
        act_id = db.insert_returning_id(
            """
            INSERT INTO activity_logs (
                user_id, log_date, activity_type, duration_min, intensity, calories,
                avg_hr, max_hr, start_time_iso, source, notes, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                uid, log_date, act_type, duration_min, intensity, calories,
                avg_hr, max_hr, start_time_iso, "Aolon Image", notes, now_iso,
            ),
        )
        db.commit()

    act_row = db.execute("SELECT * FROM activity_logs WHERE id = ?", (act_id,)).fetchone()
    strava_status = None
    if auto_push_strava:
        if act_row["strava_activity_id"]:
            strava_status = {
                "ok": True,
                "duplicate": True,
                "activity_id": act_row["strava_activity_id"],
                "url": f"https://www.strava.com/activities/{act_row['strava_activity_id']}",
                "message": "Sudah tersinkron ke Strava.",
            }
        else:
            try:
                strava_status = push_activity_to_strava(
                    db,
                    uid,
                    act_row,
                    hr_series=parsed.get("hr_series"),
                    strava_sport_override=parsed.get("strava_sport_type"),
                    duration_s_override=parsed.get("duration_s"),
                    max_polls=max_polls,
                )
                act_row = db.execute("SELECT * FROM activity_logs WHERE id = ?", (act_id,)).fetchone()
            except Exception as exc:
                strava_status = {"ok": False, "error": str(exc)}

    return {
        "activity": dict(act_row),
        "strava": strava_status,
        "duplicate_local": duplicate_local,
    }


# ==================== ROUTES ====================
@app.route("/favicon.ico")
def favicon():
    return app.send_static_file("icons/favicon.ico")


@app.route("/healthz")
def healthz():
    return jsonify({"status": "ok", "db": "postgres" if IS_POSTGRES else "sqlite"})


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/me")
def api_me():
    uid = session.get("user_id")
    if not uid:
        return jsonify({"authenticated": False})
    db = get_db()
    u = db.execute("SELECT * FROM users WHERE id = ?", (uid,)).fetchone()
    if not u:
        session.clear()
        return jsonify({"authenticated": False})
    return jsonify({"authenticated": True, "user": get_public_user(u)})


@app.route("/api/login", methods=["POST"])
def api_login():
    data = request.get_json(silent=True) or {}
    username = (data.get("username") or "").strip().lower()
    password = data.get("password") or ""
    db = get_db()
    u = db.execute("SELECT * FROM users WHERE username = ?", (username,)).fetchone()
    if not u or not check_password_hash(u["password_hash"], password):
        return jsonify({"error": "Username atau password salah."}), 401
    session.permanent = True
    session["user_id"] = u["id"]
    return jsonify({"ok": True, "user": get_public_user(u)})


@app.route("/api/register", methods=["POST"])
def api_register():
    data = request.get_json(silent=True) or {}
    username = (data.get("username") or "").strip().lower()
    display_name = (data.get("display_name") or username).strip()
    password = data.get("password") or ""
    if len(username) < 3 or len(password) < 4:
        return jsonify({"error": "Username min 3 huruf & password min 4 karakter."}), 400
    db = get_db()
    if db.execute("SELECT id FROM users WHERE username = ?", (username,)).fetchone():
        return jsonify({"error": "Username sudah dipakai."}), 409
    now_iso = datetime.now(WIB).isoformat()
    uid = db.insert_returning_id(
        "INSERT INTO users (username, display_name, password_hash, created_at) VALUES (?, ?, ?, ?)",
        (username, display_name, generate_password_hash(password), now_iso),
    )
    db.commit()
    session.permanent = True
    session["user_id"] = uid
    return jsonify({"ok": True})


@app.route("/api/logout", methods=["POST"])
def api_logout():
    session.clear()
    return jsonify({"ok": True})


@app.route("/api/profile", methods=["PUT"])
@login_required
def api_update_profile():
    uid = session["user_id"]
    data = request.get_json(silent=True) or {}
    db = get_db()
    u = db.execute("SELECT * FROM users WHERE id = ?", (uid,)).fetchone()
    display_name = (data.get("display_name") or u["display_name"]).strip()
    height_cm = float(data.get("height_cm") or u["height_cm"])
    target_weight_kg = float(data.get("target_weight_kg") or u["target_weight_kg"])
    max_hr = int(data.get("max_hr") or u["max_hr"])
    smoke_quota = int(data.get("smoke_quota") if data.get("smoke_quota") is not None else u["smoke_quota"])

    db.execute(
        "UPDATE users SET display_name=?, height_cm=?, target_weight_kg=?, max_hr=?, smoke_quota=? WHERE id=?",
        (display_name, height_cm, target_weight_kg, max_hr, smoke_quota, uid),
    )
    new_pw = (data.get("new_password") or "").strip()
    if new_pw:
        if len(new_pw) < 4:
            return jsonify({"error": "Password baru minimal 4 karakter."}), 400
        db.execute("UPDATE users SET password_hash=? WHERE id=?", (generate_password_hash(new_pw), uid))
    db.commit()
    return jsonify({"ok": True})


@app.route("/api/dashboard")
@login_required
def api_dashboard():
    uid = session["user_id"]
    db = get_db()
    ensure_shortcut_token(db, uid)
    u = get_public_user(db.execute("SELECT * FROM users WHERE id = ?", (uid,)).fetchone())
    run_rows = db.execute(
        "SELECT * FROM runs WHERE user_id = ? ORDER BY run_date DESC, id DESC", (uid,)
    ).fetchall()

    # Self-heal legacy saved GPX runs whose moving_time included pause gaps (e.g. old parser)
    healed_any = False
    for r in run_rows:
        if r["strava_gpx_xml"] and r["elapsed_time_s"] and r["elapsed_time_s"] >= 300 and r["moving_time_s"] >= r["elapsed_time_s"] - 3:
            try:
                re_p = parse_and_convert_gpx(r["strava_gpx_xml"], r["raw_gpx_filename"] or "run.gpx", max_hr_ref=u.get("max_hr") or 195)
                if re_p["moving_time_s"] < r["moving_time_s"] - 10:
                    db.execute(
                        "UPDATE runs SET moving_time_s = ?, avg_pace_s = ?, splits_json = ? WHERE id = ?",
                        (re_p["moving_time_s"], re_p["avg_pace_s"], json.dumps(re_p["splits"]), r["id"]),
                    )
                    healed_any = True
            except Exception:
                pass
    if healed_any:
        db.commit()
        run_rows = db.execute(
            "SELECT * FROM runs WHERE user_id = ? ORDER BY run_date DESC, id DESC", (uid,)
        ).fetchall()

    runs = [serialize_run_summary(r) for r in run_rows]

    log_rows = db.execute(
        "SELECT * FROM daily_logs WHERE user_id = ? ORDER BY log_date DESC LIMIT 60", (uid,)
    ).fetchall()
    daily_logs = [dict(r) for r in log_rows]

    workout_rows = db.execute(
        "SELECT * FROM workout_logs WHERE user_id = ? ORDER BY log_date DESC LIMIT 30", (uid,)
    ).fetchall()
    workouts = [
        {
            "id": r["id"],
            "log_date": r["log_date"],
            "session_key": r["session_key"],
            "completed_sets": json.loads(r["completed_sets_json"] or "{}"),
            "weights": json.loads(r["weights_json"] or "{}"),
            "notes": r["notes"],
        }
        for r in workout_rows
    ]

    total_km = round(sum(r["distance_km"] for r in runs), 2)
    longest_run = max((r["distance_km"] for r in runs), default=0.0)
    runs_5k = [r for r in runs if r["distance_km"] >= 4.95]
    best_5k_pace = min((r["avg_pace_s"] for r in runs_5k if r["avg_pace_s"] > 0), default=None)
    best_5k_time = int(best_5k_pace * 5) if best_5k_pace else None
    fastest_km = None
    for r in runs:
        for sp in r["splits"]:
            ps = sp.get("pace_s")
            if ps and (fastest_km is None or ps < fastest_km):
                fastest_km = ps

    latest_weight = next((l["weight_kg"] for l in daily_logs if l["weight_kg"] is not None), 75.0)
    latest_sleep = next((l["sleep_minutes"] for l in daily_logs if l["sleep_minutes"] is not None), None)
    latest_vo2 = next((l["vo2max"] for l in daily_logs if l["vo2max"] is not None), None)
    today_dt = datetime.now(WIB).date()
    today_str = today_dt.strftime("%Y-%m-%d")
    today_log = next((l for l in daily_logs if l["log_date"] == today_str), None)
    latest_cigs = today_log["cigarettes"] if (today_log and today_log["cigarettes"] is not None) else (
        next((l["cigarettes"] for l in daily_logs if l["cigarettes"] is not None), None)
    )

    # Meals (last 14 days + today's live coach assessment)
    meal_rows = db.execute(
        "SELECT * FROM meal_logs WHERE user_id = ? ORDER BY log_date DESC, id DESC LIMIT 120", (uid,)
    ).fetchall()
    meals_all = [dict(r) for r in meal_rows]
    meals_today = [m for m in meals_all if m["log_date"] == today_str]

    # Non-GPS activities (optional: Futsal, Jalan Cepat, Sepeda, etc.)
    act_rows = db.execute(
        "SELECT * FROM activity_logs WHERE user_id = ? ORDER BY log_date DESC, id DESC LIMIT 60", (uid,)
    ).fetchall()
    activities = [dict(r) for r in act_rows]

    # Dynamic daily calorie & protein budget + real-time verdict
    w_ref = float(latest_weight or 75.0)
    h_ref = float(u.get("height_cm") or 170.0)
    # Practical Mifflin-St Jeor baseline for active adult male (~1.38 lightly active base)
    base_maint = int(round((10.0 * w_ref + 6.25 * h_ref - 5.0 * 23 + 5.0) * 1.38))
    today_run_cal = sum(int(r.get("calories") or 0) for r in runs if r["run_date"] == today_str)
    today_act_cal = sum(int(a.get("calories") or 0) for a in activities if a["log_date"] == today_str)
    exercise_bonus_cal = today_run_cal + today_act_cal
    maintenance_target = base_maint + exercise_bonus_cal
    deficit_target = max(1500, maintenance_target - 450)
    protein_target = int(round(max(100, min(145, w_ref * 1.55))))

    total_cal_today = sum(int(m["calories"] or 0) for m in meals_today)
    total_prot_today = round(sum(float(m["protein_g"] or 0) for m in meals_today), 1)
    rem_deficit = deficit_target - total_cal_today

    if total_cal_today == 0:
        v_code = "empty"
        v_title = "Belum ada catatan makan"
        v_note = f"Target turun BB hari ini {deficit_target} kkal & minimal {protein_target}g protein."
    elif total_cal_today <= deficit_target:
        if total_prot_today >= protein_target * 0.75:
            v_code = "good"
            v_title = "On-Track Defisit · Protein Bagus"
            v_note = f"Sisa {rem_deficit} kkal menuju target defisit. Protein sudah mantap!"
        elif total_cal_today >= deficit_target * 0.65:
            v_code = "warn"
            v_title = "Defisit Aman · Tambah Protein"
            v_note = f"Kalori aman (sisa {rem_deficit} kkal), tapi protein baru {int(round(total_prot_today))}g — tambah ayam, telur, ikan, atau tempe."
        else:
            v_code = "good"
            v_title = "On-Track Defisit"
            v_note = f"Masih ada ruang {rem_deficit} kkal & {max(0, int(round(protein_target - total_prot_today)))}g protein hari ini."
    elif total_cal_today <= maintenance_target:
        v_code = "warn"
        v_title = "Impas (Maintenance)"
        v_note = "Berat badan tetap aman (tidak naik lemak). Hindari nasi tambahan & minuman manis."
    else:
        over = total_cal_today - maintenance_target
        v_code = "high"
        v_title = f"Surplus +{over} kkal"
        v_note = "Santai — cukup kurangi porsi nasi setengah & perbanyak air putih / gerak besok."

    nutrition_today = {
        "log_date": today_str,
        "total_cal": total_cal_today,
        "total_protein": total_prot_today,
        "exercise_bonus_cal": exercise_bonus_cal,
        "deficit_target": deficit_target,
        "maintenance_target": maintenance_target,
        "protein_target": protein_target,
        "remaining_deficit": rem_deficit,
        "verdict_code": v_code,
        "verdict_title": v_title,
        "verdict_note": v_note,
    }

    # Build 84-day (12-week) Consistency Heatmap & 4-day Recovery Radar
    day_events = {}
    for r in runs:
        d = r["run_date"]
        load = 2.0 if r["distance_km"] >= 4.5 else 1.4
        day_events.setdefault(d, []).append({
            "kind": "run",
            "label": f"Lari {r['distance_km']:.2f} km",
            "load": load,
            "leg_load": load,
        })
    for a in activities:
        d = a["log_date"]
        imap = {"Ringan": 0.8, "Sedang": 1.3, "Tinggi": 2.0}
        load = imap.get(a["intensity"], 1.3)
        leg_factor = 1.0 if a["activity_type"] in ("Futsal", "Sepak Bola", "Badminton", "Jalan Cepat", "Bersepeda") else 0.4
        day_events.setdefault(d, []).append({
            "kind": "activity",
            "label": f"{a['activity_type']} {a['duration_min']} mnt",
            "load": load,
            "leg_load": load * leg_factor,
        })
    for w in workouts:
        done_sets = sum(1 for v in (w.get("completed_sets") or {}).values() if v)
        if done_sets >= 3:
            d = w["log_date"]
            leg_l = 1.2 if w["session_key"] in ("strength_b", "strength_c") else 0.3
            s_lbl = {"strength_a": "Latihan Upper", "strength_b": "Latihan Lower", "strength_c": "Full Body"}.get(w["session_key"], "Latihan Rumah")
            day_events.setdefault(d, []).append({
                "kind": "workout",
                "label": f"{s_lbl} ({done_sets} set)",
                "load": 1.2,
                "leg_load": leg_l,
            })

    heatmap = []
    for offset in range(83, -1, -1):
        dt_i = today_dt - timedelta(days=offset)
        ds = dt_i.strftime("%Y-%m-%d")
        evs = day_events.get(ds, [])
        tot_load = sum(e["load"] for e in evs)
        level = 0 if tot_load == 0 else (1 if tot_load < 1.35 else (2 if tot_load < 2.1 else 3))
        heatmap.append({
            "date": ds,
            "level": level,
            "items": [e["label"] for e in evs],
        })

    # Active days in last 7 days & current consecutive active streak (allowing today not logged yet)
    active_days_7d = sum(1 for c in heatmap[-7:] if c["level"] > 0)
    streak_days = 0
    for idx_off in range(0, 60):
        ds = (today_dt - timedelta(days=idx_off)).strftime("%Y-%m-%d")
        if ds in day_events:
            streak_days += 1
        elif idx_off == 0:
            continue
        else:
            break

    # 4-day leg recovery load
    leg_load_4d = 0.0
    active_leg_days_4d = 0
    for off in range(0, 4):
        ds = (today_dt - timedelta(days=off)).strftime("%Y-%m-%d")
        ll = sum(e["leg_load"] for e in day_events.get(ds, []))
        if ll >= 0.8:
            active_leg_days_4d += 1
        leg_load_4d += ll

    if leg_load_4d >= 4.2 or active_leg_days_4d >= 3:
        rec_status = "high"
        rec_label = "Kaki Berat · Jadwalkan Rest"
        rec_note = f"{active_leg_days_4d} hari kerja kaki dalam 4 hari terakhir. Prioritaskan stretching 5 menit & istirahat lari besok."
    elif leg_load_4d >= 1.6:
        rec_status = "moderate"
        rec_label = "Moderat · Easy / Upper"
        rec_note = "Kaki masih hangat — cocok untuk easy run santai, stretching, atau latihan upper body."
    else:
        rec_status = "fresh"
        rec_label = "Kaki Segar · Siap Gas"
        rec_note = "Pemulihan optimal! Aman untuk target lari 5K, tempo, atau latihan penuh."

    recovery = {
        "status": rec_status,
        "label": rec_label,
        "note": rec_note,
        "streak_days": streak_days,
        "active_days_7d": active_days_7d,
        "leg_load_4d": round(leg_load_4d, 1),
    }

    # Unified timeline (latest 8 entries across runs + activities + workouts)
    timeline = []
    for r in runs[:8]:
        pm, ps = divmod(int(r["avg_pace_s"] or 0), 60)
        timeline.append({
            "date": r["run_date"],
            "kind": "run",
            "id": r["id"],
            "title": r["title"],
            "meta": f"{r['distance_km']:.2f} km · {pm}:{ps:02d}/km" + (f" · HR {r['avg_hr']}" if r["avg_hr"] else ""),
            "calories": r["calories"],
        })
    for a in activities[:8]:
        a_hr = f" · HR {a['avg_hr']}/{a['max_hr'] or a['avg_hr']} bpm" if a.get("avg_hr") else ""
        a_extra = f" · {a['notes']}" if (a.get("notes") and not a.get("avg_hr")) else ""
        timeline.append({
            "date": a["log_date"],
            "kind": "activity",
            "id": a["id"],
            "title": f"{a['activity_type']} ({a['intensity']})",
            "meta": f"{a['duration_min']} menit{a_hr}{a_extra}",
            "calories": a["calories"],
            "strava_activity_id": a.get("strava_activity_id"),
        })
    timeline.sort(key=lambda x: x["date"], reverse=True)
    timeline = timeline[:8]

    featured_run = serialize_run_detail(run_rows[0]) if run_rows else None

    return jsonify({
        "user": u,
        "today": today_str,
        "kpis": {
            "total_runs": len(runs),
            "total_km": total_km,
            "longest_km": longest_run,
            "best_5k_time_s": best_5k_time,
            "fastest_1k_s": fastest_km,
            "latest_weight": latest_weight,
            "bmi": round(latest_weight / ((u["height_cm"] / 100.0) ** 2), 1) if latest_weight else None,
            "latest_sleep_min": latest_sleep,
            "latest_vo2max": latest_vo2,
            "latest_cigs": latest_cigs,
        },
        "runs": runs,
        "featured_run": featured_run,
        "daily_logs": daily_logs,
        "workouts": workouts,
        "meals_today": meals_today,
        "nutrition_today": nutrition_today,
        "activities": activities,
        "heatmap": heatmap,
        "recovery": recovery,
        "timeline": timeline,
    })


@app.route("/api/runs/<int:run_id>", methods=["GET"])
@login_required
def api_run_detail(run_id):
    uid = session["user_id"]
    db = get_db()
    row = db.execute("SELECT * FROM runs WHERE id = ? AND user_id = ?", (run_id, uid)).fetchone()
    if not row:
        return jsonify({"error": "Aktivitas tidak ditemukan."}), 404
    return jsonify(serialize_run_detail(row))


@app.route("/api/runs/<int:run_id>", methods=["DELETE"])
@login_required
def api_run_delete(run_id):
    uid = session["user_id"]
    db = get_db()
    db.execute("DELETE FROM runs WHERE id = ? AND user_id = ?", (run_id, uid))
    db.commit()
    return jsonify({"ok": True})


@app.route("/api/runs/upload-gpx", methods=["POST"])
@login_required
def api_upload_gpx():
    uid = session["user_id"]
    if "file" not in request.files:
        return jsonify({"error": "File GPX tidak ditemukan."}), 400
    f = request.files["file"]
    if not f.filename:
        return jsonify({"error": "Nama file kosong."}), 400
    raw_text = f.read().decode("utf-8", errors="replace")
    custom_title = (request.form.get("title") or "").strip()

    db = get_db()
    u = db.execute("SELECT max_hr FROM users WHERE id = ?", (uid,)).fetchone()
    try:
        parsed = parse_and_convert_gpx(raw_text, f.filename, max_hr_ref=u["max_hr"] or 195)
    except Exception as exc:
        return jsonify({"error": f"Gagal baca GPX: {exc}"}), 400

    if custom_title:
        old_title = parsed["title"]
        parsed["title"] = custom_title
        parsed["strava_gpx_xml"] = parsed["strava_gpx_xml"].replace(
            f"<name>{old_title}</name>", f"<name>{custom_title}</name>", 1
        )

    now_iso = datetime.now(WIB).isoformat()
    new_id = db.insert_returning_id(
        """
        INSERT INTO runs (
            user_id, title, run_date, start_time_iso, source, distance_km,
            moving_time_s, elapsed_time_s, avg_pace_s, avg_hr, max_hr,
            avg_cadence, run_cadence, run_time_s, walk_time_s, elev_gain_m, calories,
            splits_json, hr_zones_json, route_points_json, hr_series_json, cad_series_json, ele_series_json,
            raw_gpx_filename, strava_gpx_xml, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            uid, parsed["title"], parsed["run_date"], parsed["start_time_iso"], parsed["source"],
            parsed["distance_km"], parsed["moving_time_s"], parsed["elapsed_time_s"], parsed["avg_pace_s"],
            parsed["avg_hr"], parsed["max_hr"], parsed["avg_cadence"], parsed["run_cadence"],
            parsed["run_time_s"], parsed["walk_time_s"], parsed["elev_gain_m"], parsed["calories"],
            json.dumps(parsed["splits"]), json.dumps(parsed["hr_zones"]), json.dumps(parsed["route_points"]),
            json.dumps(parsed["hr_series"]), json.dumps(parsed["cad_series"]), json.dumps(parsed["ele_series"]),
            parsed["raw_gpx_filename"], parsed["strava_gpx_xml"], now_iso,
        ),
    )
    db.commit()
    row = db.execute("SELECT * FROM runs WHERE id = ?", (new_id,)).fetchone()

    strava_status = None
    u_row = db.execute("SELECT strava_auto_upload, strava_refresh_token FROM users WHERE id = ?", (uid,)).fetchone()
    if u_row and u_row["strava_auto_upload"] and u_row["strava_refresh_token"]:
        try:
            strava_status = push_run_to_strava(db, uid, row)
            row = db.execute("SELECT * FROM runs WHERE id = ?", (new_id,)).fetchone()
        except Exception as exc:
            strava_status = {"ok": False, "error": str(exc)}

    return jsonify({"ok": True, "run": serialize_run_detail(row), "strava": strava_status})


@app.route("/api/strava/config", methods=["POST"])
@login_required
def api_strava_config():
    uid = session["user_id"]
    d = request.get_json(silent=True) or {}
    db = get_db()
    u = db.execute("SELECT * FROM users WHERE id = ?", (uid,)).fetchone()
    client_id = (d.get("client_id") or "").strip()
    client_secret = (d.get("client_secret") or "").strip() or (u["strava_client_secret"] or "")
    auto_upload = 1 if d.get("auto_upload") else 0
    if not client_id or not client_secret:
        return jsonify({"error": "Isi Client ID dan Client Secret dari strava.com/settings/api."}), 400
    db.execute(
        "UPDATE users SET strava_client_id=?, strava_client_secret=?, strava_auto_upload=? WHERE id=?",
        (client_id, client_secret, auto_upload, uid),
    )
    db.commit()
    return jsonify({"ok": True})


@app.route("/api/strava/connect")
@login_required
def api_strava_connect():
    uid = session["user_id"]
    db = get_db()
    u = db.execute("SELECT strava_client_id, strava_client_secret FROM users WHERE id = ?", (uid,)).fetchone()
    if not u or not u["strava_client_id"] or not u["strava_client_secret"]:
        return redirect("/?strava_err=Isi+Client+ID+dan+Secret+dulu+di+Pengaturan")
    callback_url = request.host_url.rstrip("/") + "/api/strava/callback"
    params = urlencode({
        "client_id": u["strava_client_id"],
        "response_type": "code",
        "redirect_uri": callback_url,
        "approval_prompt": "force",
        "scope": "read,activity:write,activity:read_all",
    })
    return redirect(f"https://www.strava.com/oauth/authorize?{params}")


@app.route("/api/strava/callback")
@login_required
def api_strava_callback():
    uid = session["user_id"]
    err = request.args.get("error")
    code = request.args.get("code")
    if err or not code:
        return redirect(f"/?strava_err={err or 'Otorisasi+dibatalkan'}")
    db = get_db()
    u = db.execute("SELECT strava_client_id, strava_client_secret FROM users WHERE id = ?", (uid,)).fetchone()
    resp = requests.post(
        "https://www.strava.com/oauth/token",
        data={
            "client_id": u["strava_client_id"],
            "client_secret": u["strava_client_secret"],
            "code": code,
            "grant_type": "authorization_code",
        },
        timeout=20,
    )
    if not resp.ok:
        return redirect("/?strava_err=Gagal+tukar+token+Strava.+Cek+Client+ID+%26+Secret")
    tok = resp.json()
    ath = tok.get("athlete") or {}
    ath_name = f"{ath.get('firstname', '')} {ath.get('lastname', '')}".strip() or ath.get("username") or "Terhubung"
    db.execute(
        "UPDATE users SET strava_access_token=?, strava_refresh_token=?, strava_expires_at=?, strava_athlete_name=? WHERE id=?",
        (tok["access_token"], tok["refresh_token"], tok.get("expires_at", 0), ath_name, uid),
    )
    db.commit()
    return redirect("/?strava=connected")


@app.route("/api/strava/disconnect", methods=["POST"])
@login_required
def api_strava_disconnect():
    uid = session["user_id"]
    db = get_db()
    db.execute(
        "UPDATE users SET strava_access_token=NULL, strava_refresh_token=NULL, strava_expires_at=NULL, strava_athlete_name=NULL, strava_auto_upload=0 WHERE id=?",
        (uid,),
    )
    db.commit()
    return jsonify({"ok": True})


@app.route("/api/runs/<int:run_id>/push-strava", methods=["POST"])
@login_required
def api_push_run_strava(run_id):
    uid = session["user_id"]
    db = get_db()
    row = db.execute("SELECT * FROM runs WHERE id = ? AND user_id = ?", (run_id, uid)).fetchone()
    if not row:
        return jsonify({"error": "Aktivitas tidak ditemukan."}), 404
    try:
        result = push_run_to_strava(db, uid, row)
        return jsonify(result)
    except Exception as exc:
        return jsonify({"error": str(exc)}), 400


@app.route("/api/shortcut/reset-token", methods=["POST"])
@login_required
def api_shortcut_reset_token():
    uid = session["user_id"]
    db = get_db()
    tok = secrets.token_urlsafe(24)
    db.execute("UPDATE users SET shortcut_token = ? WHERE id = ?", (tok, uid))
    db.commit()
    return jsonify({"ok": True, "shortcut_token": tok})


@app.route("/api/shortcut/upload/<token>", methods=["POST"])
def api_shortcut_upload_gpx(token):
    """
    1-Tap iPhone Apple Shortcuts Share-Sheet upload endpoint.
    Accepts either raw GPX body (Shortcuts Request Body = File) or multipart form ('file').
    Returns a clean plain-text message suitable directly for iOS 'Show Notification'.
    """
    db = get_db()
    u = db.execute("SELECT * FROM users WHERE shortcut_token = ?", (token,)).fetchone()
    if not u:
        return Response("Token Shortcut tidak valid. Salin ulang URL dari Pengaturan Khaiz Fit.", status=401, mimetype="text/plain; charset=utf-8")

    raw_bytes = b""
    filename = "aolon_shortcut.gpx"
    content_type = (request.content_type or "").lower()
    file_ct = content_type

    # IMPORTANT: Read raw body with cache=True FIRST!
    # Apple Shortcuts often sends Request Body = File for .gpx or images with
    # Content-Type: application/x-www-form-urlencoded; touching request.files
    # before get_data(cache=True) causes Werkzeug to drain wsgi.input into
    # request.form and makes request.get_data() return b""!
    cached_raw = request.get_data(cache=True) or b""

    if "multipart/form-data" in content_type:
        if "file" in request.files and request.files["file"]:
            f = request.files["file"]
            raw_bytes = f.read()
            filename = f.filename or filename
            file_ct = (f.mimetype or content_type).lower()
        elif request.files:
            f = next(iter(request.files.values()))
            raw_bytes = f.read()
            filename = f.filename or filename
            file_ct = (f.mimetype or content_type).lower()
        elif request.form:
            for k, v in request.form.items():
                cand = v if len(v) >= len(k) else k
                if "<gpx" in cand or "<trkpt" in cand or len(cand) > len(raw_bytes):
                    raw_bytes = cand.encode("utf-8")
    else:
        raw_bytes = cached_raw
        # Only try form-encoded fallback when raw_bytes is NOT an image and NOT GPX/ZIP
        if (
            not is_image_payload(raw_bytes, file_ct)
            and raw_bytes[:2] != b"PK"
            and (not raw_bytes or (b"<gpx" not in raw_bytes and b"<trkpt" not in raw_bytes))
            and request.form
        ):
            for k, v in request.form.items():
                for piece in (v, k):
                    if piece and ("<gpx" in piece or "<trkpt" in piece):
                        raw_bytes = piece.encode("utf-8")
                        break

    # ---- PATH A: Aolon Indoor Summary Image (Futsal / Pelatihan Terpadu / Badminton / dll) ----
    if is_image_payload(raw_bytes, file_ct):
        try:
            parsed_img = parse_aolon_summary_image(raw_bytes)
        except Exception as exc:
            return Response(f"Gagal baca gambar Aolon: {exc}", status=400, mimetype="text/plain; charset=utf-8")

        uid = u["id"]
        should_push = bool(u["strava_auto_upload"] and u["strava_refresh_token"])
        res = save_parsed_aolon_image(db, uid, parsed_img, auto_push_strava=should_push, max_polls=3)

        hr_part = f" · HR {parsed_img['avg_hr']}/{parsed_img['max_hr']} bpm" if parsed_img.get("avg_hr") else ""
        base_msg = f"{parsed_img['activity_type']} {parsed_img['duration_min']} mnt ({parsed_img['calories']} kkal{hr_part})"
        st = res.get("strava")
        if should_push and st:
            if not st.get("ok"):
                msg = f"{base_msg} tersimpan di Khaiz Fit (Strava gagal: {st.get('error')})"
            elif st.get("duplicate"):
                msg = f"{base_msg} tersimpan di Khaiz Fit (di Strava sudah ada, link ditautkan)."
            elif st.get("activity_id"):
                msg = f"{base_msg} tersimpan di Khaiz Fit & berhasil terkirim ke Strava!"
            else:
                msg = f"{base_msg} tersimpan di Khaiz Fit & sedang diproses di Strava!"
        else:
            msg = f"{base_msg} tersimpan di Khaiz Fit!"
        return Response(msg, status=200, mimetype="text/plain; charset=utf-8")

    # ---- PATH B: Aolon GPX / ZIP Outdoor Run ----
    if raw_bytes[:2] == b"PK":
        try:
            import io
            import zipfile
            with zipfile.ZipFile(io.BytesIO(raw_bytes)) as zf:
                gpx_names = [n for n in zf.namelist() if n.lower().endswith(".gpx")]
                if gpx_names:
                    filename = os.path.basename(gpx_names[0]) or filename
                    raw_bytes = zf.read(gpx_names[0])
        except Exception:
            pass

    if not raw_bytes or len(raw_bytes) < 50:
        ct_short = (request.content_type or "none").split(";")[0]
        return Response(
            f"File kosong ({len(raw_bytes)}B, ct={ct_short}). Bagikan file .gpx atau gambar ringkasan Aolon.",
            status=400,
            mimetype="text/plain; charset=utf-8",
        )

    raw_text = raw_bytes.decode("utf-8", errors="replace")
    try:
        parsed = parse_and_convert_gpx(raw_text, filename, max_hr_ref=u["max_hr"] or 195)
    except Exception as exc:
        return Response(f"Gagal baca GPX: {exc}", status=400, mimetype="text/plain; charset=utf-8")

    uid = u["id"]
    now_iso = datetime.now(WIB).isoformat()
    new_id = db.insert_returning_id(
        """
        INSERT INTO runs (
            user_id, title, run_date, start_time_iso, source, distance_km,
            moving_time_s, elapsed_time_s, avg_pace_s, avg_hr, max_hr,
            avg_cadence, run_cadence, run_time_s, walk_time_s, elev_gain_m, calories,
            splits_json, hr_zones_json, route_points_json, hr_series_json, cad_series_json, ele_series_json,
            raw_gpx_filename, strava_gpx_xml, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            uid, parsed["title"], parsed["run_date"], parsed["start_time_iso"], parsed["source"],
            parsed["distance_km"], parsed["moving_time_s"], parsed["elapsed_time_s"], parsed["avg_pace_s"],
            parsed["avg_hr"], parsed["max_hr"], parsed["avg_cadence"], parsed["run_cadence"],
            parsed["run_time_s"], parsed["walk_time_s"], parsed["elev_gain_m"], parsed["calories"],
            json.dumps(parsed["splits"]), json.dumps(parsed["hr_zones"]), json.dumps(parsed["route_points"]),
            json.dumps(parsed["hr_series"]), json.dumps(parsed["cad_series"]), json.dumps(parsed["ele_series"]),
            parsed["raw_gpx_filename"], parsed["strava_gpx_xml"], now_iso,
        ),
    )
    db.commit()
    row = db.execute("SELECT * FROM runs WHERE id = ?", (new_id,)).fetchone()

    pace_m = parsed["avg_pace_s"] // 60
    pace_s = parsed["avg_pace_s"] % 60
    hr_part = f" · HR {parsed['avg_hr']} bpm" if parsed["avg_hr"] else ""
    base_msg = f"{parsed['distance_km']:.2f} km ({pace_m}:{pace_s:02d}/km{hr_part})"

    if u["strava_auto_upload"] and u["strava_refresh_token"]:
        try:
            st = push_run_to_strava(db, uid, row)
            if st.get("duplicate"):
                msg = f"{base_msg} tersimpan di Khaiz Fit (di Strava sudah ada, link ditautkan)."
            elif st.get("activity_id"):
                msg = f"{base_msg} tersimpan di Khaiz Fit & berhasil terkirim ke Strava!"
            else:
                msg = f"{base_msg} tersimpan di Khaiz Fit & sedang diproses di Strava!"
        except Exception as exc:
            msg = f"{base_msg} tersimpan di Khaiz Fit (Strava gagal: {exc})"
    else:
        msg = f"{base_msg} tersimpan di Khaiz Fit!"

    return Response(msg, status=200, mimetype="text/plain; charset=utf-8")


@app.route("/api/runs/<int:run_id>/strava-gpx")
@login_required
def api_download_strava_gpx(run_id):
    uid = session["user_id"]
    db = get_db()
    row = db.execute(
        "SELECT title, run_date, strava_gpx_xml FROM runs WHERE id = ? AND user_id = ?", (run_id, uid)
    ).fetchone()
    if not row or not row["strava_gpx_xml"]:
        return jsonify({"error": "File GPX Strava-Ready tidak tersedia untuk aktivitas ini."}), 404
    safe_name = "".join(c if c.isalnum() or c in ("-", "_") else "_" for c in row["title"]).strip("_")
    dl_name = f"{row['run_date']}_{safe_name or 'Run'}_StravaReady.gpx"
    return Response(
        row["strava_gpx_xml"],
        mimetype="application/gpx+xml",
        headers={"Content-Disposition": f'attachment; filename="{dl_name}"'},
    )


@app.route("/api/daily-logs", methods=["POST"])
@login_required
def api_save_daily_log():
    uid = session["user_id"]
    d = request.get_json(silent=True) or {}
    log_date = (d.get("log_date") or datetime.now(WIB).strftime("%Y-%m-%d")).strip()

    def opt_float(v):
        return None if v in (None, "") else float(v)

    def opt_int(v):
        return None if v in (None, "") else int(v)

    db = get_db()
    existing = db.execute(
        "SELECT * FROM daily_logs WHERE user_id = ? AND log_date = ?", (uid, log_date)
    ).fetchone()

    weight_kg = opt_float(d.get("weight_kg")) if "weight_kg" in d else (existing["weight_kg"] if existing else None)
    waist_cm = opt_float(d.get("waist_cm")) if "waist_cm" in d else (existing["waist_cm"] if existing else None)
    sleep_min = opt_int(d.get("sleep_minutes")) if "sleep_minutes" in d else (existing["sleep_minutes"] if existing else None)
    vo2max = opt_int(d.get("vo2max")) if "vo2max" in d else (existing["vo2max"] if existing else None)
    cigarettes = opt_int(d.get("cigarettes")) if "cigarettes" in d else (existing["cigarettes"] if existing else None)
    protein_ok = (1 if d.get("protein_ok") else 0) if "protein_ok" in d else (existing["protein_ok"] if existing else 0)
    notes = (d.get("notes") if "notes" in d else (existing["notes"] if existing else "")) or ""
    now_iso = datetime.now(WIB).isoformat()

    db.execute(
        """
        INSERT INTO daily_logs (user_id, log_date, weight_kg, waist_cm, sleep_minutes, vo2max, cigarettes, protein_ok, notes, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(user_id, log_date) DO UPDATE SET
            weight_kg=excluded.weight_kg,
            waist_cm=excluded.waist_cm,
            sleep_minutes=excluded.sleep_minutes,
            vo2max=excluded.vo2max,
            cigarettes=excluded.cigarettes,
            protein_ok=excluded.protein_ok,
            notes=excluded.notes,
            updated_at=excluded.updated_at
        """,
        (uid, log_date, weight_kg, waist_cm, sleep_min, vo2max, cigarettes, protein_ok, notes, now_iso),
    )
    db.commit()
    return jsonify({"ok": True})


@app.route("/api/workouts", methods=["POST"])
@login_required
def api_save_workout():
    uid = session["user_id"]
    d = request.get_json(silent=True) or {}
    log_date = (d.get("log_date") or datetime.now(WIB).strftime("%Y-%m-%d")).strip()
    session_key = (d.get("session_key") or "strength_a").strip()
    completed_sets = json.dumps(d.get("completed_sets") or {})
    weights = json.dumps(d.get("weights") or {})
    notes = (d.get("notes") or "").strip()
    now_iso = datetime.now(WIB).isoformat()

    db = get_db()
    db.execute(
        """
        INSERT INTO workout_logs (user_id, log_date, session_key, completed_sets_json, weights_json, notes, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(user_id, log_date, session_key) DO UPDATE SET
            completed_sets_json=excluded.completed_sets_json,
            weights_json=excluded.weights_json,
            notes=excluded.notes,
            updated_at=excluded.updated_at
        """,
        (uid, log_date, session_key, completed_sets, weights, notes, now_iso),
    )
    db.commit()
    return jsonify({"ok": True})


@app.route("/api/meals", methods=["POST"])
@login_required
def api_add_meal():
    uid = session["user_id"]
    d = request.get_json(silent=True) or {}
    log_date = (d.get("log_date") or datetime.now(WIB).strftime("%Y-%m-%d")).strip()
    meal_name = (d.get("meal_name") or "").strip()
    if not meal_name:
        return jsonify({"error": "Nama makanan wajib diisi."}), 400
    calories = max(0, int(round(float(d.get("calories") or 0))))
    protein_g = max(0.0, round(float(d.get("protein_g") or 0), 1))
    portion = max(0.25, round(float(d.get("portion") or 1.0), 2))
    now_iso = datetime.now(WIB).isoformat()

    db = get_db()
    new_id = db.insert_returning_id(
        """
        INSERT INTO meal_logs (user_id, log_date, meal_name, calories, protein_g, portion, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        """,
        (uid, log_date, meal_name, calories, protein_g, portion, now_iso),
    )

    # Auto-tick daily protein_ok once daily protein reaches >= 100g
    tot_p_row = db.execute(
        "SELECT COALESCE(SUM(protein_g), 0) AS sp FROM meal_logs WHERE user_id = ? AND log_date = ?",
        (uid, log_date),
    ).fetchone()
    if tot_p_row and float(tot_p_row["sp"]) >= 100.0:
        existing = db.execute(
            "SELECT id FROM daily_logs WHERE user_id = ? AND log_date = ?", (uid, log_date)
        ).fetchone()
        if existing:
            db.execute(
                "UPDATE daily_logs SET protein_ok = 1, updated_at = ? WHERE id = ?", (now_iso, existing["id"])
            )
        else:
            db.execute(
                "INSERT INTO daily_logs (user_id, log_date, protein_ok, updated_at) VALUES (?, ?, 1, ?)",
                (uid, log_date, now_iso),
            )
    db.commit()
    return jsonify({"ok": True, "id": new_id})


@app.route("/api/meals/<int:meal_id>", methods=["DELETE"])
@login_required
def api_delete_meal(meal_id):
    uid = session["user_id"]
    db = get_db()
    db.execute("DELETE FROM meal_logs WHERE id = ? AND user_id = ?", (meal_id, uid))
    db.commit()
    return jsonify({"ok": True})


@app.route("/api/activities", methods=["POST"])
@login_required
def api_add_activity():
    uid = session["user_id"]
    d = request.get_json(silent=True) or {}
    log_date = (d.get("log_date") or datetime.now(WIB).strftime("%Y-%m-%d")).strip()
    activity_type = (d.get("activity_type") or "Futsal").strip()
    duration_min = max(5, min(360, int(d.get("duration_min") or 45)))
    intensity = (d.get("intensity") or "Sedang").strip()
    if intensity not in ("Ringan", "Sedang", "Tinggi"):
        intensity = "Sedang"
    notes = (d.get("notes") or "").strip()

    avg_hr = int(d["avg_hr"]) if d.get("avg_hr") not in (None, "") else None
    max_hr = int(d["max_hr"]) if d.get("max_hr") not in (None, "") else None
    start_time_iso = (d.get("start_time_iso") or "").strip() or None

    # Estimate calories if not provided (kcal/min based on ~75kg adult)
    cal_per_min = {"Ringan": 5.0, "Sedang": 7.5, "Tinggi": 10.0}.get(intensity, 7.5)
    if activity_type == "Jalan Cepat":
        cal_per_min *= 0.72
    calories = int(d["calories"]) if d.get("calories") not in (None, "") else int(round(duration_min * cal_per_min))
    now_iso = datetime.now(WIB).isoformat()

    db = get_db()
    new_id = db.insert_returning_id(
        """
        INSERT INTO activity_logs (
            user_id, log_date, activity_type, duration_min, intensity, calories,
            avg_hr, max_hr, start_time_iso, source, notes, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (uid, log_date, activity_type, duration_min, intensity, calories, avg_hr, max_hr, start_time_iso, "Manual", notes, now_iso),
    )
    db.commit()

    strava_status = None
    if d.get("push_strava"):
        u_row = db.execute("SELECT strava_refresh_token FROM users WHERE id = ?", (uid,)).fetchone()
        if u_row and u_row["strava_refresh_token"]:
            act_row = db.execute("SELECT * FROM activity_logs WHERE id = ?", (new_id,)).fetchone()
            try:
                strava_status = push_activity_to_strava(db, uid, act_row, max_polls=3)
            except Exception as exc:
                strava_status = {"ok": False, "error": str(exc)}

    return jsonify({"ok": True, "id": new_id, "calories": calories, "strava": strava_status})


@app.route("/api/activities/upload-image", methods=["POST"])
@login_required
def api_upload_activity_image():
    uid = session["user_id"]
    if "file" not in request.files:
        return jsonify({"error": "File gambar Aolon tidak ditemukan."}), 400
    f = request.files["file"]
    raw_bytes = f.read()
    if not is_image_payload(raw_bytes, f.mimetype or ""):
        return jsonify({"error": "File harus berupa gambar JPG/PNG dari ringkasan Aolon."}), 400

    try:
        parsed_img = parse_aolon_summary_image(raw_bytes)
    except Exception as exc:
        return jsonify({"error": f"Gagal baca gambar Aolon: {exc}"}), 400

    db = get_db()
    u_row = db.execute("SELECT strava_auto_upload, strava_refresh_token FROM users WHERE id = ?", (uid,)).fetchone()
    should_push = bool(u_row and u_row["strava_refresh_token"] and request.form.get("push_strava", "1") != "0")
    res = save_parsed_aolon_image(db, uid, parsed_img, auto_push_strava=should_push, max_polls=3)
    return jsonify({
        "ok": True,
        "parsed": {k: v for k, v in parsed_img.items() if k not in ("hr_series", "ocr_preview")},
        "activity": res["activity"],
        "strava": res["strava"],
    })


@app.route("/api/activities/<int:act_id>/push-strava", methods=["POST"])
@login_required
def api_push_activity_strava(act_id):
    uid = session["user_id"]
    db = get_db()
    row = db.execute("SELECT * FROM activity_logs WHERE id = ? AND user_id = ?", (act_id, uid)).fetchone()
    if not row:
        return jsonify({"error": "Aktivitas tidak ditemukan."}), 404
    try:
        result = push_activity_to_strava(db, uid, row, max_polls=4)
        return jsonify(result)
    except Exception as exc:
        return jsonify({"error": str(exc)}), 400


@app.route("/api/activities/<int:act_id>", methods=["DELETE"])
@login_required
def api_delete_activity(act_id):
    uid = session["user_id"]
    db = get_db()
    db.execute("DELETE FROM activity_logs WHERE id = ? AND user_id = ?", (act_id, uid))
    db.commit()
    return jsonify({"ok": True})


@app.route("/api/export-backup")
@login_required
def api_export_backup():
    uid = session["user_id"]
    db = get_db()
    payload = {
        "exported_at": datetime.now(WIB).isoformat(),
        "runs": [serialize_run_summary(r) for r in db.execute("SELECT * FROM runs WHERE user_id = ? ORDER BY run_date DESC", (uid,)).fetchall()],
        "daily_logs": [dict(r) for r in db.execute("SELECT * FROM daily_logs WHERE user_id = ? ORDER BY log_date DESC", (uid,)).fetchall()],
        "workouts": [dict(r) for r in db.execute("SELECT * FROM workout_logs WHERE user_id = ? ORDER BY log_date DESC", (uid,)).fetchall()],
        "meals": [dict(r) for r in db.execute("SELECT * FROM meal_logs WHERE user_id = ? ORDER BY log_date DESC", (uid,)).fetchall()],
        "activities": [dict(r) for r in db.execute("SELECT * FROM activity_logs WHERE user_id = ? ORDER BY log_date DESC", (uid,)).fetchall()],
    }
    return Response(
        json.dumps(payload, indent=2, ensure_ascii=False),
        mimetype="application/json",
        headers={"Content-Disposition": 'attachment; filename="khaiz_fitness_backup.json"'},
    )


# Always initialize schema & seed on import (so Vercel / Gunicorn bootstrap automatically)
if IS_POSTGRES or not os.environ.get("VERCEL"):
    init_db()
    seed_initial_user_and_data()


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "5050"))
    print(f"Khaiz Fitness Dashboard ({'PostgreSQL' if IS_POSTGRES else 'SQLite'}) running on http://0.0.0.0:{port}")
    app.run(host="0.0.0.0", port=port, debug=False)

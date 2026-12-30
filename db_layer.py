import os
import sqlite3

DATABASE_URL = (os.environ.get("DATABASE_URL") or "").strip()
if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = "postgresql://" + DATABASE_URL[len("postgres://"):]

IS_POSTGRES = DATABASE_URL.startswith("postgresql://")

if IS_POSTGRES:
    import psycopg
    from psycopg.rows import dict_row


class DBWrapper:
    """Thin compatibility wrapper so app.py works seamlessly with both local SQLite and cloud PostgreSQL."""

    def __init__(self, sqlite_path: str):
        self.is_pg = IS_POSTGRES
        if self.is_pg:
            self.conn = psycopg.connect(DATABASE_URL, row_factory=dict_row)
        else:
            self.conn = sqlite3.connect(sqlite_path)
            self.conn.row_factory = sqlite3.Row

    def _adapt_sql(self, sql: str) -> str:
        if not self.is_pg:
            return sql
        return sql.replace("?", "%s")

    def execute(self, sql: str, params=()):
        cur = self.conn.cursor()
        cur.execute(self._adapt_sql(sql), params)
        return cur

    def insert_returning_id(self, sql: str, params=()):
        cur = self.conn.cursor()
        if self.is_pg:
            q = self._adapt_sql(sql).rstrip().rstrip(";") + " RETURNING id"
            cur.execute(q, params)
            row = cur.fetchone()
            return row["id"]
        cur.execute(sql, params)
        return cur.lastrowid

    def commit(self):
        self.conn.commit()

    def close(self):
        self.conn.close()


def init_schema(db: DBWrapper):
    pk = "SERIAL PRIMARY KEY" if db.is_pg else "INTEGER PRIMARY KEY AUTOINCREMENT"
    real_t = "DOUBLE PRECISION" if db.is_pg else "REAL"

    statements = [
        f"""
        CREATE TABLE IF NOT EXISTS users (
            id {pk},
            username TEXT UNIQUE NOT NULL,
            display_name TEXT NOT NULL,
            password_hash TEXT NOT NULL,
            height_cm {real_t} DEFAULT 170,
            target_weight_kg {real_t} DEFAULT 68,
            max_hr INTEGER DEFAULT 195,
            smoke_quota INTEGER DEFAULT 5,
            strava_client_id TEXT DEFAULT '',
            strava_client_secret TEXT DEFAULT '',
            strava_access_token TEXT,
            strava_refresh_token TEXT,
            strava_expires_at INTEGER,
            strava_athlete_name TEXT,
            strava_auto_upload INTEGER DEFAULT 0,
            shortcut_token TEXT,
            created_at TEXT NOT NULL
        )
        """,
        f"""
        CREATE TABLE IF NOT EXISTS runs (
            id {pk},
            user_id INTEGER NOT NULL REFERENCES users(id),
            title TEXT NOT NULL,
            run_date TEXT NOT NULL,
            start_time_iso TEXT,
            source TEXT DEFAULT 'Aolon GPX',
            distance_km {real_t} NOT NULL,
            moving_time_s INTEGER NOT NULL,
            elapsed_time_s INTEGER NOT NULL,
            avg_pace_s INTEGER NOT NULL,
            avg_hr INTEGER,
            max_hr INTEGER,
            avg_cadence INTEGER,
            run_cadence INTEGER,
            run_time_s INTEGER DEFAULT 0,
            walk_time_s INTEGER DEFAULT 0,
            elev_gain_m INTEGER DEFAULT 0,
            calories INTEGER DEFAULT 0,
            splits_json TEXT DEFAULT '[]',
            hr_zones_json TEXT DEFAULT '[]',
            route_points_json TEXT DEFAULT '[]',
            hr_series_json TEXT DEFAULT '[]',
            cad_series_json TEXT DEFAULT '[]',
            ele_series_json TEXT DEFAULT '[]',
            raw_gpx_filename TEXT,
            strava_gpx_xml TEXT,
            strava_activity_id TEXT,
            created_at TEXT NOT NULL
        )
        """,
        f"""
        CREATE TABLE IF NOT EXISTS daily_logs (
            id {pk},
            user_id INTEGER NOT NULL REFERENCES users(id),
            log_date TEXT NOT NULL,
            weight_kg {real_t},
            waist_cm {real_t},
            sleep_minutes INTEGER,
            vo2max INTEGER,
            cigarettes INTEGER,
            protein_ok INTEGER DEFAULT 0,
            notes TEXT DEFAULT '',
            updated_at TEXT NOT NULL,
            UNIQUE(user_id, log_date)
        )
        """,
        f"""
        CREATE TABLE IF NOT EXISTS workout_logs (
            id {pk},
            user_id INTEGER NOT NULL REFERENCES users(id),
            log_date TEXT NOT NULL,
            session_key TEXT NOT NULL,
            completed_sets_json TEXT DEFAULT '{{}}',
            weights_json TEXT DEFAULT '{{}}',
            notes TEXT DEFAULT '',
            updated_at TEXT NOT NULL,
            UNIQUE(user_id, log_date, session_key)
        )
        """,
        f"""
        CREATE TABLE IF NOT EXISTS meal_logs (
            id {pk},
            user_id INTEGER NOT NULL REFERENCES users(id),
            log_date TEXT NOT NULL,
            meal_name TEXT NOT NULL,
            calories INTEGER NOT NULL DEFAULT 0,
            protein_g {real_t} NOT NULL DEFAULT 0,
            portion {real_t} NOT NULL DEFAULT 1.0,
            created_at TEXT NOT NULL
        )
        """,
        f"""
        CREATE TABLE IF NOT EXISTS activity_logs (
            id {pk},
            user_id INTEGER NOT NULL REFERENCES users(id),
            log_date TEXT NOT NULL,
            activity_type TEXT NOT NULL,
            duration_min INTEGER NOT NULL DEFAULT 45,
            intensity TEXT NOT NULL DEFAULT 'Sedang',
            calories INTEGER NOT NULL DEFAULT 0,
            avg_hr INTEGER,
            max_hr INTEGER,
            start_time_iso TEXT,
            source TEXT DEFAULT 'Manual',
            strava_activity_id TEXT,
            notes TEXT DEFAULT '',
            created_at TEXT NOT NULL
        )
        """,
    ]
    for stmt in statements:
        db.execute(stmt)

    # Non-destructive column migrations for both PostgreSQL and SQLite
    if db.is_pg:
        db.execute("ALTER TABLE users ADD COLUMN IF NOT EXISTS shortcut_token TEXT")
        db.execute("ALTER TABLE activity_logs ADD COLUMN IF NOT EXISTS avg_hr INTEGER")
        db.execute("ALTER TABLE activity_logs ADD COLUMN IF NOT EXISTS max_hr INTEGER")
        db.execute("ALTER TABLE activity_logs ADD COLUMN IF NOT EXISTS start_time_iso TEXT")
        db.execute("ALTER TABLE activity_logs ADD COLUMN IF NOT EXISTS source TEXT DEFAULT 'Manual'")
        db.execute("ALTER TABLE activity_logs ADD COLUMN IF NOT EXISTS strava_activity_id TEXT")
    else:
        user_cols = {r[1] for r in db.execute("PRAGMA table_info(users)").fetchall()}
        for col, ddl in [
            ("strava_client_id", "TEXT DEFAULT ''"),
            ("strava_client_secret", "TEXT DEFAULT ''"),
            ("strava_access_token", "TEXT"),
            ("strava_refresh_token", "TEXT"),
            ("strava_expires_at", "INTEGER"),
            ("strava_athlete_name", "TEXT"),
            ("strava_auto_upload", "INTEGER DEFAULT 0"),
            ("shortcut_token", "TEXT"),
        ]:
            if col not in user_cols:
                db.execute(f"ALTER TABLE users ADD COLUMN {col} {ddl}")

        run_cols = {r[1] for r in db.execute("PRAGMA table_info(runs)").fetchall()}
        if "strava_activity_id" not in run_cols:
            db.execute("ALTER TABLE runs ADD COLUMN strava_activity_id TEXT")

        act_cols = {r[1] for r in db.execute("PRAGMA table_info(activity_logs)").fetchall()}
        for col, ddl in [
            ("avg_hr", "INTEGER"),
            ("max_hr", "INTEGER"),
            ("start_time_iso", "TEXT"),
            ("source", "TEXT DEFAULT 'Manual'"),
            ("strava_activity_id", "TEXT"),
        ]:
            if col not in act_cols:
                db.execute(f"ALTER TABLE activity_logs ADD COLUMN {col} {ddl}")

    db.commit()

"""
Aolon Indoor Summary Image OCR + Heart Rate Curve Extractor + Strava Indoor TCX Generator.
Designed for lightweight, zero-heavy-ML execution on Vercel Python Serverless (Pillow + requests).
"""
from __future__ import annotations

import io
import math
import os
import re
from datetime import datetime, timedelta, timezone
from xml.sax.saxutils import escape

import requests
from PIL import Image, ImageEnhance, ImageOps

WIB = timezone(timedelta(hours=7))

IMAGE_SIGNATURES = (
    b"\xff\xd8\xff",       # JPEG
    b"\x89PNG\r\n\x1a\n",  # PNG
    b"GIF87a",
    b"GIF89a",
    b"BM",                 # BMP
)

MONTH_MAP = {
    "januari": 1, "jan": 1, "january": 1,
    "februari": 2, "feb": 2, "february": 2, "pebruari": 2,
    "maret": 3, "mar": 3, "march": 3,
    "april": 4, "apr": 4,
    "mei": 5, "may": 5,
    "juni": 6, "jun": 6, "june": 6,
    "juli": 7, "jul": 7, "july": 7,
    "agustus": 8, "agu": 8, "agt": 8, "aug": 8, "august": 8,
    "september": 9, "sep": 9, "sept": 9,
    "oktober": 10, "okt": 10, "oct": 10, "october": 10,
    "november": 11, "nov": 11, "nopember": 11,
    "desember": 12, "des": 12, "dec": 12, "december": 12,
}

# Map Aolon Indonesian & English workout titles -> (Khaiz Fit activity_type, Strava sport_type, clean display title)
SPORT_RULES = [
    (("futsal",), "Futsal", "Soccer", "Futsal"),
    (("sepak bola", "sepakbola", "soccer", "football"), "Futsal", "Soccer", "Futsal"),
    (("pelatihan terpadu", "latihan terpadu", "integrated", "free training", "pelatihan gratis", "latihan bebas"), "Futsal", "Soccer", "Futsal"),
    (("bulutangkis", "bulu tangkis", "badminton"), "Badminton", "Badminton", "Badminton"),
    (("basket", "basketball"), "Lainnya", "Workout", "Basket"),
    (("tenis meja", "ping pong", "table tennis"), "Lainnya", "TableTennis", "Tenis Meja"),
    (("tenis", "tennis"), "Lainnya", "Tennis", "Tenis"),
    (("bersepeda", "sepeda", "cycling", "spinning", "indoor cycling"), "Bersepeda", "Ride", "Bersepeda"),
    (("jalan", "walking", "walk"), "Jalan Cepat", "Walk", "Jalan Cepat"),
    (("lari dalam", "treadmill", "indoor run"), "Lainnya", "Run", "Lari Indoor"),
    (("lari", "running", "run"), "Lainnya", "Run", "Lari"),
    (("renang", "swimming", "swim"), "Lainnya", "Swim", "Renang"),
    (("kekuatan", "strength", "angkat", "weight", "gym", "fitness", "kebugaran"), "Lainnya", "WeightTraining", "Latihan Kekuatan"),
    (("hiit", "lompat tali", "skipping", "aerobik", "workout"), "Lainnya", "Workout", "Workout"),
]


def is_image_payload(raw_bytes: bytes, content_type: str = "") -> bool:
    if not raw_bytes or len(raw_bytes) < 16:
        return False
    ct = (content_type or "").lower()
    if ct.startswith("image/"):
        return True
    for sig in IMAGE_SIGNATURES:
        if raw_bytes.startswith(sig):
            return True
    if raw_bytes[:4] == b"RIFF" and raw_bytes[8:12] == b"WEBP":
        return True
    return False


def _prepare_ocr_jpeg(im: Image.Image) -> bytes:
    """Crop summary region, invert dark Aolon UI to black-on-white, pad edges, compress under 1MB."""
    w, h = im.size
    ratio = h / max(1, w)

    # Aolon stitched share screenshots are tall vertical strips; summary stats + Heart Max/Avg sit in top ~56%
    if ratio >= 3.6:
        crop_h = int(h * 0.44)
    elif ratio >= 2.2:
        crop_h = int(h * 0.56)
    else:
        crop_h = h

    top = im.crop((0, 0, w, crop_h)).convert("L")

    # Normalize width to ~640-720px so text is razor-sharp while payload stays fast (~50-110KB)
    target_w = 680
    if top.width < 580 or top.width > 860:
        scale = target_w / float(top.width)
        top = top.resize((target_w, max(100, int(top.height * scale))), Image.Resampling.LANCZOS)

    # Detect dark theme (Aolon default dark UI) and invert to crisp black text on white background
    hist = top.histogram()
    total_px = sum(hist) or 1
    mean_luma = sum(i * c for i, c in enumerate(hist)) / total_px
    if mean_luma < 120:
        top = ImageOps.invert(top)
        top = ImageEnhance.Contrast(top).enhance(1.65)
    else:
        top = ImageEnhance.Contrast(top).enhance(1.25)

    # White margin helps OCR engines read top/bottom edge rows reliably
    padded = ImageOps.expand(top, border=32, fill=255)

    buf = io.BytesIO()
    padded.save(buf, format="JPEG", quality=88, optimize=True)
    return buf.getvalue()


def _extract_raw_hr_curve(im: Image.Image, num_samples: int = 120) -> list[float]:
    """
    Trace the vivid pink/crimson heart-rate line in an Aolon summary screenshot using pure Pillow.
    Returns normalized values in [0.0, 1.0] or [] if no chart is confidently detected.
    """
    rgb = im.convert("RGB")
    w, h = rgb.size
    ratio = h / max(1, w)
    if ratio < 1.8:
        return []

    # Resize down for super-fast pure-Python pixel scanning (~30ms)
    scan_w = min(w, 360)
    scale = scan_w / float(w)
    scan_h = max(100, int(h * scale))
    if scan_w != w:
        rgb = rgb.resize((scan_w, scan_h), Image.Resampling.BILINEAR)
    w, h = rgb.size
    px = rgb.load()

    # The Heart Rate graph on indoor Aolon share cards lives roughly in 48%..72% height
    # (on long outdoor running cards with map it lives around 30%..48% height)
    y_lo = int(h * (0.28 if ratio >= 3.6 else 0.48))
    y_hi = int(h * (0.50 if ratio >= 3.6 else 0.72))
    x_lo = int(w * 0.16)
    x_hi = int(w * 0.92)

    # Detect vivid HR stroke rows (bright magenta/red line, not faint gradient fill)
    row_hits = []
    for y in range(y_lo, y_hi):
        hits = 0
        for x in range(x_lo, x_hi):
            r, g, b = px[x, y]
            if r >= 175 and (r - g) >= 85 and r >= b + 20:
                hits += 1
        if hits >= 2:
            row_hits.append(y)

    if len(row_hits) < 12:
        return []

    cy_top = min(row_hits)
    cy_bot = max(row_hits)
    span = cy_bot - cy_top
    if span < 20:
        return []

    cols = []
    for x in range(x_lo, x_hi):
        top_y = None
        for y in range(cy_top, cy_bot + 1):
            r, g, b = px[x, y]
            if r >= 170 and (r - g) >= 80 and r >= b + 15:
                top_y = y
                break
        if top_y is not None:
            cols.append(1.0 - (top_y - cy_top) / float(span))

    if len(cols) < 30:
        return []

    # Resample to num_samples smoothly
    out = []
    n = len(cols)
    for i in range(num_samples):
        pos = i * (n - 1) / max(1, num_samples - 1)
        idx = int(pos)
        frac = pos - idx
        if idx + 1 < n:
            val = cols[idx] * (1.0 - frac) + cols[idx + 1] * frac
        else:
            val = cols[idx]
        out.append(max(0.0, min(1.0, val)))
    return out


def _calibrate_hr_series(raw_curve: list[float], avg_hr: int, max_hr: int, count: int = 120) -> list[int]:
    """
    Scale a normalized [0..1] HR shape (or realistic synthetic fallback) so that its
    arithmetic mean closely matches avg_hr and its peak hits max_hr.
    """
    avg_hr = max(60, min(205, int(avg_hr)))
    max_hr = max(avg_hr, min(220, int(max_hr)))

    if not raw_curve or len(raw_curve) < 10:
        # Realistic indoor sports interval wave (warmup -> high bursts -> cool-down)
        raw_curve = []
        for i in range(count):
            t = i / max(1, count - 1)
            base = 0.45 + 0.30 * math.sin(t * math.pi * 5.0) + 0.25 * math.sin(t * math.pi * 1.4)
            if t < 0.08:
                base *= (0.4 + 0.6 * (t / 0.08))
            raw_curve.append(max(0.0, min(1.0, base)))

    c_min = min(raw_curve)
    c_max = max(raw_curve)
    c_span = max(1e-6, c_max - c_min)
    norm = [(v - c_min) / c_span for v in raw_curve]

    # Pick plausible min_hr below avg_hr
    min_hr = max(62, min(avg_hr - 8, int(round(avg_hr - max(18, (max_hr - avg_hr) * 0.65)))))
    if max_hr <= min_hr:
        return [avg_hr] * len(norm)

    # Binary search gamma exponent so mean(min_hr + (max_hr - min_hr) * v^gamma) == avg_hr
    target_norm = (avg_hr - min_hr) / float(max_hr - min_hr)
    target_norm = max(0.08, min(0.92, target_norm))

    lo, hi = 0.15, 6.0
    for _ in range(28):
        mid = (lo + hi) * 0.5
        m = sum((v ** mid) for v in norm) / len(norm)
        if m > target_norm:
            lo = mid
        else:
            hi = mid
    gamma = (lo + hi) * 0.5

    series = [int(round(min_hr + (max_hr - min_hr) * (v ** gamma))) for v in norm]
    # Guarantee peak equals max_hr
    if series:
        peak_i = max(range(len(series)), key=lambda idx: series[idx])
        series[peak_i] = max_hr
    return series


def _call_ocr_space(jpeg_bytes: bytes, api_key: str = "") -> str:
    key = (api_key or os.environ.get("OCR_SPACE_API_KEY") or "helloworld").strip()
    url = "https://api.ocr.space/parse/image"

    last_err = None
    for engine in ("2", "1"):
        try:
            resp = requests.post(
                url,
                data={
                    "apikey": key,
                    "language": "eng",
                    "OCREngine": engine,
                    "isTable": "true",
                    "scale": "true",
                },
                files={"file": ("aolon_summary.jpg", jpeg_bytes, "image/jpeg")},
                timeout=16,
            )
            if not resp.ok:
                last_err = f"HTTP {resp.status_code}"
                continue
            data = resp.json()
            if data.get("IsErroredOnProcessing"):
                err_m = data.get("ErrorMessage")
                last_err = ", ".join(err_m) if isinstance(err_m, list) else str(err_m)
                continue
            parsed_list = data.get("ParsedResults") or []
            text = "\n".join((p.get("ParsedText") or "") for p in parsed_list).strip()
            if text and len(text) >= 12:
                return text
        except Exception as exc:
            last_err = str(exc)

    raise RuntimeError(f"OCR gagal membaca gambar Aolon ({last_err or 'timeout'}). Coba lagi atau pakai form + Non-GPS.")


def _classify_sport(raw_title: str) -> tuple[str, str, str]:
    low = (raw_title or "").lower().strip()
    for keywords, act_type, strava_sport, clean_title in SPORT_RULES:
        for kw in keywords:
            if kw in low:
                return act_type, strava_sport, clean_title
    # Default safe mapping for indoor Aolon cards
    return "Futsal", "Soccer", (raw_title.strip() if raw_title.strip() else "Futsal")


def parse_aolon_ocr_text(ocr_text: str) -> dict:
    """Parse Aolon Indonesian/English workout summary text extracted by OCR."""
    lines = [ln.strip() for ln in (ocr_text or "").splitlines() if ln.strip()]
    flat = "\n".join(lines)

    # 1. Extract Title (usually first clean text line before duration/email)
    raw_title = ""
    for ln in lines[:4]:
        first_cell = ln.split("\t")[0].strip()
        if not first_cell or "@" in first_cell:
            continue
        if re.match(r"^\d{1,2}:\d{2}(:\d{2})?$", first_cell):
            continue
        if re.search(r"^\d+[.,]\d+\s*km", first_cell, re.IGNORECASE):
            continue
        raw_title = first_cell
        break

    activity_type, strava_sport, clean_title = _classify_sport(raw_title)

    # 2. Extract Duration (HH:MM:SS)
    duration_s = None
    m_dur = re.search(r"\b(\d{1,2})\s*:\s*(\d{2})\s*:\s*(\d{2})\b", flat)
    if m_dur:
        hh, mm, ss = int(m_dur.group(1)), int(m_dur.group(2)), int(m_dur.group(3))
        duration_s = hh * 3600 + mm * 60 + ss
    else:
        # Fallback MM:SS (only if explicitly near Durasi / Duration)
        m_dur2 = re.search(r"(?:durasi|duration)[^\d]{0,15}(\d{1,2})\s*:\s*(\d{2})\b", flat, re.IGNORECASE)
        if m_dur2:
            duration_s = int(m_dur2.group(1)) * 60 + int(m_dur2.group(2))

    if not duration_s or duration_s < 60:
        raise ValueError("Durasi olahraga (format JJ:MM:DD) tidak terbaca dari gambar.")

    duration_min = max(1, int(round(duration_s / 60.0)))

    # 3. Extract Date & Start Time (WIB)
    now_wib = datetime.now(WIB)
    log_date = now_wib.strftime("%Y-%m-%d")
    start_hour, start_min = now_wib.hour, now_wib.minute

    m_date_word = re.search(r"\b(\d{1,2})\s+([A-Za-z]+)\s+(20\d{2})\b", flat)
    if m_date_word:
        day = int(m_date_word.group(1))
        mon_name = m_date_word.group(2).lower()
        year = int(m_date_word.group(3))
        mon = MONTH_MAP.get(mon_name)
        if mon and 1 <= day <= 31:
            try:
                log_date = datetime(year, mon, day).strftime("%Y-%m-%d")
            except ValueError:
                pass
    else:
        m_iso = re.search(r"\b(20\d{2})[-/](\d{1,2})[-/](\d{1,2})\b", flat)
        if m_iso:
            try:
                log_date = datetime(int(m_iso.group(1)), int(m_iso.group(2)), int(m_iso.group(3))).strftime("%Y-%m-%d")
            except ValueError:
                pass

    m_time = re.search(r"(?:pukul|jam|at)\s*(\d{1,2})[.:](\d{2})\b", flat, re.IGNORECASE)
    if m_time:
        hh, mm = int(m_time.group(1)), int(m_time.group(2))
        if 0 <= hh <= 23 and 0 <= mm <= 59:
            start_hour, start_min = hh, mm

    y_i, m_i, d_i = [int(x) for x in log_date.split("-")]
    start_dt_wib = datetime(y_i, m_i, d_i, start_hour, start_min, 0, tzinfo=WIB)
    start_dt_utc = start_dt_wib.astimezone(timezone.utc)
    start_time_iso = start_dt_utc.strftime("%Y-%m-%dT%H:%M:%SZ")

    # 4. Extract Calories ("Panas ... 443" or "Kalori ... 443" or "Calories ... 443")
    calories = None
    for pat in (
        r"(?:panas|kalori|calories|kcal)[^\d\n]{0,35}(?:\n[^\d]{0,12})?(\d{2,4})\b",
        r"\b(\d{2,4})\s*(?:kkal|kcal|cal|किलोकालोरी)",
    ):
        m_cal = re.search(pat, flat, re.IGNORECASE)
        if m_cal:
            val = int(m_cal.group(1))
            if 20 <= val <= 4500:
                calories = val
                break

    # 5. Extract Avg HR & Max HR
    avg_hr = None
    max_hr = None

    # Best pattern: Heart section table ("Tertinggi   Rata-rata\n177   120")
    m_hr_pair = re.search(
        r"(?:tertinggi|highest|max)[^\d]{0,40}(?:rata-rata|average|avg)[^\d]{0,20}(\d{2,3})[^\d]{1,15}(\d{2,3})",
        flat,
        re.IGNORECASE,
    )
    if m_hr_pair:
        a, b = int(m_hr_pair.group(1)), int(m_hr_pair.group(2))
        if 50 <= a <= 230 and 45 <= b <= 220:
            max_hr = max(a, b)
            avg_hr = min(a, b)

    if avg_hr is None:
        m_bpm = re.search(r"\b(\d{2,3})\s*bpm\b", flat, re.IGNORECASE)
        if m_bpm:
            v = int(m_bpm.group(1))
            if 45 <= v <= 220:
                avg_hr = v

    if max_hr is None:
        m_max = re.search(r"(?:tertinggi|highest|max\s*hr)[^\d]{0,25}(\d{2,3})\b", flat, re.IGNORECASE)
        if m_max:
            v = int(m_max.group(1))
            if 60 <= v <= 230:
                max_hr = v

    if avg_hr and max_hr and max_hr < avg_hr:
        avg_hr, max_hr = max_hr, avg_hr
    if avg_hr and not max_hr:
        max_hr = min(200, avg_hr + 28)
    if max_hr and not avg_hr:
        avg_hr = max(95, max_hr - 25)

    # 6. Estimate calories only if OCR missed it
    if calories is None:
        if avg_hr:
            kcal_per_min = max(4.0, min(12.5, (avg_hr - 60) * 0.115))
            calories = int(round(duration_min * kcal_per_min))
        else:
            calories = int(round(duration_min * 6.8))

    # 7. Classify intensity for Khaiz Fit recovery radar
    if (avg_hr and avg_hr >= 145) or (avg_hr and avg_hr >= 132 and max_hr and max_hr >= 175):
        intensity = "Tinggi"
    elif (avg_hr and avg_hr >= 112) or calories >= 300:
        intensity = "Sedang"
    else:
        intensity = "Ringan"

    return {
        "raw_title": raw_title or clean_title,
        "title": clean_title,
        "activity_type": activity_type,
        "strava_sport_type": strava_sport,
        "log_date": log_date,
        "start_time_iso": start_time_iso,
        "start_time_wib": start_dt_wib.strftime("%Y-%m-%d %H:%M"),
        "duration_s": duration_s,
        "duration_min": duration_min,
        "calories": calories,
        "avg_hr": avg_hr,
        "max_hr": max_hr,
        "intensity": intensity,
        "ocr_preview": flat[:400],
    }


def parse_aolon_summary_image(raw_bytes: bytes, ocr_api_key: str = "") -> dict:
    """End-to-end Aolon indoor summary image parser: Pillow preprocess + OCR + HR curve trace."""
    im = Image.open(io.BytesIO(raw_bytes))
    im = ImageOps.exif_transpose(im)

    ocr_jpeg = _prepare_ocr_jpeg(im)
    ocr_text = _call_ocr_space(ocr_jpeg, api_key=ocr_api_key)
    parsed = parse_aolon_ocr_text(ocr_text)

    # Extract actual HR curve from chart if HR metrics exist
    if parsed.get("avg_hr") and parsed.get("max_hr"):
        raw_curve = _extract_raw_hr_curve(im, num_samples=120)
        parsed["hr_series"] = _calibrate_hr_series(
            raw_curve, parsed["avg_hr"], parsed["max_hr"], count=120
        )
        parsed["hr_curve_extracted"] = bool(raw_curve)
    else:
        parsed["hr_series"] = []
        parsed["hr_curve_extracted"] = False

    return parsed


def build_indoor_tcx_xml(
    title: str,
    start_time_iso: str,
    duration_s: int,
    calories: int,
    avg_hr: int | None = None,
    max_hr: int | None = None,
    hr_series: list[int] | None = None,
    strava_sport_type: str = "Soccer",
) -> str:
    """
    Build a valid Garmin TrainingCenterDatabase v2 (.tcx) file for an indoor/non-GPS workout
    with Calories + HeartRateBpm trackpoints so Strava displays full HR & Calorie metrics.
    """
    start_dt = datetime.strptime(start_time_iso, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc)
    duration_s = max(60, int(duration_s))
    calories = max(1, int(calories or 1))

    tcx_sport = "Running" if strava_sport_type == "Run" else ("Biking" if strava_sport_type == "Ride" else "Other")

    # Build trackpoints (every ~20-40s, capped around 120 points for lightweight fast Strava upload)
    if hr_series and len(hr_series) >= 4:
        pts_hr = [max(45, min(225, int(v))) for v in hr_series]
    elif avg_hr:
        pts_hr = _calibrate_hr_series([], avg_hr, max_hr or min(200, avg_hr + 25), count=90)
    else:
        pts_hr = []

    n_pts = len(pts_hr) if pts_hr else max(6, min(60, duration_s // 60))
    tp_lines = []
    for i in range(n_pts):
        offset_s = int(round(duration_s * (i / max(1, n_pts - 1))))
        t_str = (start_dt + timedelta(seconds=offset_s)).strftime("%Y-%m-%dT%H:%M:%SZ")
        if pts_hr:
            tp_lines.append(
                f"          <Trackpoint>\n"
                f"            <Time>{t_str}</Time>\n"
                f"            <HeartRateBpm xsi:type=\"HeartRateInBeatsPerMinute_t\">\n"
                f"              <Value>{pts_hr[i]}</Value>\n"
                f"            </HeartRateBpm>\n"
                f"          </Trackpoint>"
            )
        else:
            tp_lines.append(
                f"          <Trackpoint>\n"
                f"            <Time>{t_str}</Time>\n"
                f"          </Trackpoint>"
            )

    hr_summary_xml = ""
    if avg_hr:
        eff_max = max(int(avg_hr), int(max_hr or avg_hr))
        hr_summary_xml = (
            f"        <AverageHeartRateBpm xsi:type=\"HeartRateInBeatsPerMinute_t\">\n"
            f"          <Value>{int(avg_hr)}</Value>\n"
            f"        </AverageHeartRateBpm>\n"
            f"        <MaximumHeartRateBpm xsi:type=\"HeartRateInBeatsPerMinute_t\">\n"
            f"          <Value>{eff_max}</Value>\n"
            f"        </MaximumHeartRateBpm>\n"
        )

    notes_esc = escape(f"{title} · Recorded with Aolon Navi R5 · Synced via Khaiz Fit")
    track_xml = "\n".join(tp_lines)

    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<TrainingCenterDatabase\n'
        '  xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2"\n'
        '  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"\n'
        '  xsi:schemaLocation="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2 '
        'http://www.garmin.com/xmlschemas/TrainingCenterDatabasev2.xsd">\n'
        '  <Activities>\n'
        f'    <Activity Sport="{tcx_sport}">\n'
        f'      <Id>{start_time_iso}</Id>\n'
        f'      <Lap StartTime="{start_time_iso}">\n'
        f'        <TotalTimeSeconds>{duration_s:.1f}</TotalTimeSeconds>\n'
        '        <DistanceMeters>0.0</DistanceMeters>\n'
        f'        <Calories>{calories}</Calories>\n'
        f'{hr_summary_xml}'
        '        <Intensity>Active</Intensity>\n'
        '        <TriggerMethod>Manual</TriggerMethod>\n'
        '        <Track>\n'
        f'{track_xml}\n'
        '        </Track>\n'
        '      </Lap>\n'
        f'      <Notes>{notes_esc}</Notes>\n'
        '      <Creator xsi:type="Device_t">\n'
        '        <Name>Aolon Navi R5</Name>\n'
        '        <UnitId>0</UnitId>\n'
        '        <ProductID>0</ProductID>\n'
        '      </Creator>\n'
        '    </Activity>\n'
        '  </Activities>\n'
        '</TrainingCenterDatabase>\n'
    )

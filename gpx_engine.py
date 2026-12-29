import math
import re
import xml.etree.ElementTree as ET
from datetime import datetime, timezone, timedelta

WIB = timezone(timedelta(hours=7))


def haversine_m(lat1, lon1, lat2, lon2):
    R = 6371000.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2.0) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2.0) ** 2
    return 2.0 * R * math.asin(min(1.0, math.sqrt(a)))


def sanitize_gpx_xml(raw_text: str) -> str:
    """Fix non-standard Aolon GPX headers (e.g. xml version='1.1') before ElementTree parsing."""
    text = raw_text.lstrip("\ufeff").strip()
    text = re.sub(r'<\?xml\s+version=["\']1\.1["\']', '<?xml version="1.0"', text, count=1)
    return text


def downsample(arr, max_points=160):
    if len(arr) <= max_points:
        return arr
    step = (len(arr) - 1) / (max_points - 1)
    return [arr[int(round(i * step))] for i in range(max_points)]


def parse_and_convert_gpx(raw_text: str, filename: str = "run.gpx", max_hr_ref: int = 195):
    """
    Parse raw Aolon GPX (or standard Garmin/Strava GPX), compute rich running analytics,
    and generate a 100% Strava-compatible GPX 1.1 (XML 1.0 + Garmin TrackPointExtension v1).
    """
    cleaned = sanitize_gpx_xml(raw_text)
    root = ET.fromstring(cleaned)

    # Extract optional name & declared metadata
    trk_name = None
    for elem in root.iter():
        tag = elem.tag.split("}")[-1]
        if tag == "name" and elem.text and elem.text.strip():
            trk_name = elem.text.strip()
            break

    raw_pts = []
    last_hr = None
    seen_times = set()
    cad_tag_is_garmin = False

    for trkpt in root.iter():
        if trkpt.tag.endswith("trkpt"):
            lat = float(trkpt.attrib["lat"])
            lon = float(trkpt.attrib["lon"])
            ele = t_str = hr = cad = None
            for ch in trkpt.iter():
                tag = ch.tag.split("}")[-1]
                if tag == "ele" and ch.text:
                    ele = float(ch.text.strip())
                elif tag == "time" and ch.text:
                    t_str = ch.text.strip()
                elif tag in ("heartrate", "hr") and ch.text:
                    try:
                        val = int(round(float(ch.text.strip())))
                        if 35 <= val <= 230:
                            hr = val
                    except ValueError:
                        pass
                elif tag in ("cadence", "cad") and ch.text:
                    try:
                        val = int(round(float(ch.text.strip())))
                        if val >= 0:
                            cad = val
                            if tag == "cad" or "TrackPointExtension" in ch.tag or "gpxtpx" in ch.tag:
                                cad_tag_is_garmin = True
                    except ValueError:
                        pass

            if hr is not None:
                last_hr = hr
            if t_str is not None:
                if t_str in seen_times:
                    continue
                seen_times.add(t_str)
            try:
                t_dt = datetime.fromisoformat(t_str.replace("Z", "+00:00")) if t_str else None
            except Exception:
                t_dt = None

            raw_pts.append({
                "lat": lat,
                "lon": lon,
                "ele": ele,
                "time_str": t_str,
                "dt": t_dt,
                "hr": hr if hr is not None else last_hr,
                "cad": cad,
            })

    if len(raw_pts) < 2:
        raise ValueError("File GPX tidak memiliki titik GPS yang cukup (minimal 2 trackpoints).")

    # Normalize cadence to full steps-per-minute (spm)
    # Garmin/Strava stores half-spm (cycles/min ~60-95), whereas Aolon stores full spm (~90-190).
    nonzero_cads = [p["cad"] for p in raw_pts if p["cad"] is not None and p["cad"] > 0]
    if nonzero_cads:
        p90_cad = sorted(nonzero_cads)[int(0.9 * (len(nonzero_cads) - 1))]
        if cad_tag_is_garmin or p90_cad <= 115:
            for p in raw_pts:
                if p["cad"] is not None:
                    p["cad_spm"] = p["cad"] * 2
        else:
            for p in raw_pts:
                p["cad_spm"] = p["cad"]
    else:
        for p in raw_pts:
            p["cad_spm"] = None

    # Compute distances, moving time, elevation gain, splits per km
    total_dist_m = 0.0
    moving_time_s = 0.0
    elev_gain_m = 0.0
    splits = []
    km_target = 1000.0
    km_start_idx = 0
    km_start_t = raw_pts[0]["dt"]

    # Smooth elevation slightly (moving window of 5) for realistic elevation gain (removes GPS jitter)
    eles_raw = [p["ele"] for p in raw_pts]
    smoothed_ele = []
    for i in range(len(eles_raw)):
        vals = [eles_raw[j] for j in range(max(0, i - 4), min(len(eles_raw), i + 5)) if eles_raw[j] is not None]
        smoothed_ele.append(sum(vals) / len(vals) if vals else None)

    cum_dists = [0.0]
    step_dists = [0.0]
    step_dts = [0.0]
    km_pause_s = 0.0
    for i in range(1, len(raw_pts)):
        p_prev, p_cur = raw_pts[i - 1], raw_pts[i]
        d = haversine_m(p_prev["lat"], p_prev["lon"], p_cur["lat"], p_cur["lon"])
        dt = (p_cur["dt"] - p_prev["dt"]).total_seconds() if (p_cur["dt"] and p_prev["dt"]) else 1.0
        if dt <= 0:
            dt = 1.0
        is_pause_gap = dt > 15.0
        # Filter GPS teleport glitches (> 12 m/s) and pause jump gaps
        valid_d = d if (not is_pause_gap and (d / dt <= 12.0)) else 0.0
        total_dist_m += valid_d
        cum_dists.append(total_dist_m)
        step_dists.append(valid_d)
        step_dts.append(0.0 if is_pause_gap else dt)
        if is_pause_gap:
            km_pause_s += dt

        # Rolling 6-second window calibrated to Strava Run moving threshold (~0.80 m/s)
        # Automatically discards watch pause gaps (>15s) and standing/very slow stops
        w_start = max(1, i - 5)
        w_dist = sum(step_dists[w_start:i + 1])
        w_dt = sum(step_dts[w_start:i + 1])
        if not is_pause_gap and w_dt > 0 and (w_dist / w_dt) >= 0.80:
            moving_time_s += dt

        if smoothed_ele[i] is not None and smoothed_ele[i - 1] is not None:
            de = smoothed_ele[i] - smoothed_ele[i - 1]
            if de > 0.15:
                elev_gain_m += de

        if total_dist_m >= km_target:
            seg = raw_pts[km_start_idx:i + 1]
            raw_seg_dt = (p_cur["dt"] - km_start_t).total_seconds() if (p_cur["dt"] and km_start_t) else len(seg)
            seg_dt = max(1.0, raw_seg_dt - km_pause_s)
            seg_hrs = [x["hr"] for x in seg if x["hr"] is not None]
            seg_cads = [x["cad_spm"] for x in seg if x["cad_spm"] is not None and x["cad_spm"] > 0]
            e_start = smoothed_ele[km_start_idx]
            e_end = smoothed_ele[i]
            e_net = round((e_end - e_start), 1) if (e_start is not None and e_end is not None) else 0.0
            splits.append({
                "km": int(km_target // 1000),
                "pace_s": int(round(seg_dt)),
                "hr_avg": round(sum(seg_hrs) / len(seg_hrs), 1) if seg_hrs else None,
                "hr_max": max(seg_hrs) if seg_hrs else None,
                "cad_avg": int(round(sum(seg_cads) / len(seg_cads))) if seg_cads else None,
                "elev_net": e_net,
            })
            km_target += 1000.0
            km_start_idx = i
            km_start_t = p_cur["dt"]
            km_pause_s = 0.0

    # Elapsed time
    if raw_pts[0]["dt"] and raw_pts[-1]["dt"]:
        elapsed_time_s = int(round((raw_pts[-1]["dt"] - raw_pts[0]["dt"]).total_seconds()))
    else:
        elapsed_time_s = len(raw_pts)
    moving_time_s = int(round(moving_time_s)) if moving_time_s > 0 else elapsed_time_s

    dist_km = round(total_dist_m / 1000.0, 2)
    avg_pace_s = int(round(moving_time_s / dist_km)) if dist_km > 0.05 else 0

    # HR analytics & Strava-aligned 5 zones (based on max_hr_ref)
    all_hrs = [p["hr"] for p in raw_pts if p["hr"] is not None]
    avg_hr = int(round(sum(all_hrs) / len(all_hrs))) if all_hrs else None
    max_hr = max(all_hrs) if all_hrs else None

    z_bounds = [
        ("Z1", "Recovery", 0, int(round(max_hr_ref * 0.64))),
        ("Z2", "Endurance", int(round(max_hr_ref * 0.64)) + 1, int(round(max_hr_ref * 0.79))),
        ("Z3", "Tempo", int(round(max_hr_ref * 0.79)) + 1, int(round(max_hr_ref * 0.87))),
        ("Z4", "Threshold", int(round(max_hr_ref * 0.87)) + 1, int(round(max_hr_ref * 0.95))),
        ("Z5", "Peak", int(round(max_hr_ref * 0.95)) + 1, 300),
    ]
    z_counts = {z[0]: 0 for z in z_bounds}
    for h in all_hrs:
        for code, _, lo, hi in z_bounds:
            if lo <= h <= hi:
                z_counts[code] += 1
                break
    total_hr_pts = len(all_hrs) or 1
    hr_zones = [
        {
            "zone": code,
            "label": label,
            "min": lo,
            "max": hi if hi < 300 else None,
            "seconds": z_counts[code],
            "pct": round(100.0 * z_counts[code] / total_hr_pts, 1),
        }
        for code, label, lo, hi in z_bounds
    ]

    # Cadence & Run vs Walk breakdown
    all_cads = [p["cad_spm"] for p in raw_pts if p["cad_spm"] is not None and p["cad_spm"] > 0]
    avg_cadence = int(round(sum(all_cads) / len(all_cads))) if all_cads else None
    run_cads = [c for c in all_cads if c >= 140]
    walk_cads = [c for c in all_cads if c < 140]
    run_cadence = int(round(sum(run_cads) / len(run_cads))) if run_cads else avg_cadence
    run_time_s = len(run_cads)
    walk_time_s = len(walk_cads)

    # Local date & title
    start_dt = raw_pts[0]["dt"]
    if start_dt:
        local_dt = start_dt.astimezone(WIB)
        run_date = local_dt.strftime("%Y-%m-%d")
        start_time_iso = start_dt.strftime("%Y-%m-%dT%H:%M:%SZ")
        default_title = f"Lari {dist_km:.2f}K ({local_dt.strftime('%d %b %Y')})"
    else:
        run_date = datetime.now(WIB).strftime("%Y-%m-%d")
        start_time_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
        default_title = f"Lari {dist_km:.2f}K"

    title = trk_name if (trk_name and trk_name.lower() not in ("lari luar ruangan", "outdoor run", "run")) else default_title

    # Estimate calories (~1.03 kcal * weight_kg * km, fallback 75kg)
    calories = int(round(75.0 * dist_km * 1.03))

    # Downsampled visualization series
    route_points = downsample([[round(p["lat"], 6), round(p["lon"], 6)] for p in raw_pts], 180)
    hr_series = downsample(
        [{"d": round(cum_dists[i] / 1000.0, 2), "v": raw_pts[i]["hr"]} for i in range(len(raw_pts)) if raw_pts[i]["hr"] is not None],
        120,
    )
    cad_series = downsample(
        [{"d": round(cum_dists[i] / 1000.0, 2), "v": raw_pts[i]["cad_spm"]} for i in range(len(raw_pts)) if raw_pts[i]["cad_spm"] is not None],
        120,
    )
    ele_series = downsample(
        [{"d": round(cum_dists[i] / 1000.0, 2), "v": round(smoothed_ele[i], 1)} for i in range(len(raw_pts)) if smoothed_ele[i] is not None],
        120,
    )

    # Generate 100% Strava-Ready GPX 1.1 XML (XML 1.0 + Garmin TrackPointExtension v1)
    xml_lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<gpx version="1.1" creator="Aolon Navi R5 (Strava-Ready)" xmlns="http://www.topografix.com/GPX/1/1" xmlns:gpxtpx="http://www.garmin.com/xmlschemas/TrackPointExtension/v1" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.topografix.com/GPX/1/1 http://www.topografix.com/GPX/1/1/gpx.xsd http://www.garmin.com/xmlschemas/TrackPointExtension/v1 http://www.garmin.com/xmlschemas/TrackPointExtensionv1.xsd">',
        f'  <metadata><time>{start_time_iso}</time></metadata>',
        '  <trk>',
        f'    <name>{title}</name>',
        '    <type>running</type>',
        '    <trkseg>',
    ]
    for p in raw_pts:
        xml_lines.append(f'      <trkpt lat="{p["lat"]:.6f}" lon="{p["lon"]:.6f}">')
        if p["ele"] is not None:
            xml_lines.append(f'        <ele>{p["ele"]:.1f}</ele>')
        if p["time_str"]:
            xml_lines.append(f'        <time>{p["time_str"]}</time>')
        if p["hr"] is not None or p["cad_spm"] is not None:
            xml_lines.append('        <extensions><gpxtpx:TrackPointExtension>')
            if p["hr"] is not None:
                xml_lines.append(f'          <gpxtpx:hr>{p["hr"]}</gpxtpx:hr>')
            if p["cad_spm"] is not None:
                xml_lines.append(f'          <gpxtpx:cad>{int(round(p["cad_spm"] / 2.0))}</gpxtpx:cad>')
            xml_lines.append('        </gpxtpx:TrackPointExtension></extensions>')
        xml_lines.append('      </trkpt>')
    xml_lines.extend(['    </trkseg>', '  </trk>', '</gpx>'])
    strava_gpx_xml = "\n".join(xml_lines)

    return {
        "title": title,
        "run_date": run_date,
        "start_time_iso": start_time_iso,
        "source": "Aolon GPX",
        "distance_km": dist_km,
        "moving_time_s": moving_time_s,
        "elapsed_time_s": elapsed_time_s,
        "avg_pace_s": avg_pace_s,
        "avg_hr": avg_hr,
        "max_hr": max_hr,
        "avg_cadence": avg_cadence,
        "run_cadence": run_cadence,
        "run_time_s": run_time_s,
        "walk_time_s": walk_time_s,
        "elev_gain_m": int(round(elev_gain_m)),
        "calories": calories,
        "splits": splits,
        "hr_zones": hr_zones,
        "route_points": route_points,
        "hr_series": hr_series,
        "cad_series": cad_series,
        "ele_series": ele_series,
        "raw_gpx_filename": filename,
        "strava_gpx_xml": strava_gpx_xml,
    }

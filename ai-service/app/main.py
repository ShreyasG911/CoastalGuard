import math
import os
import re
import threading
import time
import unicodedata
from datetime import datetime, timedelta, timezone

import requests
import tweepy
import pika
import json
from dotenv import load_dotenv
from flask import Flask, jsonify, request
from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer

load_dotenv()

app = Flask(__name__)
analyzer = SentimentIntensityAnalyzer()

SEARCH_WINDOW_HOURS = 24
SEARCH_RADIUS_KM = 25.0
MAX_SEARCH_PAGES = 3
EARTH_RADIUS_KM = 6371.0088

# Reverse-geocoding cache and lock keep external requests low-volume.
_GEOCODE_CACHE = {}
_GEOCODE_LOCK = threading.Lock()
_LAST_GEOCODE_REQUEST_AT = 0.0

HAZARD_SEARCH_TERMS = {
    "Tsunami": '"tsunami" OR "tsunami warning"',
    "Storm Surge": '"storm surge" OR "coastal surge"',
    "Oil Spill": '"oil spill" OR "oil slick"',
    "Cyclone": '"cyclone" OR "tropical storm" OR "hurricane"',
    "Flooding": '"coastal flooding" OR "flash flood" OR "flood warning"',
    "Rip Currents and Dangerous Waves": '"rip current" OR "dangerous waves" OR "high waves"',
    "Harmful Algal Bloom": '"harmful algal bloom" OR "red tide"',
    "Maritime Accident": '"ship accident" OR "boat accident" OR "vessel collision"',
    "Coastal Erosion": '"coastal erosion" OR "shoreline erosion"',
    "Lightning and Marine Weather": '"lightning at sea" OR "marine warning" OR "rough seas"',
    "Unusual Marine Conditions": '"unusual waves" OR "unusual sea conditions" OR "abnormal tide"',
}


def build_x_client():
    bearer_token = os.getenv("X_BEARER_TOKEN")
    if not bearer_token:
        return None
    return tweepy.Client(bearer_token=bearer_token, wait_on_rate_limit=False)


def as_dict(value):
    if isinstance(value, dict):
        return value
    data = getattr(value, "data", None)
    return data if isinstance(data, dict) else {}


def normalize_text(value):
    value = unicodedata.normalize("NFKD", str(value or ""))
    value = "".join(ch for ch in value if not unicodedata.combining(ch))
    return re.sub(r"\s+", " ", value).strip().casefold()


def haversine_km(lat1, lon1, lat2, lon2):
    """Great-circle distance between two latitude/longitude points."""
    lat1, lon1, lat2, lon2 = map(math.radians, (lat1, lon1, lat2, lon2))
    dlat, dlon = lat2 - lat1, lon2 - lon1
    a = math.sin(dlat / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon / 2) ** 2
    return 2 * EARTH_RADIUS_KM * math.asin(min(1.0, math.sqrt(a)))


def extract_point(tweet_geo):
    """Return (latitude, longitude) only when a point coordinate is available."""
    geo = as_dict(tweet_geo)
    coordinates = geo.get("coordinates")
    if isinstance(coordinates, dict):
        coordinates = coordinates.get("coordinates")
    if isinstance(coordinates, (list, tuple)) and len(coordinates) >= 2:
        try:
            lon, lat = float(coordinates[0]), float(coordinates[1])  # GeoJSON is lon, lat
            if -90 <= lat <= 90 and -180 <= lon <= 180:
                return lat, lon
        except (TypeError, ValueError):
            pass
    return None


def extract_bbox(place):
    """Return X place bounding box as west, south, east, north when available."""
    data = as_dict(place)
    geo = as_dict(data.get("geo"))
    bbox = geo.get("bbox") or data.get("bbox")
    if isinstance(bbox, (list, tuple)) and len(bbox) == 4:
        try:
            west, south, east, north = map(float, bbox)
            if -180 <= west <= 180 and -180 <= east <= 180 and -90 <= south <= 90 and -90 <= north <= 90:
                return west, south, east, north
        except (TypeError, ValueError):
            pass
    # Accommodate GeoJSON polygon coordinates if a bbox is not provided.
    geometry = as_dict(geo.get("geometry"))
    coordinates = geometry.get("coordinates")
    try:
        ring = coordinates[0] if coordinates else []
        points = [(float(p[0]), float(p[1])) for p in ring if len(p) >= 2]
        if points:
            return (
                min(p[0] for p in points), min(p[1] for p in points),
                max(p[0] for p in points), max(p[1] for p in points),
            )
    except (TypeError, ValueError, IndexError):
        pass
    return None


def bbox_size_km(bbox):
    west, south, east, north = bbox
    center_lat = (south + north) / 2
    return max(
        haversine_km(center_lat, west, center_lat, east),
        haversine_km(south, west, north, west),
    )


def distance_to_bbox_km(latitude, longitude, bbox):
    west, south, east, north = bbox
    closest_lon = min(max(longitude, west), east)
    closest_lat = min(max(latitude, south), north)
    return haversine_km(latitude, longitude, closest_lat, closest_lon)


def reverse_geocode_local_names(latitude, longitude):
    """Get nearby locality names for text matching; failure never breaks X analysis."""
    global _LAST_GEOCODE_REQUEST_AT
    cache_key = (round(latitude, 3), round(longitude, 3))
    if cache_key in _GEOCODE_CACHE:
        return _GEOCODE_CACHE[cache_key]
    if os.getenv("GEOCODING_ENABLED", "true").strip().lower() in {"0", "false", "no"}:
        return []

    base_url = os.getenv("NOMINATIM_BASE_URL", "https://nominatim.openstreetmap.org").rstrip("/")
    user_agent = os.getenv("NOMINATIM_USER_AGENT", "CoastalGuard-HazardAnalysis/1.0 (configure contact in deployment)")
    try:
        with _GEOCODE_LOCK:
            delay = 1.05 - (time.monotonic() - _LAST_GEOCODE_REQUEST_AT)
            if delay > 0:
                time.sleep(delay)
            response = requests.get(
                f"{base_url}/reverse",
                params={"format": "jsonv2", "lat": latitude, "lon": longitude, "zoom": 14, "addressdetails": 1},
                headers={"User-Agent": user_agent},
                timeout=3.5,
            )
            _LAST_GEOCODE_REQUEST_AT = time.monotonic()
        response.raise_for_status()
        address = response.json().get("address", {})
        # Do not use state/country names: those matches are much too broad.
        keys = (
            "neighbourhood", "suburb", "quarter", "city_district",
            "village", "town", "municipality", "city", "hamlet",
        )
        names = []
        for key in keys:
            value = address.get(key)
            if isinstance(value, str) and len(value.strip()) >= 4:
                value = normalize_text(value)
                if value and value not in names:
                    names.append(value)
        _GEOCODE_CACHE[cache_key] = names
        return names
    except (requests.RequestException, ValueError, TypeError) as exc:
        app.logger.warning("Reverse geocoding unavailable; text place matching skipped: %s", exc)
        return []


def text_place_matches(text, local_names):
    normalized = normalize_text(text)
    return [
        name for name in local_names
        if len(name) >= 4 and re.search(r"(?<!\w)" + re.escape(name) + r"(?!\w)", normalized)
    ]


def fetch_recent_posts(hazard_keyword, location, radius_km=SEARCH_RADIUS_KM, window_hours=SEARCH_WINDOW_HOURS):
    """
    Fetch candidate X posts from the requested time window, then classify location evidence.

    X recent search is keyword-driven here; exact distance/place filtering happens locally.
    X may omit location metadata, so text-only matches are never treated as exact GPS evidence.
    """
    client = build_x_client()
    if client is None:
        raise RuntimeError("X_BEARER_TOKEN is not configured for the AI service.")

    latitude, longitude = location
    local_names = reverse_geocode_local_names(latitude, longitude)
    terms = HAZARD_SEARCH_TERMS.get(hazard_keyword, f'"{hazard_keyword}"')
    query = f"({terms}) lang:en -is:retweet"
    start_time = (
        datetime.now(timezone.utc) - timedelta(hours=window_hours)
    ).replace(microsecond=0).isoformat().replace("+00:00", "Z")

    posts, places_by_id, next_token = [], {}, None
    for _ in range(MAX_SEARCH_PAGES):
        response = client.search_recent_tweets(
            query=query,
            start_time=start_time,
            max_results=100,
            next_token=next_token,
            tweet_fields=["created_at", "lang", "public_metrics", "geo"],
            expansions=["geo.place_id"],
            place_fields=["full_name", "name", "place_type", "geo", "country", "country_code"],
        )
        tweet_items = getattr(response, "data", None) or []
        includes = getattr(response, "includes", None) or {}
        for place in includes.get("places", []) if isinstance(includes, dict) else []:
            place_data = as_dict(place)
            if place_data.get("id"):
                places_by_id[place_data["id"]] = place_data

        for tweet in tweet_items:
            tweet_geo = as_dict(getattr(tweet, "geo", None))
            place = places_by_id.get(tweet_geo.get("place_id"), {})
            point = extract_point(tweet_geo)
            distance_km, evidence = None, "unverified"

            if point:
                distance_km = haversine_km(latitude, longitude, point[0], point[1])
                evidence = "exact_coordinates" if distance_km <= radius_km else "outside_radius"
            elif place:
                bbox = extract_bbox(place)
                if bbox:
                    box_distance = distance_to_bbox_km(latitude, longitude, bbox)
                    box_size = bbox_size_km(bbox)
                    # A broad city/region/state box is not precise enough for a 25 km claim.
                    if box_distance <= radius_km and box_size <= radius_km * 2:
                        distance_km, evidence = box_distance, "x_place_within_radius"
                    else:
                        evidence = "x_place_area_match"
                else:
                    evidence = "x_place_unresolved"

            text = getattr(tweet, "text", "") or ""
            matched_names = text_place_matches(text, local_names)
            if evidence in {"unverified", "x_place_unresolved", "x_place_area_match"} and matched_names:
                evidence = "text_place_name_match"

            created_at = getattr(tweet, "created_at", None)
            posts.append({
                "id": str(getattr(tweet, "id", "")),
                "text": text,
                "created_at": created_at.isoformat() if created_at else None,
                "public_metrics": getattr(tweet, "public_metrics", None) or {},
                "place_name": place.get("full_name") or place.get("name"),
                "place_type": place.get("place_type"),
                "distance_km": round(distance_km, 2) if distance_km is not None else None,
                "location_evidence": evidence,
                "matched_place_names": matched_names,
            })

        meta = getattr(response, "meta", None) or {}
        next_token = meta.get("next_token") if isinstance(meta, dict) else None
        if not next_token or not tweet_items:
            break

    # De-duplicate results defensively across pages.
    unique = {}
    for post in posts:
        key = post["id"] or f'{post["created_at"]}:{post["text"]}'
        unique[key] = post
    return list(unique.values())


@app.route('/analyze', methods=['POST'])
def analyze_social_intelligence():
    data = request.get_json(silent=True) or {}
    location = data.get("location")  # [latitude, longitude] from CoastalGuard
    hazard_keyword = data.get("hazardKeyword")

    if not isinstance(location, list) or len(location) != 2 or not hazard_keyword:
        return jsonify({"error": "Expected location [latitude, longitude] and hazardKeyword."}), 400
    try:
        latitude, longitude = map(float, location)
        if not (-90 <= latitude <= 90 and -180 <= longitude <= 180):
            raise ValueError("out of range")
    except (TypeError, ValueError):
        return jsonify({"error": "location must contain valid [latitude, longitude] numbers."}), 400

    try:
        posts = fetch_recent_posts(hazard_keyword, [latitude, longitude])
    except RuntimeError as exc:
        return jsonify({"error": str(exc), "code": "X_API_NOT_CONFIGURED"}), 503
    except tweepy.errors.TooManyRequests:
        return jsonify({"error": "X API rate limit reached. Try again later.", "code": "X_API_RATE_LIMIT"}), 429
    except tweepy.errors.Unauthorized:
        app.logger.exception("X API authentication failed")
        return jsonify({"error": "X API rejected the configured Bearer Token.", "code": "X_API_AUTH_FAILED"}), 502
    except tweepy.errors.Forbidden:
        app.logger.exception("X API access is not permitted for this project or endpoint")
        return jsonify({
            "error": "The configured X API project may not have access to recent post search, or the query is not permitted.",
            "code": "X_API_ACCESS_DENIED",
        }), 502
    except tweepy.errors.BadRequest:
        app.logger.exception("X API rejected the query or requested fields")
        return jsonify({
            "error": "X API rejected the query or requested fields. Check API access and supported operators/fields.",
            "code": "X_API_BAD_REQUEST",
        }), 502
    except tweepy.TweepyException:
        app.logger.exception("X API request failed")
        return jsonify({"error": "Could not retrieve posts from X API.", "code": "X_API_REQUEST_FAILED"}), 502

    exact_posts = [p for p in posts if p["location_evidence"] == "exact_coordinates"]
    place_posts = [p for p in posts if p["location_evidence"] == "x_place_within_radius"]
    text_posts = [p for p in posts if p["location_evidence"] == "text_place_name_match"]
    relevant_posts = exact_posts + place_posts
    unverified_count = sum(
        p["location_evidence"] in {"unverified", "x_place_unresolved", "x_place_area_match"}
        for p in posts
    )

    # Only posts with geographic evidence inside the radius can strictly corroborate.
    scores = [analyzer.polarity_scores(p["text"])["compound"] for p in relevant_posts]
    avg_sentiment = sum(scores) / len(scores) if scores else 0.0
    corroborated = len(relevant_posts) >= 3 and avg_sentiment < -0.3

    if not posts:
        message = "No matching public X posts were found in the last 24 hours. This does not mean the hazard is false."
    elif not relevant_posts and text_posts:
        message = "Only text-based locality matches were found; proximity is unverified and the report is not strictly corroborated."
    elif not relevant_posts:
        message = "Posts were found, but none had sufficiently precise location evidence within 25 km."
    elif corroborated:
        message = "Multiple geographically relevant posts were found; review their content before treating this as confirmation."
    else:
        message = "Some geographically relevant posts were found, but the current evidence rule did not corroborate the report."

    # Preserve legacy keys consumed by server/server.js; additional fields are additive.
    return jsonify({
        "corroborated": corroborated,
        "sentiment_score": round(avg_sentiment, 4),
        "tweet_count": len(posts),
        "source": "x_api",
        "message": message,
        "search_radius_km": SEARCH_RADIUS_KM,
        "window_hours": SEARCH_WINDOW_HOURS,
        "geographically_relevant_count": len(relevant_posts),
        "exact_location_count": len(exact_posts),
        "place_radius_count": len(place_posts),
        "text_place_match_count": len(text_posts),
        "unverified_location_count": unverified_count,
        "posts": [
            {
                "text": p["text"],
                "created_at": p["created_at"],
                "location_evidence": p["location_evidence"],
                "distance_km": p["distance_km"],
                "place_name": p["place_name"],
                "matched_place_names": p["matched_place_names"],
            }
            for p in (relevant_posts + [p for p in posts if p not in relevant_posts])[:10]
        ],
    })

import logging
app.logger.setLevel(logging.INFO)

def consume_rabbitmq():
    # Adding a short delay to wait for RabbitMQ to be fully up
    time.sleep(5)
    amqp_url = os.getenv("AMQP_URL", "amqp://localhost:5672")
    try:
        connection = pika.BlockingConnection(pika.URLParameters(amqp_url))
        channel = connection.channel()
        channel.queue_declare(queue='social_intelligence_tasks', durable=True)
        
        def callback(ch, method, properties, body):
            try:
                data = json.loads(body)
                hazard_keyword = data.get('hazardKeyword')
                location = data.get('location')
                report_id = data.get('reportId')
                
                app.logger.info(f"Received task for report {report_id}: searching X for '{hazard_keyword}' near {location}")
                
                latitude, longitude = location
                try:
                    posts = fetch_recent_posts(hazard_keyword, [latitude, longitude])
                    app.logger.info(f"Found {len(posts)} total posts matching keyword.")
                except Exception as e:
                    app.logger.warning(f"Skipping X API search (likely missing or invalid token): {e}")
                    posts = []
                
                exact_posts = [p for p in posts if p["location_evidence"] == "exact_coordinates"]
                place_posts = [p for p in posts if p["location_evidence"] == "x_place_within_radius"]
                relevant_posts = exact_posts + place_posts
                
                scores = [analyzer.polarity_scores(p["text"])["compound"] for p in relevant_posts]
                avg_sentiment = sum(scores) / len(scores) if scores else 0.0
                corroborated = len(relevant_posts) >= 3 and avg_sentiment < -0.3
                
                app.logger.info(f"Analysis complete. Relevant local posts: {len(relevant_posts)}, Corroborated: {corroborated}")
                
                webhook_url = os.getenv("API_URL", "http://api:5000") + f"/api/reports/{report_id}/social-verify"
                requests.post(webhook_url, json={"corroborated": corroborated, "sentiment_score": round(avg_sentiment, 4)})
            except Exception as e:
                app.logger.error(f"Error processing async task: {e}")
            finally:
                ch.basic_ack(delivery_tag=method.delivery_tag)
            
        channel.basic_consume(queue='social_intelligence_tasks', on_message_callback=callback)
        app.logger.info("Started RabbitMQ consumer thread successfully!")
        channel.start_consuming()
    except Exception as e:
        app.logger.error(f"RabbitMQ Connection failed: {e}")

threading.Thread(target=consume_rabbitmq, daemon=True).start()

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=int(os.getenv('PORT', '5001')))

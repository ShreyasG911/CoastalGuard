import os
from datetime import datetime, timedelta, timezone

import tweepy
from dotenv import load_dotenv
from flask import Flask, jsonify, request
from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer

load_dotenv()

app = Flask(__name__)
analyzer = SentimentIntensityAnalyzer()

# Translate UI hazard categories into terms that are more useful for X search.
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
    return tweepy.Client(
        bearer_token=bearer_token,
        wait_on_rate_limit=False,
    )


def fetch_recent_posts(hazard_keyword, location):
    """Fetch recent public X posts. X recent search generally covers the last 7 days."""
    client = build_x_client()
    if client is None:
        raise RuntimeError("X_BEARER_TOKEN is not configured for the AI service.")

    terms = HAZARD_SEARCH_TERMS.get(hazard_keyword, f'"{hazard_keyword}"')
    # Exclude retweets to reduce duplicate evidence. Search language is English for
    # the current VADER-based sentiment pipeline.
    query = f"({terms}) lang:en -is:retweet"
    response = client.search_recent_tweets(
        query=query,
        max_results=100,
        tweet_fields=["created_at", "lang", "public_metrics"],
    )

    posts = []
    for tweet in (response.data or []):
        posts.append({
            "text": tweet.text,
            "created_at": tweet.created_at.isoformat() if tweet.created_at else None,
            "public_metrics": tweet.public_metrics or {},
        })
    return posts


@app.route('/analyze', methods=['POST'])
def analyze_social_intelligence():
    data = request.get_json(silent=True) or {}
    location = data.get('location')  # [latitude, longitude] from CoastalGuard
    hazard_keyword = data.get('hazardKeyword')

    if not isinstance(location, list) or len(location) != 2 or not hazard_keyword:
        return jsonify({"error": "Expected location [latitude, longitude] and hazardKeyword."}), 400

    try:
        posts = fetch_recent_posts(hazard_keyword, location)
    except RuntimeError as exc:
        return jsonify({"error": str(exc), "code": "X_API_NOT_CONFIGURED"}), 503
    except tweepy.errors.TooManyRequests:
        return jsonify({"error": "X API rate limit reached. Try again later.", "code": "X_API_RATE_LIMIT"}), 429
    except tweepy.errors.Unauthorized:
        app.logger.exception("X API authentication failed")
        return jsonify({"error": "X API rejected the configured Bearer Token.", "code": "X_API_AUTH_FAILED"}), 502
    except tweepy.TweepyException:
        app.logger.exception("X API request failed")
        return jsonify({"error": "Could not retrieve posts from X API.", "code": "X_API_REQUEST_FAILED"}), 502

    if not posts:
        return jsonify({
            "corroborated": False,
            "sentiment_score": 0,
            "tweet_count": 0,
            "source": "x_api",
            "message": "No matching public X posts were found. This does not mean the hazard is false."
        }), 200

    scores = [
        analyzer.polarity_scores(post["text"])["compound"]
        for post in posts
    ]
    avg_sentiment = sum(scores) / len(scores)

    # Keep the existing response fields for server/server.js. Sentiment is only
    # a weak signal and should not be treated as proof that a hazard is real.
    corroborated = len(posts) >= 3 and avg_sentiment < -0.3

    return jsonify({
        "corroborated": corroborated,
        "sentiment_score": round(avg_sentiment, 4),
        "tweet_count": len(posts),
        "source": "x_api",
        "posts": [
            {
                "text": post["text"],
                "created_at": post["created_at"],
            }
            for post in posts[:10]
        ],
        "message": (
            "Social posts found; review their relevance and location before treating this as confirmation."
            if corroborated else
            "Posts were found, but the current sentiment/count rule did not corroborate the report."
        )
    })


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=int(os.getenv('PORT', '5001')))

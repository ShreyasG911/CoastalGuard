from flask import Flask, request, jsonify
from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer
import random
import time

app = Flask(__name__)
analyzer = SentimentIntensityAnalyzer()

def mock_twitter_scrape(keyword, location):
    # Mocking Twitter data search within 5km radius
    # In a real scenario, this would use tweepy with lat/long query
    mock_tweets = [
        f"Anyone else seeing these {keyword} signs near {location}?",
        f"Stay safe! Massive {keyword} reported in the coastal area.",
        f"This {keyword} is looks really dangerous. Water is rising fast!",
        f"I can't believe the {keyword} is happening now. #CoastalGuard",
        "Just a normal day at the beach, nothing to worry about."
    ]
    # Filter tweets that actually mention the keyword to simulate relevance
    relevant_tweets = [t for t in mock_tweets if keyword.lower() in t.lower()]
    return relevant_tweets

@app.route('/analyze', methods=['POST'])
def analyze_social_intelligence():
    data = request.json
    location = data.get('location') # [lat, lon]
    keyword = data.get('hazardKeyword')
    
    if not location or not keyword:
        return jsonify({"error": "Missing location or keyword"}), 400
    
    # Simulate scraping delay
    time.sleep(1)
    
    tweets = mock_twitter_scrape(keyword, location)
    
    if not tweets:
        return jsonify({
            "corroborated": False,
            "sentiment_score": 0,
            "message": "No social media evidence found."
        })
    
    # Calculate average sentiment
    scores = []
    for tweet in tweets:
        vs = analyzer.polarity_scores(tweet)
        scores.append(vs['compound'])
    
    avg_sentiment = sum(scores) / len(scores)
    
    # Corroborated if average sentiment is significantly negative
    corroborated = avg_sentiment < -0.3
    
    return jsonify({
        "corroborated": corroborated,
        "sentiment_score": avg_sentiment,
        "tweet_count": len(tweets)
    })

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5001)

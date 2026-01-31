## Project Summary
CoastalGuard is a disaster management platform allowing citizens to report coastal hazards in real-time. It features a "Trigger-Based Social Intelligence" engine that corroborates reports with social media sentiment analysis via a Python microservice.

## Tech Stack
- **Frontend**: Next.js (React), Tailwind CSS, Leaflet.js, Chart.js/Recharts
- **Backend**: Node.js, Express.js, MongoDB (Mongoose), JWT, Multer
- **AI Microservice**: Python (Flask/FastAPI), VADER Sentiment, Tweepy
- **Infrastructure**: Docker, Docker Compose

## Architecture
- `src/`: Next.js Frontend
- `server/`: Node.js Express API
- `ai-service/`: Python Flask Microservice
- `docker-compose.yml`: Orchestrates Node, Python, and MongoDB

## User Preferences
- Strictly use React.js (implemented via Next.js)
- Responsive, mobile-first design with Tailwind CSS
- PWA features for offline reporting

## Project Guidelines
- Use 2dsphere indexes for geospatial queries in MongoDB
- Implement Priority Score algorithm: Severity * 0.4 + TextMatch * 0.4 + UserTrust * 0.2
- Trigger AI microservice if score > 0.7

## Common Patterns
- JWT-based authentication
- Multer for image uploads
- Axios for API requests

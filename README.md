# URL Metadata Scraper API

An ultra-fast node.js API designed to fetch and parse HTML metadata, returning standard tags, OpenGraph objects, and Twitter Cards neatly structured in JSON format. Ready to be published on RapidAPI.

## Features
- Extracts standard Page Title and Description.
- Bypasses basic bot protections using proper User-Agent headers.
- Extracts OpenGraph data (for Discord, Slack, iMessage previews).
- Extracts Twitter Card metadata.
- Returns Favicon URLs.

## Local Setup
1. Clone the repository.
2. Run `npm install`.
3. Rename `.env.example` to `.env` and configure your `RAPIDAPI_SECRET`.
4. Run `npm start`.

## Endpoints

### 1. `GET /health`
A basic health check endpoint to verify uptime.

### 2. `GET /api/metadata?url=<website>`
Scrapes the metadata from the provided target URL. 

**Headers Required:**
`X-RapidAPI-Proxy-Secret`: `<your_secret_key>`

**Response Example:**
```json
{
  "success": true,
  "url": "https://github.com",
  "data": {
    "title": "GitHub",
    "description": "Where the world builds software",
    "favicon": "...",
    "openGraph": { ... },
    "twitter": { ... }
  }
}
```

## Deployment Notes
- Ensure you set the `RAPIDAPI_SECRET` in your hosting platform's environment variables dashboard (e.g., Render, Railway, Vercel).
- Use the included `openapi.yaml` to instantly generate your RapidAPI documentation page.

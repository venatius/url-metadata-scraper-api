require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { scrapeMetadata } = require('./utils/scraper');

const app = express();
const PORT = process.env.PORT || 3000;

// Enable CORS so the API can be accessed from different sources
app.use(cors());
app.use(express.json());

// Serve the OpenAPI specification file so API marketplaces can automatically import it
app.use('/openapi.yaml', express.static('openapi.yaml'));
// Optional but recommended: RapidAPI Authentication Middleware
// When selling on RapidAPI, you will provide them a base URL (e.g. https://your-server.com)
// RapidAPI will forward client requests to your server.
// To ensure clients don't bypass RapidAPI and hit your server directly,
// we require a shared secret passed via headers.
const RAPIDAPI_PROXY_SECRET = process.env.RAPIDAPI_SECRET; // Set this in your hosting platform

const rapidApiAuth = (req, res, next) => {
  // If we haven't configured a secret, skip authentication
  // Useful for local development and testing before deployment
  if (!RAPIDAPI_PROXY_SECRET) {
    return next();
  }

  // Support multiple marketplaces by checking RapidAPI, standard X-API-Key, or Authorization headers
  let passedSecret = req.header('X-RapidAPI-Proxy-Secret') || req.header('X-API-Key') || req.header('Authorization');
  
  if (passedSecret && passedSecret.startsWith('Bearer ')) {
    passedSecret = passedSecret.slice(7);
  }

  if (passedSecret === RAPIDAPI_PROXY_SECRET) {
      return next();
  } else {
      return res.status(403).json({ 
          success: false, 
          error: "Forbidden. Invalid or missing RapidAPI Proxy Secret." 
      });
  }
};

// Apply auth middleware to API routes
// app.use('/api', rapidApiAuth);

// Health check endpoint (Step 14)
app.get('/health', (req, res) => {
  res.json({ status: 'ok', version: '1.0.0' });
});

/**
 * GET /api/metadata?url=<target_url>
 * Main endpoint to scrape metadata.
 */
app.get('/api/metadata', rapidApiAuth, async (req, res) => {
  const targetUrl = req.query.url;

  if (!targetUrl) {
    return res.status(400).json({
      success: false,
      error: "Missing 'url' query parameter. Usage: /api/metadata?url=https://example.com"
    });
  }

  try {
    const metadata = await scrapeMetadata(targetUrl);
    
    // Send a structured JSON response
    return res.status(200).json({
      success: true,
      url: targetUrl,
      data: metadata
    });

  } catch (error) {
    console.error(`Error scraping ${targetUrl}: ${error.message}`);
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Starts the Server
app.listen(PORT, () => {
  console.log(`Server is listening on port ${PORT}`);
  console.log(`Test endpoint (local): http://localhost:${PORT}/api/metadata?url=https://github.com`);
  
  if (RAPIDAPI_PROXY_SECRET) {
      console.log(`RapidAPI Authentication is ENABLED. Please send 'X-RapidAPI-Proxy-Secret: ${RAPIDAPI_PROXY_SECRET}' in your headers.`);
  } else {
      console.log('RapidAPI Authentication is DISABLED. Add RAPIDAPI_SECRET to your .env to test it locally.');
  }
});

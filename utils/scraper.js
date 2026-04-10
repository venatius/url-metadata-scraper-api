const axios = require('axios');
const cheerio = require('cheerio');

/**
 * Validates if a string is a valid URL.
 */
function isValidUrl(string) {
  try {
    new URL(string);
    return true;
  } catch (_) {
    return false;
  }
}

/**
 * Fetches and parses the given URL, extracting metadata.
 */
async function scrapeMetadata(targetUrl) {
  if (!isValidUrl(targetUrl)) {
    throw new Error('Invalid URL provided.');
  }

  try {
    // We add headers to mimic a real browser to bypass basic anti-bot systems
    const response = await axios.get(targetUrl, {
      timeout: 10000, // 10 seconds timeout
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });

    const html = response.data;
    const $ = cheerio.load(html);

    const metadata = {
      title: null,
      description: null,
      favicon: null,
      openGraph: {},
      twitter: {},
    };

    // 1. Basic Metadata
    metadata.title = $('title').text() || null;
    metadata.description =
      $('meta[name="description"]').attr('content') ||
      $('meta[itemprop="description"]').attr('content') ||
      null;

    // 2. Favicon
    let faviconUrl =
      $('link[rel="shortcut icon"]').attr('href') ||
      $('link[rel="icon"]').attr('href') ||
      $('link[rel="apple-touch-icon"]').attr('href');

    if (faviconUrl) {
      // Ensure absolute URL
      try {
        metadata.favicon = new URL(faviconUrl, targetUrl).href;
      } catch (err) {
        metadata.favicon = faviconUrl;
      }
    }

    // 3. Open Graph data
    $('meta[property^="og:"]').each((_, elem) => {
      const property = $(elem).attr('property').replace('og:', '');
      const content = $(elem).attr('content');
      if (property && content) {
        // If image, ensure absolute URL
        if (property === 'image') {
          try {
            metadata.openGraph[property] = new URL(content, targetUrl).href;
          } catch (e) {
            metadata.openGraph[property] = content;
          }
        } else {
          metadata.openGraph[property] = content;
        }
      }
    });

    // 4. Twitter Card data
    $('meta[name^="twitter:"]').each((_, elem) => {
      const name = $(elem).attr('name').replace('twitter:', '');
      const content = $(elem).attr('content');
      if (name && content) {
          // If image, ensure absolute URL
        if (name === 'image' || name === 'image:src') {
           try {
             metadata.twitter[name] = new URL(content, targetUrl).href;
           } catch(e) {
             metadata.twitter[name] = content;
           }
        } else {
           metadata.twitter[name] = content;
        }
      }
    });

    // Fallback title / description if OpenGraph provides them but standard tags didn't
    if (!metadata.title && metadata.openGraph.title) {
        metadata.title = metadata.openGraph.title;
    }
    if (!metadata.description && metadata.openGraph.description) {
        metadata.description = metadata.openGraph.description;
    }

    return metadata;
  } catch (error) {
    // Enhance error throwing structure
    if (error.response) {
      throw new Error(`Target returned status ${error.response.status}`);
    } else if (error.code === 'ECONNABORTED') {
      throw new Error('Request to target URL timed out.');
    } else {
      throw new Error(`Failed to fetch metadata: ${error.message}`);
    }
  }
}

module.exports = { scrapeMetadata };

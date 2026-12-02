const https = require("https");

// In-memory cache for discovered models per API key
const discoveryCache = new Map();

/**
 * Fetch available Gemini models from Google AI Studio REST endpoint.
 * Gracefully returns null if network is unavailable or request fails.
 * 
 * @param {string} apiKey 
 * @param {number} timeoutMs 
 * @returns {Promise<string[]|null>}
 */
async function discoverAvailableModels(apiKey, timeoutMs = 6000) {
  if (!apiKey || typeof apiKey !== "string") {
    return null;
  }

  if (discoveryCache.has(apiKey)) {
    return discoveryCache.get(apiKey);
  }

  return new Promise((resolve) => {
    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`;
    
    const req = https.get(url, { timeout: timeoutMs }, (res) => {
      let data = "";

      res.on("data", (chunk) => {
        data += chunk;
      });

      res.on("end", () => {
        if (res.statusCode !== 200) {
          // Non-200 response (e.g. invalid key or permission issue)
          return resolve(null);
        }

        try {
          const parsed = JSON.parse(data);
          if (!parsed.models || !Array.isArray(parsed.models)) {
            return resolve(null);
          }

          // Filter models that support generateContent and exclude specialized audio/TTS/embedding models
          const validModels = parsed.models
            .filter((m) => {
              const methods = m.supportedGenerationMethods || [];
              const name = (m.name || "").toLowerCase();
              if (
                name.includes("-tts") ||
                name.includes("tts") ||
                name.includes("embedding") ||
                name.includes("aqa") ||
                name.includes("imagen")
              ) {
                return false;
              }
              return methods.includes("generateContent");
            })
            .map((m) => {
              // Format is typically "models/gemini-2.5-flash" -> strip "models/"
              return m.name.replace(/^models\//, "");
            });

          discoveryCache.set(apiKey, validModels);
          console.log(`[Gemini Discovery] Discovered ${validModels.length} models for API key.`);
          return resolve(validModels);
        } catch (parseErr) {
          return resolve(null);
        }
      });
    });

    req.on("timeout", () => {
      req.destroy();
      resolve(null);
    });

    req.on("error", () => {
      // Network blocked, ENOTFOUND, or offline: fail silently without throwing
      resolve(null);
    });
  });
}

module.exports = {
  discoverAvailableModels,
  discoveryCache,
};

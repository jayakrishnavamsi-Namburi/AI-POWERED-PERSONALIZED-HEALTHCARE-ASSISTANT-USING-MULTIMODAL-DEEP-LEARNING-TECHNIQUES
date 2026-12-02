const { GoogleGenerativeAI } = require("@google/generative-ai");
const { discoverAvailableModels } = require("../utils/geminiDiscovery");

// Helper: Sleep with promise
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Extracts numeric HTTP status code or normalized error type
 */
function extractErrorCode(error) {
  if (!error) return null;
  if (typeof error.status === "number") return error.status;
  if (error.response && typeof error.response.status === "number") return error.response.status;

  const msg = error.message || "";
  const match = msg.match(/\b(400|401|403|404|429|500|502|503|504)\b/);
  if (match) return parseInt(match[1], 10);

  if (/modality is not enabled/i.test(msg)) return 422; // Modality mismatch
  if (/RESOURCE_EXHAUSTED|quota|rate limit/i.test(msg)) return 429;
  if (/UNAVAILABLE|overloaded|service unavailable/i.test(msg)) return 503;
  if (/NOT_FOUND|not found|no longer available/i.test(msg)) return 404;
  if (/INVALID_ARGUMENT/i.test(msg)) return 400;
  if (/UNAUTHENTICATED|API_KEY_INVALID|API key not valid/i.test(msg)) return 401;
  if (/PERMISSION_DENIED/i.test(msg)) return 403;

  return null;
}

/**
 * Executes a promise with an Abortable or Race Timeout
 */
function withTimeout(promise, timeoutMs = 45000, operationName = "Gemini Operation") {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(
        () => reject(new Error(`[Gemini Timeout] ${operationName} exceeded ${timeoutMs}ms limit.`)),
        timeoutMs
      )
    ),
  ]);
}

/**
 * Creates an intelligent resilient Gemini model wrapper.
 */
function createResilientModel({
  apiKey,
  fallbackApiKey = null,
  primaryModelName,
  backupModelName,
  label = "Gemini AI",
  aiInstance = null,
}) {
  const activeApiKey = apiKey || fallbackApiKey;
  if (!activeApiKey) {
    console.warn(`[${label}] WARNING: API Key is missing from environment.`);
  }

  // Each client maintains its own unsupported models set
  const unsupportedModels = new Set([
    "gemini-1.5-flash",
    "gemini-1.5-pro",
  ]);

  // Model candidate priority list
  const primary = primaryModelName || process.env.GEMINI_PRIMARY_MODEL || process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const backup = backupModelName || process.env.GEMINI_BACKUP_MODEL || "gemini-3.6-flash";
  const candidatePool = [primary, backup, "gemini-2.0-flash"].filter(Boolean);

  // Lazy trigger model discovery in background to enrich candidate pool
  if (activeApiKey) {
    discoverAvailableModels(activeApiKey).then((discovered) => {
      if (discovered && Array.isArray(discovered) && discovered.length > 0) {
        for (const m of discovered) {
          // Avoid non-conversational models
          if (
            !candidatePool.includes(m) &&
            !unsupportedModels.has(m) &&
            !m.includes("-tts") &&
            !m.includes("embedding") &&
            !m.includes("aqa")
          ) {
            candidatePool.push(m);
          }
        }
      }
    }).catch(() => {});
  }

  const client = aiInstance || new GoogleGenerativeAI(activeApiKey || "dummy_key");

  return {
    label,
    primaryModel: primary,
    backupModel: backup,
    aiInstance: client,
    unsupportedModels,

    /**
     * Resilient generateContent supporting string prompts and multimodal arrays
     */
    generateContent: async (args, options = {}) => {
      // Check if input contains multimodal parts (images, files)
      const hasMultimodal = Array.isArray(args) && args.some(
        (part) => part && (part.inlineData || part.inline_data || (typeof part === "object" && !part.text))
      );

      // Adaptive timeout: 60s for images, 45s for pure text
      const defaultTimeout = hasMultimodal ? 60000 : 45000;
      const timeoutMs = options.timeoutMs || defaultTimeout;
      let lastError = null;

      // Filter candidates to skip known 404 models and non-vision models for multimodal calls
      let activeCandidates = [...new Set(candidatePool)].filter(
        (m) => !unsupportedModels.has(m)
      );

      if (hasMultimodal) {
        activeCandidates = activeCandidates.filter((m) => {
          const lower = m.toLowerCase();
          return !lower.includes("-tts") && !lower.includes("tts") && !lower.includes("audio");
        });
      }

      if (activeCandidates.length === 0) {
        activeCandidates.push(primary, backup);
      }

      for (let mIdx = 0; mIdx < activeCandidates.length; mIdx++) {
        const modelName = activeCandidates[mIdx];
        const isBackup = mIdx > 0;

        if (isBackup) {
          console.log(`[${label}] Trying candidate model: "${modelName}"...`);
        }

        const model = client.getGenerativeModel({ model: modelName });
        const maxRetries = 3;

        for (let attempt = 0; attempt < maxRetries; attempt++) {
          try {
            const resultPromise = model.generateContent(args);
            const result = await withTimeout(
              resultPromise,
              timeoutMs,
              `generateContent (${modelName})`
            );

            // Successfully received response
            return result;
          } catch (err) {
            lastError = err;
            const statusCode = extractErrorCode(err);
            const errMsg = err.message || "";

            // 1. Modality Mismatch (e.g. Image input modality not enabled) -> Skip model immediately
            if (statusCode === 422 || /modality is not enabled/i.test(errMsg)) {
              unsupportedModels.add(modelName);
              console.warn(
                `[${label}] Model "${modelName}" does not support input modality. Switching to next candidate...`
              );
              break; // Try next model candidate
            }

            // 2. 404 Model Not Found / Deprecated -> Never retry, blacklist and jump to next model
            if (statusCode === 404) {
              unsupportedModels.add(modelName);
              console.warn(
                `[${label}] Model "${modelName}" is not available on this API key tier (404). Blacklisting and switching to next model...`
              );

              // If fallback API key is available, attempt the model with fallback key
              if (fallbackApiKey && activeApiKey !== fallbackApiKey) {
                try {
                  console.log(`[${label}] Trying model "${modelName}" with fallback API key...`);
                  const fallbackAI = new GoogleGenerativeAI(fallbackApiKey);
                  const fallbackModel = fallbackAI.getGenerativeModel({ model: modelName });
                  const fallbackResult = await withTimeout(fallbackModel.generateContent(args), timeoutMs);
                  return fallbackResult;
                } catch (fallbackErr) {
                  // Fallback also failed, proceed to next model candidate
                }
              }
              break; // break retry loop immediately
            }

            // 3. 401 / 403 Auth Error -> If fallback key exists, try fallback key
            if ((statusCode === 401 || statusCode === 403) && fallbackApiKey && activeApiKey !== fallbackApiKey) {
              console.warn(`[${label}] Auth error (${statusCode}) with primary key. Retrying with fallback API key...`);
              const fallbackAI = new GoogleGenerativeAI(fallbackApiKey);
              const fallbackModel = fallbackAI.getGenerativeModel({ model: modelName });
              try {
                return await withTimeout(fallbackModel.generateContent(args), timeoutMs);
              } catch (fallbackErr) {
                lastError = fallbackErr;
              }
              break;
            }

            // 4. 400 Client argument error (excluding modality)
            if (statusCode === 400 || statusCode === 401 || statusCode === 403) {
              console.error(
                `[${label}] Client/Auth error (${statusCode}) on model "${modelName}": ${err.message}`
              );
              throw err;
            }

            // 5. 503 (Overloaded / Unavailable) -> Exponential backoff on same model
            if (statusCode === 503) {
              if (attempt < maxRetries - 1) {
                const waitMs = Math.min(
                  1000 * Math.pow(2, attempt) + Math.floor(Math.random() * 500),
                  5000
                );
                console.warn(
                  `[${label}] Model "${modelName}" overloaded (503). Retrying in ${waitMs}ms (attempt ${attempt + 1}/${maxRetries})...`
                );
                await sleep(waitMs);
                continue; // Retry same model
              } else {
                console.warn(
                  `[${label}] Model "${modelName}" failed 503 after ${maxRetries} attempts. Attempting model fallback...`
                );
                break; // Switch to next candidate model
              }
            }

            // 6. 429 (Rate Limit / Quota Exceeded, 5 RPM tier)
            if (statusCode === 429) {
              if (attempt < maxRetries - 1) {
                const waitMs = Math.min(
                  2500 * Math.pow(2, attempt) + Math.floor(Math.random() * 500),
                  8000
                );
                console.warn(
                  `[${label}] Rate limit hit (429) for "${modelName}". Waiting ${waitMs}ms before retry...`
                );
                await sleep(waitMs);
                continue; // Retry same model
              } else {
                console.warn(
                  `[${label}] Model "${modelName}" rate limit exhausted. Trying next model...`
                );
                break; // Switch to next candidate model
              }
            }

            // 7. Network / Timeout / Transient errors
            if (attempt < maxRetries - 1) {
              const waitMs = 1200 + Math.floor(Math.random() * 400);
              console.warn(
                `[${label}] Transient error (${err.message}) on "${modelName}". Retrying in ${waitMs}ms...`
              );
              await sleep(waitMs);
            } else {
              break;
            }
          }
        }
      }

      console.error(`[${label}] All model candidates failed. Last error: ${lastError?.message}`);
      throw lastError || new Error(`[${label}] Failed to generate content from any available Gemini model.`);
    },

    getGenerativeModel: (opts) => client.getGenerativeModel(opts),
  };
}

// ==========================================
// SINGLETON INSTANCES
// ==========================================

const primaryGeminiKey = process.env.GEMINI_API_KEY;
const friendGeminiKey = process.env.FRIEND_GEMINI_API_KEY;

const geminiAI = new GoogleGenerativeAI(primaryGeminiKey || "dummy_key");
const friendGeminiAI = new GoogleGenerativeAI(friendGeminiKey || primaryGeminiKey || "dummy_key");

const geminiModel = createResilientModel({
  apiKey: primaryGeminiKey,
  fallbackApiKey: friendGeminiKey,
  primaryModelName: process.env.GEMINI_PRIMARY_MODEL || process.env.GEMINI_MODEL || "gemini-2.5-flash",
  backupModelName: process.env.GEMINI_BACKUP_MODEL || "gemini-3.6-flash",
  label: "Primary Gemini",
});

const friendGeminiModel = createResilientModel({
  apiKey: friendGeminiKey || primaryGeminiKey,
  fallbackApiKey: primaryGeminiKey,
  primaryModelName: process.env.FRIEND_GEMINI_PRIMARY_MODEL || process.env.FRIEND_GEMINI_MODEL || "gemini-2.5-flash",
  backupModelName: process.env.FRIEND_GEMINI_BACKUP_MODEL || "gemini-3.6-flash",
  label: "Friend Gemini",
});

module.exports = {
  createResilientModel,
  geminiModel,
  friendGeminiModel,
  geminiAI,
  friendGeminiAI,
};

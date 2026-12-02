// ==========================================
// GEMINI CONFIGURATION (Centralized & Resilient)
// Re-exports from geminiConfig.js for full backward compatibility
// ==========================================

const {
  geminiModel,
  friendGeminiModel,
  geminiAI,
  friendGeminiAI,
  createResilientModel,
  unsupportedModels,
} = require("./geminiConfig");

module.exports = {
  geminiModel,
  friendGeminiModel,
  geminiAI,
  friendGeminiAI,
  createResilientModel,
  unsupportedModels,
};

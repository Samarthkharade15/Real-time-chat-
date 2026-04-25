// src/utils/translateService.js

const LANGUAGE_CODE_MAP = {
  english: "en",
  spanish: "es",
  french: "fr",
  german: "de",
  mandarin: "zh",
  japanese: "ja",
  korean: "ko",
  hindi: "hi",
  russian: "ru",
  portuguese: "pt",
  arabic: "ar",
  italian: "it",
  turkish: "tr",
  dutch: "nl",
};

export function getLanguageCode(languageName) {
  if (!languageName) return null;
  return LANGUAGE_CODE_MAP[languageName.toLowerCase()] || null;
}

// Simple cache (performance boost 🚀)
const cache = new Map();

export async function translateMessage(text, targetLanguage) {
  if (!text || !targetLanguage) return text;

  // Avoid unnecessary API calls
  if (text.length < 3) return text;

  const cacheKey = `${text}-${targetLanguage}`;
  if (cache.has(cacheKey)) return cache.get(cacheKey);

  try {
    // ✅ AUTO language detection (IMPORTANT FIX)
    const langPair = `auto|${targetLanguage}`;

    const params = new URLSearchParams({
      q: text,
      langpair: langPair,
      ...(process.env.MYMEMORY_EMAIL && { de: process.env.MYMEMORY_EMAIL }),
    });

    const response = await fetch(
      `https://api.mymemory.translated.net/get?${params.toString()}`
    );

    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const data = await response.json();

    if (
      data.responseStatus !== 200 ||
      !data.responseData?.translatedText
    ) {
      return text;
    }

    const translated = data.responseData.translatedText.trim();

    // Avoid same text issue
    const finalText =
      translated && translated.toLowerCase() !== text.toLowerCase()
        ? translated
        : text;

    cache.set(cacheKey, finalText);

    return finalText;

  } catch (error) {
    console.error("[translateService] Error:", error.message);
    return text;
  }
}
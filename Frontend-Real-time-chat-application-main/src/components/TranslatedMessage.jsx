
import { useEffect, useState } from "react";
import { useMessageContext } from "stream-chat-react";
import { useNavigate } from "react-router";
import useAuthUser from "../hooks/useAuthUser";

// Language name → ISO 639-1 code (mirrors translateService.js on backend)
const LANG_CODE_MAP = {
  english: "en", spanish: "es", french: "fr", german: "de",
  mandarin: "zh", japanese: "ja", korean: "ko", hindi: "hi",
  russian: "ru", portuguese: "pt", arabic: "ar", italian: "it",
  turkish: "tr", dutch: "nl",
};

// Calls MyMemory directly from the frontend — free, no key needed
async function translateText(text, targetLangCode) {
  try {
    const params = new URLSearchParams({
      q: text,
      langpair: `en|${targetLangCode}`,
    });
    const res = await fetch(`https://api.mymemory.translated.net/get?${params}`);
    const data = await res.json();
    if (data.responseStatus === 200 && data.responseData?.translatedText) {
      const t = data.responseData.translatedText;
      // MyMemory sometimes echoes original if it can't translate — skip those
      return t !== text ? t : null;
    }
    return null;
  } catch {
    return null; // Graceful fallback — always show original
  }
}

// Detects a /call/:id URL inside message text
function extractCallUrl(text) {
  const match = text?.match(/(https?:\/\/[^\s]*\/call\/[^\s]+)/);
  return match ? match[1] : null;
}

const TranslatedMessage = () => {
  const { message, isMyMessage } = useMessageContext();
  const { authUser } = useAuthUser();
  const navigate = useNavigate();

  const [translatedText, setTranslatedText] = useState(null);
  const [translating, setTranslating] = useState(false);

  // Read target language from localStorage (set by LanguageSelector)
  const storedLang = localStorage.getItem("translationLanguage") || "";
  const targetLangCode = LANG_CODE_MAP[storedLang.toLowerCase()] || null;

  useEffect(() => {
    // Only translate incoming messages (not my own), and only when a language is selected
    if (!message?.text || isMyMessage() || !targetLangCode) return;

    // Skip call-link messages — no need to translate those
    if (extractCallUrl(message.text)) return;

    let cancelled = false;
    setTranslating(true);

    translateText(message.text, targetLangCode).then((result) => {
      if (!cancelled) {
        setTranslatedText(result);
        setTranslating(false);
      }
    });

    return () => { cancelled = true; };
  }, [message?.text, targetLangCode, isMyMessage]);

  // FIX: Correct alignment — isMyMessage() returns true for sender
  const isMine = isMyMessage();
  const callUrl = extractCallUrl(message?.text || "");

  // FIX: Render clickable call button instead of raw URL text
  if (callUrl) {
    const callId = callUrl.split("/call/")[1];
    return (
      <div className={`str-chat__message-text flex ${isMine ? "justify-end" : "justify-start"}`}>
        <div className={`rounded-2xl px-4 py-3 max-w-xs shadow ${isMine ? "bg-primary text-primary-content" : "bg-base-200"}`}>
          <p className="text-sm mb-2">📹 Video call started</p>
          <button
            onClick={() => navigate(`/call/${callId}`)}
            className="btn btn-sm btn-success text-white w-full"
          >
            Join Call
          </button>
        </div>
      </div>
    );
  }

  // Render attachments (images, files) sent in the message
  const attachments = message?.attachments || [];
  const imageAttachments = attachments.filter(
    (a) => a.type === "image" || (a.image_url || a.thumb_url)
  );
  const fileAttachments = attachments.filter(
    (a) => a.type === "file" && !a.image_url && !a.thumb_url
  );

  return (
    // FIX: alignment — sender right, receiver left
    <div className={`str-chat__message-text flex flex-col ${isMine ? "items-end" : "items-start"}`}>

      {/* Image attachments — rendered clearly above text */}
      {imageAttachments.length > 0 && (
        <div className={`flex flex-col gap-1 mb-1 max-w-xs ${isMine ? "items-end" : "items-start"}`}>
          {imageAttachments.map((att, idx) => (
            <a
              key={idx}
              href={att.image_url || att.asset_url || att.thumb_url}
              target="_blank"
              rel="noopener noreferrer"
            >
              <img
                src={att.image_url || att.asset_url || att.thumb_url}
                alt={att.fallback || att.title || "image"}
                className="rounded-2xl max-w-xs max-h-64 object-cover shadow cursor-pointer hover:opacity-90 transition-opacity"
                onError={(e) => { e.target.style.display = "none"; }}
              />
            </a>
          ))}
        </div>
      )}

      {/* File attachments */}
      {fileAttachments.length > 0 && (
        <div className={`flex flex-col gap-1 mb-1 ${isMine ? "items-end" : "items-start"}`}>
          {fileAttachments.map((att, idx) => (
            <a
              key={idx}
              href={att.asset_url}
              target="_blank"
              rel="noopener noreferrer"
              className={`flex items-center gap-2 rounded-2xl px-4 py-2 shadow-sm text-sm font-medium hover:opacity-80 transition-opacity ${isMine ? "bg-primary text-primary-content" : "bg-base-200 text-base-content"}`}
            >
              <span>📎</span>
              <span className="truncate max-w-[180px]">{att.title || att.fallback || "File"}</span>
            </a>
          ))}
        </div>
      )}

      {/* Text bubble — only shown if there is text */}
      {message.text ? (
        <div className={`rounded-2xl px-4 py-2 max-w-sm shadow-sm ${isMine ? "bg-primary text-primary-content" : "bg-base-200 text-base-content"}`}>
          {/* FIX: Show translated text for incoming messages, original for sent */}
          {!isMine && translatedText ? (
            <>
              <p className="text-sm leading-relaxed">{translatedText}</p>
              <p className="text-xs opacity-50 mt-1 italic border-t border-base-300 pt-1">
                {translating ? "Translating…" : `Original: ${message.text}`}
              </p>
            </>
          ) : (
            <p className="text-sm leading-relaxed">
              {translating && !isMine ? "Translating…" : message.text}
            </p>
          )}
        </div>
      ) : null}

    </div>
  );
};

export default TranslatedMessage;
// FIX END

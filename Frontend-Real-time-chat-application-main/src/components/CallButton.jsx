// FIX START — src/components/CallButton.jsx
// Fixes: removed absolute positioning that caused overlap with LanguageSelector
import { VideoIcon } from "lucide-react";

function CallButton({ handleVideoCall }) {
  return (
    // FIX: no longer absolute — rendered inline inside flex row in ChatPages
    <button onClick={handleVideoCall} className="btn btn-success btn-sm text-white gap-2">
      <VideoIcon className="size-4" />
      <span className="hidden sm:inline text-xs">Video Call</span>
    </button>
  );
}

export default CallButton;
// FIX END

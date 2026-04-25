// src/controllers/translation.controller.js

import { StreamChat } from "stream-chat";
import { translateMessage, getLanguageCode } from "../utils/translateService.js";
import User from "../models/User.js";
import "dotenv/config";

const streamClient = StreamChat.getInstance(
  process.env.STREAM_API_KEY,
  process.env.STREAM_API_SECRET
);

export async function handleMessageWebhook(req, res) {
  try {
    const signature = req.headers["x-signature"];

    // ✅ VERIFY WEBHOOK
    const isValid = streamClient.verifyWebhook(req.body, signature);
    if (!isValid) {
      return res.status(401).json({ message: "Invalid signature" });
    }

    const body = JSON.parse(req.body.toString());
    const { message, channel } = body;

    if (!message?.text || message.type !== "regular") {
      return res.status(200).json({ message });
    }

    // ✅ GET MEMBERS
    let memberIds = Object.keys(channel?.members || {});
    const senderId = message.user?.id;

    const receiverId = memberIds.find((id) => id !== senderId);
    if (!receiverId) return res.status(200).json({ message });

    // ✅ GET RECEIVER LANGUAGE
    const receiver = await User.findOne({ streamId: receiverId }).select("nativeLanguage");

    const targetLangCode = getLanguageCode(receiver?.nativeLanguage);

    if (!targetLangCode) return res.status(200).json({ message });

    console.log("Target Lang:", targetLangCode);
    console.log("Original:", message.text);

    // ✅ TRANSLATE
    const translatedText = await translateMessage(message.text, targetLangCode);

    console.log("Translated:", translatedText);

    const enrichedMessage = {
      ...message,
      ...(translatedText !== message.text && {
        translatedText,
        translationLang: targetLangCode,
      }),
    };

    return res.status(200).json({ message: enrichedMessage });

  } catch (error) {
    console.error("[translation webhook] Error:", error.message);
    return res.status(200).json({ message: {} });
  }
}

// OPTIONAL API (no change needed)
export async function translateOnDemand(req, res) {
  try {
    const { text, targetLanguage } = req.body;

    if (!text || !targetLanguage) {
      return res.status(400).json({ message: "text and targetLanguage required" });
    }

    const translated = await translateMessage(text, targetLanguage);

    return res.status(200).json({ translatedText: translated });

  } catch (error) {
    console.error("[translateOnDemand] Error:", error.message);
    res.status(500).json({
      message: "Translation failed",
      translatedText: req.body.text,
    });
  }
}
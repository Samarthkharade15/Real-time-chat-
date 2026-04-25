import { useEffect, useState } from "react";
import { useParams } from "react-router";
import useAuthUser from "../hooks/useAuthUser";
import { useQuery } from "@tanstack/react-query";
import { getStreamToken } from "../lib/api";

import {
  Channel,
  ChannelHeader,
  Chat,
  MessageInput,
  MessageList,
  Thread,
  Window,
} from "stream-chat-react";
import { StreamChat } from "stream-chat";
import toast from "react-hot-toast";

import ChatLoader from "../components/ChatLoader";
import CallButton from "../components/CallButton";
import TranslatedMessage from "../components/TranslatedMessage";
import LanguageSelector from "../components/LanguageSelector";

const STREAM_API_KEY = import.meta.env.VITE_STREAM_API_KEY;

const ChatPage = () => {
  const { id: targetUserId } = useParams();

  const [chatClient, setChatClient] = useState(null);
  const [channel, setChannel] = useState(null);
  const [loading, setLoading] = useState(true);

  const { authUser } = useAuthUser();

  const { data: tokenData } = useQuery({
    queryKey: ["streamToken"],
    queryFn: getStreamToken,
    enabled: !!authUser,
  });

  useEffect(() => {
    const initChat = async () => {
      if (!tokenData?.token || !authUser) return;

      try {
        console.log("Initializing stream chat client...");

        const client = StreamChat.getInstance(STREAM_API_KEY);

        await client.connectUser(
          {
            id: authUser._id,
            name: authUser.FullName,
            image: authUser.profilePic,
          },
          tokenData.token
        );

        const channelId = [authUser._id, targetUserId].sort().join("-");

        const currChannel = client.channel("messaging", channelId, {
          members: [authUser._id, targetUserId],
        });

        await currChannel.watch();

        setChatClient(client);
        setChannel(currChannel);
      } catch (error) {
        console.error("Error initializing chat:", error);
        toast.error("Could not connect to chat. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    initChat();
  }, [tokenData, authUser, targetUserId]);

  const handleVideoCall = () => {
    if (channel) {
      const callId = channel.id;
      const callUrl = `${window.location.origin}/call/${callId}`;
      channel.sendMessage({
        text: `📹 I've started a video call. Join me here: ${callUrl}`,
      });
      toast.success("Video call link sent!");
    }
  };

  if (loading || !chatClient || !channel) return <ChatLoader />;

  return (
    <div className="h-[93vh]">
      <Chat client={chatClient}>
        {/*
          Channel with no custom reactionOptions/messageActions —
          Stream's defaults handle emoji reactions, reply, pin,
          mark as unread, flag, mute out of the box in v9+
        */}
        <Channel channel={channel}>
          <div className="w-full relative">
            <Window>
              <div className="flex items-center justify-between px-4 py-2 bg-base-200 border-b border-base-300 z-10">
                <CallButton handleVideoCall={handleVideoCall} />
                <LanguageSelector />
              </div>
              <ChannelHeader />
              {/*
                TranslatedMessage = MessageSimple + MessageText override.
                Reactions, reply, pin, flag, mute all come from MessageSimple.
                Only the text portion is swapped for translation display.
              */}
              <MessageList Message={TranslatedMessage} />
              <MessageInput focus />
            </Window>
          </div>
          {/* Thread is required for Reply to open its panel */}
          <Thread />
        </Channel>
      </Chat>
    </div>
  );
};

export default ChatPage;

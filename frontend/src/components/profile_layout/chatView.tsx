import { useEffect, useRef, useState } from "react";
import { LuArrowLeft, LuSend } from "react-icons/lu";
import { supabase } from "../../lib/supabase";
import { getMessages, sendMessage, type Chat, type Message } from "./inboxApi";

const cell = "grid w-16 shrink-0 cursor-pointer place-items-center disabled:cursor-wait md:w-20";

type Props = { chat: Chat; onBack: () => void; onOpenProfile: (username: string) => void };

export default function ChatView({ chat, onBack, onOpenProfile }: Props) {
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const end = useRef<HTMLLIElement>(null);

  // adds each message only once (our own also come back through realtime)
  const add = (list: Message[]) =>
    setMessages((all) => {
      const old = all ?? [];
      return [...old, ...list.filter((m) => !old.some((o) => o.id === m.id))].sort((a, b) =>
        a.created_at.localeCompare(b.created_at),
      );
    });

  useEffect(() => {
    getMessages(chat.id)
      .then(add)
      .catch(() => setError("Couldn't load messages. Go back and try again."));
    const channel = supabase
      .channel(`chat-${chat.id}-${Math.random()}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `chat_id=eq.${chat.id}` },
        (payload) => add([payload.new as Message]),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [chat.id]);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [messages]);

  const send = async () => {
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    setError("");
    try {
      add([await sendMessage(chat.id, body)]);
      setText("");
    } catch {
      setError("Message not sent. Try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    // same column as the feed
    <section className="mx-auto flex h-[calc(100dvh-4rem)] w-full flex-col md:h-[calc(100dvh-5rem)] md:w-3/7 md:border-x">
      <div className="flex h-16 shrink-0 border-b md:h-20">
        <button type="button" aria-label="Back to inbox" title="Back" onClick={onBack} className={`${cell} border-r`}>
          <LuArrowLeft size={24} />
        </button>
        <button
          type="button"
          title="Open profile"
          onClick={() => onOpenProfile(chat.person.username)}
          className="flex min-w-0 flex-1 cursor-pointer text-left"
        >
          <img src={chat.person.avatar} alt="" className="h-full w-16 shrink-0 border-r object-cover md:w-20" />
          <span className="flex min-w-0 flex-1 flex-col justify-center px-4">
            <span className="truncate font-bold">{chat.person.name}</span>
            <span className="truncate text-sm">@{chat.person.username}</span>
          </span>
        </button>
      </div>

      {/* one row per message */}
      <ul className="flex-1 overflow-y-auto wrap-break-word">
        {messages?.length === 0 && <li className="p-6">No messages yet. Write the first one.</li>}
        {messages?.map((m) => {
          const theirs = m.sender_id === chat.person.id;
          return (
            <li key={m.id} className="border-b px-6 py-3">
              <p className={`font-bold ${theirs ? "" : "text-blue"}`}>{theirs ? chat.person.name : "You"}</p>
              <p className="whitespace-pre-wrap">{m.text}</p>
            </li>
          );
        })}
        <li ref={end} aria-hidden />
      </ul>

      {error && <p role="alert" className="shrink-0 border-t px-4 py-2 font-bold text-red">{error}</p>}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
        className="flex h-16 shrink-0 border-t md:h-20"
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={4000}
          placeholder="Write a message"
          aria-label="Write a message"
          className="min-w-0 flex-1 border-r border-b-2 border-b-transparent bg-transparent px-6 outline-none placeholder:text-current focus:border-b-blue"
        />
        <button type="submit" aria-label="Send" disabled={sending} className={cell}>
          <LuSend size={24} />
        </button>
      </form>
    </section>
  );
}
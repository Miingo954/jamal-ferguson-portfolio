"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { AiConnect } from "@tensorpass/aiconnect";
import { AiConnectProvider, ConnectButton, useAiChat, useAiConnect } from "@tensorpass/aiconnect-react";
import "@tensorpass/aiconnect-react/styles.css";
import { LITTLE_JAM_SYSTEM_PROMPT } from "../lib/little-jam-context";

type Activity = "idle" | "thinking" | "speaking";
type Props = { onActivityChange: (activity: Activity) => void };

// The SDK listens for wallet announcements over the life of a page. Reuse one
// browser client rather than adding listeners every time Little Jam is opened.
let browserClient: AiConnect | undefined;
function getClient() {
  return (browserClient ??= new AiConnect({
    siteKey: process.env.NEXT_PUBLIC_TENSORPASS_SITE_KEY,
    signInCallback: `${window.location.origin}/tensorpass/callback`,
    freeAnswers: false,
  }));
}

const CHAT_OPTIONS = {
  system: LITTLE_JAM_SYSTEM_PROMPT,
  guards: {
    scope: "Jamal Ferguson's public portfolio, projects and professional experience",
    maxInputLength: 1_000,
    allowedLinkHosts: ["jamalferguson.dev", "github.com"],
    allowedEmails: ["jamal.ferguson1990@gmail.com"],
  },
  foreignAddresses: "text" as const,
};

function WalletConversation({ onActivityChange }: Props) {
  const { client, state, isPickerOpen } = useAiConnect();
  const { turns, send, stop, reset, busy, error, connected } = useAiChat(CHAT_OPTIONS);
  const [connectionError, setConnectionError] = useState("");
  const [disconnecting, setDisconnecting] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const hadAnswer = useRef(false);
  const lastAnswer = turns.at(-1)?.answer ?? "";
  const hasAnswer = Boolean(lastAnswer);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [turns, busy, error]);

  useEffect(() => {
    if (connected && !isPickerOpen) inputRef.current?.focus();
  }, [connected, isPickerOpen]);

  useEffect(() => {
    if (busy) {
      hadAnswer.current = false;
      onActivityChange("thinking");
      return;
    }
    if (hasAnswer && !hadAnswer.current) {
      hadAnswer.current = true;
      onActivityChange("speaking");
      const timer = window.setTimeout(() => onActivityChange("idle"), 2600);
      return () => window.clearTimeout(timer);
    }
    onActivityChange("idle");
  }, [busy, hasAnswer, onActivityChange]);

  useEffect(() => () => onActivityChange("idle"), [onActivityChange]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !connected || disconnecting) return;
    const form = event.currentTarget;
    const question = String(new FormData(form).get("message") ?? "").trim();
    if (!question || question.length > 1_000) return;
    form.reset();
    await send(question);
    inputRef.current?.focus();
  }

  async function handleDisconnect() {
    setConnectionError("");
    setDisconnecting(true);
    try {
      await client.disconnect();
      reset();
    } catch {
      setConnectionError("Couldn't disconnect your AI. Please try again.");
    } finally {
      setDisconnecting(false);
    }
  }

  return (
    <>
      <div className="little-jam-chat__connection">
        {state.status === "connected" ? (
          <>
            <span role="status">Connected · {state.providerName}</span>
            <button type="button" onClick={() => void handleDisconnect()} disabled={busy || disconnecting}>
              {disconnecting ? "Disconnecting…" : "Disconnect"}
            </button>
          </>
        ) : (
          <>
            <span role="status">{state.status === "checking" ? "Checking for AI Wallet…" : "Connect your own AI to chat."}</span>
            <ConnectButton />
          </>
        )}
      </div>
      <div ref={listRef} className="little-jam-chat__messages little-jam-chat__messages--wallet" aria-live="polite">
        <p className="little-jam-message little-jam-message--assistant">
          Hey! Same Little Jam, powered by your own AI account. Ask me about Jamal’s work, projects, or skills.
        </p>
        {turns.map((turn, index) => (
          <div className="little-jam-chat__turn" key={index}>
            <div className="little-jam-message-row little-jam-message-row--user">
              <p className="little-jam-message little-jam-message--user">{turn.question}</p>
            </div>
            {turn.answer && <p className="little-jam-message little-jam-message--assistant">{turn.answer}</p>}
            {turn.stopped && <small>Answer stopped.</small>}
          </div>
        ))}
        {busy && !lastAnswer && <p className="little-jam-message is-pending">Thinking…</p>}
        {error && <p className="little-jam-chat__error" role="alert">{error}</p>}
        {connectionError && <p className="little-jam-chat__error" role="alert">{connectionError}</p>}
        {turns.length > 0 && !busy && (
          <button className="little-jam-chat__reset" type="button" onClick={reset}>New chat</button>
        )}
      </div>
      <form className="little-jam-chat__form" onSubmit={handleSubmit}>
        <label className="sr-only" htmlFor="little-jam-wallet-message">Message Little Jam using your AI</label>
        <input
          ref={inputRef}
          id="little-jam-wallet-message"
          name="message"
          maxLength={1_000}
          autoComplete="off"
          placeholder={connected ? "Ask about Jamal…" : "Connect your AI first…"}
          disabled={!connected || busy || disconnecting}
          required
        />
        {busy ? (
          <button type="button" onClick={stop}>Stop</button>
        ) : (
          <button type="submit" disabled={!connected || disconnecting}>Send</button>
        )}
      </form>
      <small>Powered by TensorPass AI Connect. Questions go to your connected AI provider, not Little Jam’s hosted chat. Your provider’s terms and usage apply.</small>
    </>
  );
}

export default function LittleJamWalletChat(props: Props) {
  return (
    <AiConnectProvider client={getClient()} locale="en">
      <WalletConversation {...props} />
    </AiConnectProvider>
  );
}

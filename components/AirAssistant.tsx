
"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { Bot, Send, User, LoaderCircle } from "lucide-react";

export interface HouseholdProfile {
  hasChildren: boolean;
  hasOlderAdults: boolean;
  respiratoryOrHeartSensitivity: boolean;
  hasDailyCommute: boolean;
  commuteMethod: string;
}

interface AirAssistantProps {
  location: string;
  aqiStatus: string;
  airData: {
    european_aqi: number;
    pm2_5: number;
    pm10: number;
    nitrogen_dioxide: number;
    ozone: number;
  };
  hourlyForecast: {
    time: string;
    pm2_5: number;
    european_aqi: number;
  }[];
  bestOutdoorHours: {
    time: string;
    pm2_5: number;
    european_aqi: number;
  }[];
  lifestyle: HouseholdProfile;
}

interface Message {
  role: "user" | "assistant";
  content: string;
}

export default function AirAssistant({
  location,
  aqiStatus,
  airData,
  hourlyForecast,
  bestOutdoorHours,
  lifestyle,
}: AirAssistantProps) {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);

  async function sendMessage(text?: string) {
    const userQuestion = (text ?? question).trim();

    if (!userQuestion || loading) return;

    setMessages((previous) => [
      ...previous,
      { role: "user", content: userQuestion },
    ]);

    setQuestion("");
    setLoading(true);

    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          location,
          question: userQuestion,
          airData,
          aqiStatus,
          hourlyForecast,
          bestOutdoorHours,
          lifestyle,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Assistant request failed.");
      }

      setMessages((previous) => [
        ...previous,
        { role: "assistant", content: data.answer },
      ]);
    } catch (error) {
      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content:
            error instanceof Error
              ? error.message
              : "Unable to reach the assistant. Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  const suggestions = [
    "Can my children play outside today?",
    "How can I improve indoor air quality?",
    "Suggest a cleaner daily commute.",
  ];

  return (
    <section className="rounded-2xl border border-[var(--border)] bg-white p-5 shadow-sm">
      <div className="mb-5 flex items-center gap-3">
        <div className="rounded-xl bg-[var(--green-light)] p-3">
          <Bot className="h-6 w-6 text-[var(--green)]" />
        </div>

        <div>
          <h2 className="text-lg font-bold">
            BreatheWise AI Assistant
          </h2>

          <p className="text-sm text-[var(--muted)]">
            Powered by Google Gemini · Personalised air-quality guidance
          </p>
        </div>
      </div>

      {messages.length === 0 && (
        <div className="mb-5">
          <p className="mb-3 text-sm text-[var(--muted)]">
            Ask about the air quality around you.
          </p>

          <div className="flex flex-wrap gap-2">
            {suggestions.map((suggestion) => (
              <button
                key={suggestion}
                onClick={() => sendMessage(suggestion)}
                disabled={loading}
                className="rounded-full border border-[var(--border)] px-3 py-2 text-left text-sm hover:bg-[var(--green-light)]"
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mb-4 max-h-[420px] space-y-4 overflow-y-auto">
        {messages.map((message, index) => (
          <div
            key={index}
            className={`flex gap-3 ${
              message.role === "user"
                ? "justify-end"
                : "justify-start"
            }`}
          >
            {message.role === "assistant" && (
              <Bot className="mt-1 h-5 w-5 shrink-0 text-[var(--green)]" />
            )}

            <div
              className={`max-w-[88%] rounded-2xl p-3 text-sm leading-6 ${
                message.role === "user"
                  ? "whitespace-pre-wrap bg-[var(--green)] text-white"
                  : "bg-[#f1f5f1] text-[var(--foreground)]"
              }`}
            >
              {message.role === "assistant" ? (
                <div className="space-y-3 break-words">
                  <ReactMarkdown
                    components={{
                      h1: ({ children }) => (
                        <h3 className="text-base font-bold">
                          {children}
                        </h3>
                      ),
                      h2: ({ children }) => (
                        <h3 className="text-base font-bold">
                          {children}
                        </h3>
                      ),
                      h3: ({ children }) => (
                        <h3 className="text-sm font-bold text-[var(--green-dark)]">
                          {children}
                        </h3>
                      ),
                      p: ({ children }) => (
                        <p className="leading-6">{children}</p>
                      ),
                      strong: ({ children }) => (
                        <strong className="font-bold text-[var(--green-dark)]">
                          {children}
                        </strong>
                      ),
                      ul: ({ children }) => (
                        <ul className="ml-5 list-disc space-y-1">
                          {children}
                        </ul>
                      ),
                      ol: ({ children }) => (
                        <ol className="ml-5 list-decimal space-y-1">
                          {children}
                        </ol>
                      ),
                      li: ({ children }) => (
                        <li className="pl-1">{children}</li>
                      ),
                      blockquote: ({ children }) => (
                        <blockquote className="border-l-2 border-[var(--green)] pl-3 italic text-[var(--muted)]">
                          {children}
                        </blockquote>
                      ),
                      hr: () => (
                        <hr className="border-[var(--border)]" />
                      ),
                    }}
                  >
                    {message.content}
                  </ReactMarkdown>
                </div>
              ) : (
                message.content
              )}
            </div>

            {message.role === "user" && (
              <User className="mt-1 h-5 w-5 shrink-0 text-[var(--green)]" />
            )}
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-2 text-sm text-[var(--muted)]">
            <LoaderCircle className="h-4 w-4 animate-spin" />
            BreatheWise is thinking...
          </div>
        )}
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          sendMessage();
        }}
        className="flex gap-2"
      >
        <input
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="Ask BreatheWise anything..."
          disabled={loading}
          className="min-w-0 flex-1 rounded-xl border border-[var(--border)] px-4 py-3 text-sm outline-none focus:border-[var(--green)]"
        />

        <button
          type="submit"
          disabled={loading || !question.trim()}
          className="rounded-xl bg-[var(--green)] px-4 text-white hover:bg-[var(--green-dark)] disabled:opacity-50"
          aria-label="Send message"
        >
          <Send className="h-5 w-5" />
        </button>
      </form>
    </section>
  );
}

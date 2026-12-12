"use client";

import { useState } from "react";
import { ThumbsDown, ThumbsUp } from "lucide-react";
import styles from "./Blog.module.css";

type Props = { slug: string; prompt?: string; showPrompt?: boolean };

export default function BlogHelpfulFeedback({ slug, prompt = "Was this article helpful?", showPrompt = true }: Props) {
  const [vote, setVote] = useState<"yes" | "no" | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(response: "yes" | "no") {
    setBusy(true);
    setError("");
    try {
      const result = await fetch("/api/blog-feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ slug, response }),
      });
      const payload = await result.json().catch(() => ({})) as { message?: string };
      if (!result.ok) throw new Error(payload.message || "Your feedback could not be submitted. Please try again.");
      setVote(response);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Your feedback could not be submitted. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={styles.feedbackPanel} aria-label="Article feedback">
      <div className={styles.feedbackPrompt}>
        {showPrompt ? <h2>{prompt}</h2> : <span className="sr-only">Article feedback</span>}
        {vote && <p role="status">Thank you for your feedback.</p>}
        {error && <p className={styles.feedbackError} role="alert">{error}</p>}
      </div>
      {!vote && <div className={styles.feedbackActions}>
        <button type="button" onClick={() => submit("yes")} disabled={busy} aria-label="Yes, this article was helpful" aria-pressed={vote === "yes"}>
          <ThumbsUp size={17} aria-hidden="true" /> Yes
        </button>
        <button type="button" onClick={() => submit("no")} disabled={busy} aria-label="No, this article was not helpful" aria-pressed={vote === "no"}>
          <ThumbsDown size={17} aria-hidden="true" /> No
        </button>
      </div>}
    </section>
  );
}

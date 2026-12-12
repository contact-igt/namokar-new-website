"use client";

import { useState } from "react";
import { Check, Copy, Printer, Share2 } from "lucide-react";
import styles from "./Blog.module.css";

type Props = { url: string; title: string; alignment?: string };

export default function BlogShareControls({ url, title, alignment = "left" }: Props) {
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      window.prompt("Copy this article link", url);
    }
  }

  async function shareArticle() {
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        // A dismissed native share sheet is not an error; let the reader copy the link instead.
      }
    }
    await copyLink();
  }

  return (
    <section className={styles.shareControls} data-alignment={alignment} aria-label="Share this article">
      <span className={styles.shareLabel}>Share this article</span>
      <button type="button" onClick={shareArticle} className={styles.shareButton}>
        <Share2 size={16} aria-hidden="true" /> Share
      </button>
      <button type="button" onClick={copyLink} className={styles.shareButton}>
        {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
        {copied ? "Link copied" : "Copy link"}
      </button>
      <button type="button" onClick={() => window.print()} className={styles.shareButton}>
        <Printer size={16} aria-hidden="true" /> Print
      </button>
    </section>
  );
}

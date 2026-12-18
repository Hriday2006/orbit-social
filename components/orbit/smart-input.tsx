"use client";

import type { EmojiClickData } from "emoji-picker-react";
import { Theme } from "emoji-picker-react";
import { Search, Smile, X } from "lucide-react";
import dynamic from "next/dynamic";
import { KeyboardEvent, useCallback, useEffect, useRef, useState } from "react";
import { useOrbit } from "@/lib/orbit/context";

const EmojiPicker = dynamic(() => import("emoji-picker-react"), {
  ssr: false,
  loading: () => <div className="smart-picker-loading">Loading emojis...</div>
});

export type GiphyItem = {
  id: string;
  title: string;
  url: string;
  previewUrl: string;
  width: number;
  height: number;
};

type PickerMode = "emoji" | "gif" | null;

type SmartInputProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  maxLength?: number;
  multiline?: boolean;
  rows?: number;
  disabled?: boolean;
  autoFocus?: boolean;
  className?: string;
  onSubmit?: () => void;
  onFocusChange?: (active: boolean) => void;
  selectedGif?: GiphyItem | null;
  onSelectGif?: (gif: GiphyItem | null) => void;
  showInlineGifPreview?: boolean;
  hideGifButton?: boolean;
};

export function SmartInput({
  value,
  onChange,
  placeholder = "Write a message...",
  ariaLabel,
  maxLength = 4000,
  multiline = false,
  rows = 2,
  disabled = false,
  autoFocus = false,
  className = "",
  onSubmit,
  onFocusChange,
  selectedGif = null,
  onSelectGif,
  showInlineGifPreview = true,
  hideGifButton = false
}: SmartInputProps) {
  const { darkMode } = useOrbit();
  const [openPicker, setOpenPicker] = useState<PickerMode>(null);
  const [gifQuery, setGifQuery] = useState("");
  const [gifItems, setGifItems] = useState<GiphyItem[]>([]);
  const [gifLoading, setGifLoading] = useState(false);
  const [gifLoadingMore, setGifLoadingMore] = useState(false);
  const [gifNextOffset, setGifNextOffset] = useState<number | null>(null);
  const [gifError, setGifError] = useState("");

  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const scrollWrapRef = useRef<HTMLDivElement | null>(null);
  const selectionRef = useRef<{ start: number; end: number }>({ start: value.length, end: value.length });
  const gifReqSeqRef = useRef(0);

  const syncSelection = () => {
    const el = inputRef.current;
    if (!el) return;
    selectionRef.current = {
      start: el.selectionStart ?? value.length,
      end: el.selectionEnd ?? value.length
    };
  };

  useEffect(() => {
    onFocusChange?.(openPicker !== null);
  }, [onFocusChange, openPicker]);

  useEffect(() => {
    if (!openPicker) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpenPicker(null);
      }
    };
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") setOpenPicker(null);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openPicker]);

  const fetchGifs = useCallback(async (queryText: string, offsetValue: number, append: boolean) => {
    const seq = ++gifReqSeqRef.current;
    if (append) setGifLoadingMore(true);
    else setGifLoading(true);
    setGifError("");

    try {
      const params = new URLSearchParams({
        limit: "24",
        offset: String(offsetValue)
      });
      if (queryText.trim()) params.set("q", queryText.trim());
      const response = await fetch(`/api/giphy?${params.toString()}`);
      const payload = (await response.json()) as {
        items?: GiphyItem[];
        nextOffset?: number | null;
        error?: string;
      };
      if (seq !== gifReqSeqRef.current) return;

      if (!response.ok) {
        setGifError(payload.error || "Could not load GIFs.");
        if (!append) {
          setGifItems([]);
          setGifNextOffset(null);
        }
        return;
      }

      const incoming = payload.items || [];
      setGifItems((prev) => {
        if (!append) return incoming;
        const seen = new Set(prev.map((item) => item.id));
        return [...prev, ...incoming.filter((item) => !seen.has(item.id))];
      });
      setGifNextOffset(typeof payload.nextOffset === "number" ? payload.nextOffset : null);
    } catch (error) {
      if (seq !== gifReqSeqRef.current) return;
      setGifError(error instanceof Error ? error.message : "Could not load GIFs.");
    } finally {
      if (seq === gifReqSeqRef.current) {
        setGifLoading(false);
        setGifLoadingMore(false);
      }
    }
  }, []);

  useEffect(() => {
    if (openPicker !== "gif") return;
    const timer = window.setTimeout(() => {
      void fetchGifs(gifQuery, 0, false);
    }, gifQuery.trim() ? 240 : 0);
    return () => window.clearTimeout(timer);
  }, [fetchGifs, gifQuery, openPicker]);

  useEffect(() => {
    if (openPicker !== "gif" || gifNextOffset === null || gifLoadingMore || gifLoading) return;
    const root = scrollWrapRef.current;
    const target = sentinelRef.current;
    if (!root || !target || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          void fetchGifs(gifQuery, gifNextOffset, true);
        }
      },
      { root, rootMargin: "120px" }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [fetchGifs, gifLoading, gifLoadingMore, gifNextOffset, gifQuery, openPicker]);

  const handleEmojiClick = (emojiData: EmojiClickData) => {
    const start = Math.max(0, Math.min(selectionRef.current.start, value.length));
    const end = Math.max(start, Math.min(selectionRef.current.end, value.length));
    const inserted = emojiData.emoji;
    const candidate = value.slice(0, start) + inserted + value.slice(end);
    const nextValue = maxLength && candidate.length > maxLength ? candidate.slice(0, maxLength) : candidate;
    const nextCursor = Math.min(nextValue.length, start + inserted.length);

    selectionRef.current = { start: nextCursor, end: nextCursor };
    onChange(nextValue);

    window.requestAnimationFrame(() => {
      const el = inputRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(nextCursor, nextCursor);
      }
    });
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (!onSubmit) return;
    if (!multiline && event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      setOpenPicker(null);
      onSubmit();
    } else if (multiline && event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      setOpenPicker(null);
      onSubmit();
    }
  };

  const assignRef = (node: HTMLInputElement | HTMLTextAreaElement | null) => {
    inputRef.current = node;
  };

  return (
    <div className={`smart-input-wrap ${multiline ? "multiline" : "single"} ${className}`} ref={containerRef}>
      {showInlineGifPreview && selectedGif && (
        <div className="smart-gif-preview">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={selectedGif.previewUrl || selectedGif.url} alt={selectedGif.title || "Selected GIF"} />
          <button
            type="button"
            className="smart-gif-remove"
            onClick={() => onSelectGif?.(null)}
            aria-label="Remove selected GIF"
          >
            <X size={13} />
          </button>
        </div>
      )}

      <div className="smart-input-row">
        {multiline ? (
          <textarea
            ref={assignRef}
            className="smart-input-field"
            value={value}
            rows={rows}
            maxLength={maxLength}
            disabled={disabled}
            autoFocus={autoFocus}
            placeholder={placeholder}
            aria-label={ariaLabel || placeholder}
            onChange={(event) => {
              onChange(event.target.value);
              selectionRef.current = {
                start: event.target.selectionStart ?? event.target.value.length,
                end: event.target.selectionEnd ?? event.target.value.length
              };
            }}
            onClick={syncSelection}
            onKeyUp={syncSelection}
            onSelect={syncSelection}
            onFocus={() => onFocusChange?.(true)}
            onBlur={() => {
              if (!openPicker) onFocusChange?.(false);
            }}
            onKeyDown={handleKeyDown}
          />
        ) : (
          <input
            ref={assignRef}
            type="text"
            className="smart-input-field"
            value={value}
            maxLength={maxLength}
            disabled={disabled}
            autoFocus={autoFocus}
            placeholder={placeholder}
            aria-label={ariaLabel || placeholder}
            onChange={(event) => {
              onChange(event.target.value);
              selectionRef.current = {
                start: event.target.selectionStart ?? event.target.value.length,
                end: event.target.selectionEnd ?? event.target.value.length
              };
            }}
            onClick={syncSelection}
            onKeyUp={syncSelection}
            onSelect={syncSelection}
            onFocus={() => onFocusChange?.(true)}
            onBlur={() => {
              if (!openPicker) onFocusChange?.(false);
            }}
            onKeyDown={handleKeyDown}
          />
        )}

        <div className="smart-input-actions">
          <button
            type="button"
            className={`smart-tool-btn ${openPicker === "emoji" ? "active" : ""}`}
            disabled={disabled}
            aria-label="Open emoji picker"
            aria-expanded={openPicker === "emoji"}
            onClick={() => {
              syncSelection();
              setOpenPicker((prev) => (prev === "emoji" ? null : "emoji"));
            }}
          >
            <Smile size={16} />
          </button>

          {!hideGifButton && onSelectGif && (
            <button
              type="button"
              className={`smart-tool-btn smart-gif-btn ${openPicker === "gif" ? "active" : ""}`}
              disabled={disabled}
              aria-label="Open GIF picker"
              aria-expanded={openPicker === "gif"}
              onClick={() => setOpenPicker((prev) => (prev === "gif" ? null : "gif"))}
            >
              GIF
            </button>
          )}
        </div>
      </div>

      {openPicker === "emoji" && (
        <div className="smart-picker-popover emoji-popover" role="dialog" aria-label="Emoji picker">
          <EmojiPicker
            theme={darkMode ? Theme.DARK : Theme.LIGHT}
            onEmojiClick={handleEmojiClick}
            width="100%"
            height={340}
            lazyLoadEmojis
            searchPlaceholder="Search emoji..."
            previewConfig={{ showPreview: false }}
          />
        </div>
      )}

      {openPicker === "gif" && (
        <div className="smart-picker-popover gif-popover" role="dialog" aria-label="GIF picker">
          <div className="gif-search-bar">
            <Search size={14} />
            <input
              type="text"
              autoFocus
              value={gifQuery}
              onChange={(event) => setGifQuery(event.target.value)}
              placeholder="Search GIPHY..."
              aria-label="Search GIFs"
            />
            {gifQuery && (
              <button type="button" onClick={() => setGifQuery("")} aria-label="Clear GIF search">
                <X size={13} />
              </button>
            )}
          </div>

          <div className="gif-grid-scroll" ref={scrollWrapRef}>
            {gifLoading && !gifItems.length ? (
              <p className="gif-status">Loading {gifQuery.trim() ? "GIFs" : "trending GIFs"}...</p>
            ) : gifError ? (
              <p className="gif-status gif-error">{gifError}</p>
            ) : gifItems.length ? (
              <>
                <div className="gif-grid">
                  {gifItems.map((gif) => (
                    <button
                      type="button"
                      key={gif.id}
                      className="gif-tile"
                      aria-label={gif.title || "Select GIF"}
                      onClick={() => {
                        onSelectGif?.(gif);
                        setOpenPicker(null);
                      }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={gif.previewUrl || gif.url} alt={gif.title || "GIF"} loading="lazy" />
                    </button>
                  ))}
                </div>
                <div ref={sentinelRef} className="gif-sentinel" aria-hidden="true" />
                {gifLoadingMore && <p className="gif-status">Loading more GIFs...</p>}
              </>
            ) : (
              <p className="gif-status">No GIFs matched your search.</p>
            )}
          </div>

          <div className="giphy-attribution">Powered by GIPHY</div>
        </div>
      )}
    </div>
  );
}

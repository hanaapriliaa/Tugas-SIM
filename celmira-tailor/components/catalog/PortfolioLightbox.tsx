"use client";

import { useEffect, useRef } from "react";
import { ArrowLeft, ArrowRight, CloseIcon } from "@/components/ui/icons";
import type { PortfolioPhotoItem } from "@/lib/catalog-content";

type PortfolioLightboxProps = {
  photos: readonly PortfolioPhotoItem[];
  activeIndex: number | null;
  onClose: () => void;
  onChangeIndex: (nextIndex: number) => void;
};

export function PortfolioLightbox({
  photos,
  activeIndex,
  onClose,
  onChangeIndex,
}: PortfolioLightboxProps) {
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    if (activeIndex === null) return;
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      } else if (event.key === "ArrowLeft" && activeIndex !== null) {
        event.preventDefault();
        onChangeIndex((activeIndex - 1 + photos.length) % photos.length);
      } else if (event.key === "ArrowRight" && activeIndex !== null) {
        event.preventDefault();
        onChangeIndex((activeIndex + 1) % photos.length);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeIndex, onChangeIndex, onClose, photos.length]);

  if (activeIndex === null) return null;
  const photo = photos[activeIndex];
  if (!photo) return null;

  return (
    <div
      aria-label="Pratinjau foto portofolio"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/90 p-4 backdrop-blur-xs"
      onClick={onClose}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const delta = e.changedTouches[0].clientX - touchStartX.current;
        touchStartX.current = null;
        if (Math.abs(delta) > 40) {
          if (delta > 0) {
            onChangeIndex((activeIndex - 1 + photos.length) % photos.length);
          } else {
            onChangeIndex((activeIndex + 1) % photos.length);
          }
        }
      }}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0].clientX;
      }}
      role="dialog"
    >
      <div
        className="relative flex max-h-[90vh] w-full max-w-3xl flex-col items-center gap-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex w-full items-center justify-between text-xs text-white/85">
          <span>
            {activeIndex + 1} / {photos.length}
          </span>
          <button
            aria-label="Tutup pratinjau"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 motion-reduce:transition-none"
            onClick={onClose}
            ref={closeButtonRef}
            type="button"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        <div className="relative flex w-full items-center justify-center">
          <button
            aria-label="Foto sebelumnya"
            className="absolute left-2 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full bg-ink/70 text-white transition-colors hover:bg-ink motion-reduce:transition-none"
            onClick={() =>
              onChangeIndex((activeIndex - 1 + photos.length) % photos.length)
            }
            type="button"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            alt={photo.alt}
            className="max-h-[75vh] w-auto rounded-2xl object-contain"
            src={photo.src}
          />

          <button
            aria-label="Foto berikutnya"
            className="absolute right-2 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full bg-ink/70 text-white transition-colors hover:bg-ink motion-reduce:transition-none"
            onClick={() => onChangeIndex((activeIndex + 1) % photos.length)}
            type="button"
          >
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>

        {photo.caption ? (
          <p className="max-w-xl text-center text-xs leading-relaxed text-white/90">
            {photo.caption}
          </p>
        ) : null}
      </div>
    </div>
  );
}

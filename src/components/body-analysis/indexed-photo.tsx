"use client";

import React, { useEffect, useState } from "react";
import { ImageOff } from "lucide-react";
import { photoStorageRepository } from "@/lib/storage/photo-storage";

interface IndexedPhotoProps {
  blobId: string;
  alt: string;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Loads a compressed binary image Blob from IndexedDB and safely manages
 * the lifecycle of its browser ObjectURL.
 */
export function IndexedPhoto({
  blobId,
  alt,
  className = "h-full w-full object-cover",
  style,
}: IndexedPhotoProps) {
  const [url, setUrl] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;

    photoStorageRepository
      .getBlob(blobId)
      .then((blob) => {
        if (!active) return;
        if (!blob) {
          setMissing(true);
          return;
        }
        createdUrl = URL.createObjectURL(blob);
        setUrl(createdUrl);
        setMissing(false);
      })
      .catch(() => {
        if (active) setMissing(true);
      });

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [blobId]);

  if (missing) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[#101215] text-[#667085]">
        <ImageOff className="h-5 w-5" />
        <span className="mt-1 text-[10px]">Image unavailable</span>
      </div>
    );
  }

  if (!url) {
    return (
      <div className="h-full w-full animate-pulse bg-[#181c22]" aria-hidden />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt={alt} className={className} style={style} />
  );
}

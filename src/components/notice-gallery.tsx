import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function NoticeGallery({
  images,
  alt,
  previousLabel,
  nextLabel,
  className = "",
  imageClassName = "",
}: {
  images: string[];
  alt: string;
  previousLabel: string;
  nextLabel: string;
  className?: string;
  imageClassName?: string;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  if (images.length === 0) return null;

  const index = Math.min(activeIndex, images.length - 1);
  const move = (offset: number) => {
    setActiveIndex((current) => (current + offset + images.length) % images.length);
  };

  return (
    <div className={`notice-gallery ${className}`}>
      <img
        className={imageClassName}
        src={images[index]}
        alt={`${alt} · ${index + 1}`}
        loading="lazy"
      />
      {images.length > 1 && (
        <>
          <button
            type="button"
            className="gallery-arrow gallery-previous"
            aria-label={previousLabel}
            onClick={() => move(-1)}
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            className="gallery-arrow gallery-next"
            aria-label={nextLabel}
            onClick={() => move(1)}
          >
            <ChevronRight size={18} />
          </button>
          <span className="gallery-count" aria-live="polite">
            {index + 1} / {images.length}
          </span>
        </>
      )}
    </div>
  );
}

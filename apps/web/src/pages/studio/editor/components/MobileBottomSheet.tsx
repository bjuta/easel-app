import { useState, useRef, useEffect, useCallback } from "react";
import { X, GripHorizontal } from "lucide-react";

interface MobileBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  height?: "small" | "medium" | "large" | "full";
}

const HEIGHT_CLASSES: Record<string, string> = {
  small: "h-[35vh]",
  medium: "h-[55vh]",
  large: "h-[75vh]",
  full: "h-[92vh]",
};

export default function MobileBottomSheet({
  isOpen,
  onClose,
  title,
  children,
  height = "medium",
}: MobileBottomSheetProps) {
  const [translateY, setTranslateY] = useState(100);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartY = useRef(0);
  const currentTranslate = useRef(100);
  const sheetRef = useRef<HTMLDivElement>(null);

  // Animate in/out
  useEffect(() => {
    if (isOpen) {
      requestAnimationFrame(() => setTranslateY(0));
    } else {
      setTranslateY(100);
    }
  }, [isOpen]);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    setIsDragging(true);
    dragStartY.current = e.touches[0].clientY;
    currentTranslate.current = translateY;
  }, [translateY]);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!isDragging) return;
    const delta = e.touches[0].clientY - dragStartY.current;
    const newTranslate = Math.max(0, currentTranslate.current + (delta / window.innerHeight) * 100);
    setTranslateY(newTranslate);
  }, [isDragging]);

  const handleTouchEnd = useCallback(() => {
    setIsDragging(false);
    if (translateY > 30) {
      onClose();
    } else {
      setTranslateY(0);
    }
  }, [translateY, onClose]);

  // Close on backdrop tap
  const handleBackdropTap = (e: React.MouseEvent | React.TouchEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  if (!isOpen && translateY >= 100) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex flex-col justify-end"
      onClick={handleBackdropTap}
      onTouchStart={handleBackdropTap as unknown as React.TouchEventHandler<HTMLDivElement>}
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40 transition-opacity"
        style={{ opacity: isOpen ? 1 - translateY / 100 : 0 }}
        onClick={onClose}
      />

      {/* Sheet */}
      <div
        ref={sheetRef}
        className={`relative z-10 bg-white rounded-t-2xl shadow-[0_-8px_32px_rgba(0,0,0,0.15)] flex flex-col overflow-hidden ${HEIGHT_CLASSES[height]}`}
        style={{
          transform: `translateY(${translateY}%)`,
          transition: isDragging ? "none" : "transform 0.3s cubic-bezier(0.32,0.72,0,1)",
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* Drag handle */}
        <div className="flex items-center justify-center pt-3 pb-1 shrink-0">
          <div className="w-10 h-1 rounded-full bg-gray-300" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-4 py-2 shrink-0 border-b border-gray-100">
          <h3 className="text-sm font-semibold font-inter text-ink-black">{title}</h3>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center bg-gray-100 text-gray-500 hover:bg-gray-200 transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-4">
          {children}
        </div>
      </div>
    </div>
  );
}
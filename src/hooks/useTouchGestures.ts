import { useRef, useCallback, useEffect, useState } from "react";

interface TouchGestureState {
  scale: number;
  translateX: number;
  translateY: number;
}

interface UseTouchGesturesOptions {
  minScale?: number;
  maxScale?: number;
  onTap?: () => void;
  onDoubleTap?: () => void;
}

export function useTouchGestures(options: UseTouchGesturesOptions = {}) {
  const { minScale = 0.5, maxScale = 3, onTap, onDoubleTap } = options;
  const containerRef = useRef<HTMLDivElement>(null);
  const [transform, setTransform] = useState<TouchGestureState>({
    scale: 1,
    translateX: 0,
    translateY: 0,
  });

  const touchState = useRef<{
    isDragging: boolean;
    startX: number;
    startY: number;
    initialTranslateX: number;
    initialTranslateY: number;
    lastTapTime: number;
    pinchStartDistance: number;
    pinchStartScale: number;
    pointers: Map<number, { x: number; y: number }>;
  }>({
    isDragging: false,
    startX: 0,
    startY: 0,
    initialTranslateX: 0,
    initialTranslateY: 0,
    lastTapTime: 0,
    pinchStartDistance: 0,
    pinchStartScale: 1,
    pointers: new Map(),
  });

  const getDistance = useCallback((p1: { x: number; y: number }, p2: { x: number; y: number }) => {
    return Math.hypot(p2.x - p1.x, p2.y - p1.y);
  }, []);

  const handleTouchStart = useCallback((e: TouchEvent) => {
    const state = touchState.current;
    const container = containerRef.current;
    if (!container) return;

    // Track all pointers
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      state.pointers.set(t.identifier, { x: t.clientX, y: t.clientY });
    }

    if (state.pointers.size === 1) {
      // Single touch - potential drag or tap
      const touch = e.changedTouches[0];
      state.isDragging = true;
      state.startX = touch.clientX;
      state.startY = touch.clientY;
      state.initialTranslateX = transform.translateX;
      state.initialTranslateY = transform.translateY;

      // Detect double tap
      const now = Date.now();
      if (now - state.lastTapTime < 300 && onDoubleTap) {
        onDoubleTap();
        state.lastTapTime = 0;
      } else {
        state.lastTapTime = now;
      }
    } else if (state.pointers.size === 2) {
      // Pinch start
      state.isDragging = false;
      const pts = Array.from(state.pointers.values());
      state.pinchStartDistance = getDistance(pts[0], pts[1]);
      state.pinchStartScale = transform.scale;
    }
  }, [transform, onDoubleTap]);

  const handleTouchMove = useCallback((e: TouchEvent) => {
    e.preventDefault();
    const state = touchState.current;

    // Update pointer positions
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      state.pointers.set(t.identifier, { x: t.clientX, y: t.clientY });
    }

    if (state.pointers.size === 1 && state.isDragging) {
      const touch = Array.from(state.pointers.values())[0];
      const dx = touch.x - state.startX;
      const dy = touch.y - state.startY;

      setTransform((prev) => ({
        ...prev,
        translateX: state.initialTranslateX + dx,
        translateY: state.initialTranslateY + dy,
      }));
    } else if (state.pointers.size === 2) {
      const pts = Array.from(state.pointers.values());
      const distance = getDistance(pts[0], pts[1]);
      if (state.pinchStartDistance > 0) {
        const scale = Math.min(
          maxScale,
          Math.max(minScale, state.pinchStartScale * (distance / state.pinchStartDistance))
        );
        setTransform((prev) => ({ ...prev, scale }));
      }
    }
  }, [minScale, maxScale, getDistance]);

  const handleTouchEnd = useCallback((e: TouchEvent) => {
    const state = touchState.current;

    // Remove ended pointers
    for (let i = 0; i < e.changedTouches.length; i++) {
      state.pointers.delete(e.changedTouches[i].identifier);
    }

    if (state.pointers.size === 0) {
      state.isDragging = false;

      // Simple tap detection
      const touch = e.changedTouches[0];
      if (touch) {
        const dx = Math.abs(touch.clientX - state.startX);
        const dy = Math.abs(touch.clientY - state.startY);
        if (dx < 10 && dy < 10 && onTap) {
          onTap();
        }
      }
    }
  }, [onTap]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    container.addEventListener("touchstart", handleTouchStart, { passive: true });
    container.addEventListener("touchmove", handleTouchMove, { passive: false });
    container.addEventListener("touchend", handleTouchEnd, { passive: true });

    return () => {
      container.removeEventListener("touchstart", handleTouchStart);
      container.removeEventListener("touchmove", handleTouchMove);
      container.removeEventListener("touchend", handleTouchEnd);
    };
  }, [handleTouchStart, handleTouchMove, handleTouchEnd]);

  return { containerRef, transform, setTransform };
}
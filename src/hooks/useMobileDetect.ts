import { useState, useEffect, useCallback } from "react";

export interface MobileDetect {
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  isTouch: boolean;
  viewportWidth: number;
  viewportHeight: number;
  orientation: "portrait" | "landscape";
}

const MOBILE_BREAKPOINT = 768;
const TABLET_BREAKPOINT = 1024;

export function useMobileDetect(): MobileDetect {
  const [state, setState] = useState<MobileDetect>(() => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const isMobile = vw < MOBILE_BREAKPOINT;
    const isTablet = vw >= MOBILE_BREAKPOINT && vw < TABLET_BREAKPOINT;
    return {
      isMobile,
      isTablet,
      isDesktop: !isMobile && !isTablet,
      isTouch: "ontouchstart" in window || navigator.maxTouchPoints > 0,
      viewportWidth: vw,
      viewportHeight: vh,
      orientation: vw > vh ? "landscape" : "portrait",
    };
  });

  const handleResize = useCallback(() => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const isMobile = vw < MOBILE_BREAKPOINT;
    const isTablet = vw >= MOBILE_BREAKPOINT && vw < TABLET_BREAKPOINT;
    setState({
      isMobile,
      isTablet,
      isDesktop: !isMobile && !isTablet,
      isTouch: "ontouchstart" in window || navigator.maxTouchPoints > 0,
      viewportWidth: vw,
      viewportHeight: vh,
      orientation: vw > vh ? "landscape" : "portrait",
    });
  }, []);

  useEffect(() => {
    window.addEventListener("resize", handleResize);
    window.addEventListener("orientationchange", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("orientationchange", handleResize);
    };
  }, [handleResize]);

  return state;
}
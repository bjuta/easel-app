import { useEffect, useState } from "react";

const COLORS = [
  "#22c55e",
  "#171717",
  "#f59e0b",
  "#ef4444",
  "#3b82f6",
  "#a855f7",
  "#ec4899",
];

interface ParticleConfig {
  id: number;
  x: number;
  color: string;
  size: number;
  duration: number;
  delay: number;
  drift: number;
  rotation: number;
}

function generateParticles(count: number): ParticleConfig[] {
  return Array.from({ length: count }, (_, i) => ({
    id: i,
    x: 30 + Math.random() * 40,
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
    size: 4 + Math.random() * 7,
    duration: 1.6 + Math.random() * 1.6,
    delay: Math.random() * 0.5,
    drift: (Math.random() - 0.5) * 200,
    rotation: Math.random() * 360,
  }));
}

export default function ConfettiCelebration({ active }: { active: boolean }) {
  const [particles, setParticles] = useState<ParticleConfig[]>([]);

  useEffect(() => {
    if (active) {
      const p = generateParticles(45);
      setParticles(p);
      const t = setTimeout(() => setParticles([]), 3500);
      return () => clearTimeout(t);
    }
    setParticles([]);
  }, [active]);

  if (particles.length === 0) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-[100] overflow-hidden">
      {particles.map((p) => (
        <div
          key={p.id}
          className="absolute rounded-[1px]"
          style={{
            left: `${p.x}%`,
            top: "45%",
            width: p.size,
            height: p.size,
            backgroundColor: p.color,
            opacity: 0,
            animation: `confetti-burst ${p.duration}s ${p.delay}s ease-out forwards`,
            ["--drift" as string]: `${p.drift}px`,
            ["--rot-start" as string]: `${p.rotation}deg`,
          }}
        />
      ))}
      <style>{`
        @keyframes confetti-burst {
          0% {
            opacity: 1;
            transform: translateY(0) translateX(0) rotate(var(--rot-start, 0deg)) scale(1);
          }
          15% {
            opacity: 1;
            transform: translateY(-8vh) translateX(calc(var(--drift) * 0.1)) rotate(calc(var(--rot-start) + 90deg)) scale(1.1);
          }
          100% {
            opacity: 0;
            transform: translateY(55vh) translateX(var(--drift, 0px)) rotate(calc(var(--rot-start) + 720deg)) scale(0.6);
          }
        }
      `}</style>
    </div>
  );
}
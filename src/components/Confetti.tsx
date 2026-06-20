import { useEffect, useState } from "react";
import { motion } from "motion/react";

interface Particle {
  id: number;
  x: number;
  y: number;
  size: number;
  color: string;
  angle: number;
  speed: number;
}

export default function Confetti() {
  const [particles, setParticles] = useState<Particle[]>([]);

  useEffect(() => {
    const colors = ["#8b5cf6", "#6366f1", "#10b981", "#3b82f6", "#f43f5e", "#eab308"];
    const generated: Particle[] = Array.from({ length: 120 }).map((_, i) => ({
      id: i,
      x: Math.random() * 100, // percentage
      y: -10,
      size: Math.random() * 10 + 6,
      color: colors[Math.floor(Math.random() * colors.length)],
      angle: Math.random() * 360,
      speed: Math.random() * 3 + 2,
    }));
    setParticles(generated);
  }, []);

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-50">
      {particles.map((p) => (
        <motion.div
          key={p.id}
          className="absolute rounded"
          style={{
            left: `${p.x}%`,
            top: `${p.y}%`,
            width: p.size,
            height: p.size,
            backgroundColor: p.color,
          }}
          animate={{
            y: ["0vh", "110vh"],
            x: [`${p.x}%`, `${p.x + (Math.sin(p.id) * 15)}%`],
            rotate: [p.angle, p.angle + 720],
          }}
          transition={{
            duration: p.speed,
            ease: "easeOut",
            repeat: Infinity,
            delay: Math.random() * 1.5,
          }}
        />
      ))}
    </div>
  );
}

import React, { useEffect, useRef } from 'react';

const Snowfall = React.memo(function Snowfall({ count = 75, zIndex = 10, paused = false }) {
  const canvasRef = useRef(null);
  const flakesRef = useRef([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    flakesRef.current = Array.from({ length: count }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 3.2 + 1.1,
      speedY: Math.random() * 1.1 + 0.4,
      speedX: Math.random() * 0.6 - 0.3,
      wobble: Math.random() * Math.PI * 2,
      opacity: Math.random() * 0.65 + 0.3,
    }));

    // Render initial static frame so snowflakes are visible even if paused immediately
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const f of flakesRef.current) {
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${f.opacity})`;
      ctx.fill();
    }

    return () => {
      window.removeEventListener('resize', resize);
    };
  }, [count]);

  useEffect(() => {
    if (paused) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const f of flakesRef.current) {
        f.wobble += 0.015;
        f.y += f.speedY;
        f.x += f.speedX + Math.sin(f.wobble) * 0.45;

        if (f.y > canvas.height + 10) {
          f.y = -10;
          f.x = Math.random() * canvas.width;
        }
        if (f.x > canvas.width + 10) f.x = -10;
        if (f.x < -10) f.x = canvas.width + 10;

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${f.opacity})`;
        ctx.fill();
      }
      animId = requestAnimationFrame(draw);
    };

    animId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animId);
  }, [paused, count]);

  return (
    <canvas
      ref={canvasRef}
      style={{ zIndex }}
      className="pointer-events-none fixed inset-0 h-full w-full"
    />
  );
});

export default Snowfall;

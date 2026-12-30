import { useEffect, useRef } from 'react';
import { BIRD_SKIN_MAP } from '../game/constants';
import { drawBirdSprite } from '../game/sprites';
import type { BirdSkin, BirdSkinId } from '../game/types';

interface PixelBirdPreviewProps {
  skinId: BirdSkinId;
  skinOverride?: BirdSkin;
  scale?: number;
  animate?: boolean;
  className?: string;
}

export function PixelBirdPreview({
  skinId,
  skinOverride,
  scale = 2,
  animate = false,
  className = '',
}: PixelBirdPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 19 * scale;
    const h = 17 * scale;
    canvas.width = w;
    canvas.height = h;
    ctx.imageSmoothingEnabled = false;

    const skin = skinOverride ?? BIRD_SKIN_MAP[skinId];

    const renderFrame = (frameIndex: number) => {
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.translate(Math.floor(w / 2), Math.floor(h * 0.6));
      drawBirdSprite(ctx, frameIndex, skin, scale);
      ctx.restore();
    };

    renderFrame(1);

    if (!animate) return;
    let frame = 0;
    const id = window.setInterval(() => {
      frame = (frame + 1) % 3;
      renderFrame(frame);
    }, 170);

    return () => window.clearInterval(id);
  }, [skinId, skinOverride, scale, animate]);

  return (
    <canvas
      ref={canvasRef}
      className={`pixel-art block shrink-0 ${className}`}
      aria-hidden="true"
    />
  );
}

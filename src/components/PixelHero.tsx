const HERO_ROWS = [
  '....hhhh....',
  '...hhhhhh...',
  '...hkkhhh...',
  '...hhhhhh...',
  '....hhhh....',
  '..cccccccc..',
  '.dccccccccd.',
  '.dccccccccd.',
  '..cccccccc..',
  '...cccccc...',
  '...cc..cc...',
  '...cc..cc...',
  '...bb..bb...',
  '..bbb..bbb..',
] as const;

const HERO_PALETTE: Record<string, string> = {
  h: '#e9f9ff',
  k: '#071722',
  c: '#5ed9f4',
  d: '#a0f4ff',
  b: '#286b91',
};

export function PixelHero() {
  return (
    <svg
      className="pixel-hero"
      viewBox="0 0 12 14"
      role="img"
      aria-label="像素风勇者"
      shapeRendering="crispEdges"
    >
      {HERO_ROWS.flatMap((row, y) =>
        [...row].map((cell, x) =>
          cell === '.' ? null : (
            <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={HERO_PALETTE[cell]} />
          ),
        ),
      )}
    </svg>
  );
}

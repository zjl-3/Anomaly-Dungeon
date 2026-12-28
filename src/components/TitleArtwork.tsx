const HERO_ROWS = [
  '....hhhh....',
  '...hhhhhh...',
  '...hkhhkh...',
  '...hhhhhh...',
  '....hhhh....',
  '..cccccccc..',
  '.dccccccccd.',
  '.dccccccccd.',
  '..cccccccc..',
  '...aaaaaa...',
  '...cccccc...',
  '...cc..cc...',
  '...cc..cc...',
  '...bb..bb...',
  '..bbb..bbb..',
] as const;

const HERO_PALETTE: Record<string, string> = {
  h: '#fff0cf',
  k: '#071722',
  c: '#5ed9f4',
  d: '#b2f8ff',
  a: '#ffbd5c',
  b: '#286b91',
};

const SLIME_ROWS = [
  '....qqqqqq....',
  '..qqhhhhhhqq..',
  '.qhhhhhhhhhhq.',
  'qhhhhhhhhhhhhq',
  'hhhEEhhhhEEhhh',
  'hhhEWhhhhEWhhh',
  'hhhEEhhhhEEhhh',
  'qhhhhhhhhhhhhq',
  '.qhhhhhhhhhhq.',
  '..qqqqqqqqqq..',
] as const;

const SLIME_PALETTE: Record<string, string> = {
  q: '#5a3a9e',
  h: '#8c5fd0',
  E: '#ff5eaa',
  W: '#fff3fb',
};

const SMALL_SLIME_PALETTE: Record<string, string> = {
  q: '#35527a',
  h: '#5f8cb8',
  E: '#ffd166',
  W: '#fff9e8',
};

const TRAIL_COLORS = [
  '#352665',
  '#4d3296',
  '#6b43bd',
  '#8c52d6',
  '#ae67e2',
  '#ce70d7',
  '#ed78bf',
  '#ff7e9e',
  '#ff927e',
  '#ffaa69',
  '#ffc363',
  '#f3df8f',
  '#b4ebb8',
  '#80ead1',
  '#6ae1f2',
];

interface SpriteCell {
  x: number;
  y: number;
  fill: string;
}

interface PixelSpriteData {
  fills: SpriteCell[];
  outlines: Array<{ x: number; y: number }>;
}

function buildSprite(rows: readonly string[], palette: Record<string, string>): PixelSpriteData {
  const fills: SpriteCell[] = [];
  const filled = new Set<string>();

  rows.forEach((row, y) => {
    [...row].forEach((cell, x) => {
      if (cell !== '.') {
        fills.push({ x, y, fill: palette[cell] });
        filled.add(`${x},${y}`);
      }
    });
  });

  const outlineKeys = new Set<string>();
  const outline: Array<{ x: number; y: number }> = [];
  for (const cell of fills) {
    for (const [dx, dy] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ]) {
      const nx = cell.x + dx;
      const ny = cell.y + dy;
      const key = `${nx},${ny}`;
      if (!filled.has(key) && !outlineKeys.has(key)) {
        outlineKeys.add(key);
        outline.push({ x: nx, y: ny });
      }
    }
  }

  return { fills, outlines: outline };
}

const HERO = buildSprite(HERO_ROWS, HERO_PALETTE);
const SLIME = buildSprite(SLIME_ROWS, SLIME_PALETTE);
const SMALL_SLIME = buildSprite(SLIME_ROWS, SMALL_SLIME_PALETTE);

function PixelSprite({
  sprite,
  x,
  y,
  cell,
  className,
}: {
  sprite: PixelSpriteData;
  x: number;
  y: number;
  cell: number;
  className?: string;
}) {
  return (
    <g
      className={className}
      transform={`translate(${x} ${y}) scale(${cell})`}
      shapeRendering="crispEdges"
    >
      {sprite.outlines.map((pixel) => (
        <rect
          key={`outline-${pixel.x}-${pixel.y}`}
          x={pixel.x}
          y={pixel.y}
          width="1"
          height="1"
          fill="#080611"
        />
      ))}
      {sprite.fills.map((pixel) => (
        <rect
          key={`fill-${pixel.x}-${pixel.y}`}
          x={pixel.x}
          y={pixel.y}
          width="1"
          height="1"
          fill={pixel.fill}
        />
      ))}
    </g>
  );
}

function Torch({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <circle cx="0" cy="332" r="178" fill="url(#ad-torch-glow)" />
      <rect
        x="-34"
        y="286"
        width="68"
        height="330"
        fill="#191129"
        stroke="#080611"
        strokeWidth="6"
      />
      <rect
        x="-48"
        y="266"
        width="96"
        height="26"
        fill="#2b1d43"
        stroke="#080611"
        strokeWidth="5"
      />
      <rect x="-39" y="302" width="78" height="9" fill="#392650" />
      <rect
        x="-27"
        y="596"
        width="54"
        height="24"
        fill="#231735"
        stroke="#080611"
        strokeWidth="5"
      />
      <rect
        x="-24"
        y="342"
        width="48"
        height="26"
        fill="#46305f"
        stroke="#080611"
        strokeWidth="5"
      />
      <g className="torch-flame">
        <rect x="-19" y="274" width="38" height="68" fill="#ff633f" />
        <rect x="-13" y="240" width="26" height="64" fill="#ffa83d" />
        <rect x="-7" y="210" width="14" height="56" fill="#ffdc68" />
        <rect x="-4" y="224" width="8" height="35" fill="#fff3ae" />
        <rect x="-25" y="300" width="10" height="38" fill="#ff7d59" />
        <rect x="15" y="286" width="9" height="44" fill="#ff9851" />
        <rect x="-13" y="325" width="26" height="20" fill="#ffcf5c" />
      </g>
      <rect
        x="-62"
        y="390"
        width="18"
        height="18"
        fill="#c886e8"
        opacity="0.6"
        transform="rotate(45 -53 399)"
      />
      <rect
        x="50"
        y="454"
        width="10"
        height="10"
        fill="#7de8ff"
        opacity="0.6"
        transform="rotate(45 55 459)"
      />
    </g>
  );
}

export function TitleArtwork() {
  return (
    <svg
      className="title-artwork"
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="ad-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#171126" />
          <stop offset="0.68" stopColor="#110d1d" />
          <stop offset="1" stopColor="#0a0713" />
        </linearGradient>
        <pattern id="ad-bricks" width="112" height="64" patternUnits="userSpaceOnUse">
          <path
            d="M0 32H112 M0 64H112 M28 0V32 M84 0V32 M0 32V64 M56 32V64"
            fill="none"
            stroke="#231b39"
            strokeWidth="3"
          />
          <path
            d="M30 3H82 M86 35H109 M2 35H26 M58 35H83 M1 67H54 M58 67H110"
            fill="none"
            stroke="#32264f"
            strokeOpacity="0.5"
            strokeWidth="1"
          />
        </pattern>
        <radialGradient id="ad-portal-glow" cx="50%" cy="49%" r="52%">
          <stop offset="0" stopColor="#8fedff" stopOpacity="0.25" />
          <stop offset="0.5" stopColor="#7c55d8" stopOpacity="0.18" />
          <stop offset="1" stopColor="#23173f" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ad-portal" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#241635" />
          <stop offset="0.58" stopColor="#10273a" />
          <stop offset="1" stopColor="#0b1929" />
        </linearGradient>
        <linearGradient id="ad-rift" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b77bff" />
          <stop offset="0.53" stopColor="#64dcff" />
          <stop offset="1" stopColor="#ff8cb7" />
        </linearGradient>
        <radialGradient id="ad-torch-glow">
          <stop offset="0" stopColor="#ffae55" stopOpacity="0.36" />
          <stop offset="0.45" stopColor="#ff754c" stopOpacity="0.12" />
          <stop offset="1" stopColor="#ff754c" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="ad-hero-glow">
          <stop offset="0" stopColor="#6ae4ff" stopOpacity="0.3" />
          <stop offset="0.55" stopColor="#5e83ff" stopOpacity="0.09" />
          <stop offset="1" stopColor="#5e83ff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ad-floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#100c1d" />
          <stop offset="0.45" stopColor="#0b0815" />
          <stop offset="1" stopColor="#05040a" />
        </linearGradient>
        <linearGradient id="ad-time" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#07060e" stopOpacity="0.36" />
          <stop offset="0.55" stopColor="#07060e" stopOpacity="0" />
          <stop offset="0.8" stopColor="#07060e" stopOpacity="0.22" />
          <stop offset="1" stopColor="#05040a" stopOpacity="0.9" />
        </linearGradient>
        <linearGradient id="ad-floor-shade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#05040a" stopOpacity="0" />
          <stop offset="1" stopColor="#05040a" stopOpacity="0.92" />
        </linearGradient>
        <filter id="ad-soft-blur" x="-30%" y="-60%" width="160%" height="220%">
          <feGaussianBlur stdDeviation="22" />
        </filter>
      </defs>

      <rect width="1440" height="900" fill="#0b0815" />
      <rect width="1440" height="630" fill="url(#ad-wall)" />
      <rect width="1440" height="630" fill="url(#ad-bricks)" opacity="0.9" />
      <rect width="1440" height="900" fill="url(#ad-time)" />

      <circle cx="720" cy="422" r="360" fill="url(#ad-portal-glow)" />

      <path
        d="M386 642V392Q386 184 720 184Q1054 184 1054 392V642Z"
        fill="#211630"
        stroke="#080611"
        strokeWidth="22"
      />
      <path
        d="M410 624V398Q410 224 720 224Q1030 224 1030 398V624Z"
        fill="none"
        stroke="#3f2d60"
        strokeWidth="5"
      />
      <path
        d="M454 620V406Q454 270 720 270Q986 270 986 406V620Z"
        fill="url(#ad-portal)"
        stroke="#0a0714"
        strokeWidth="11"
      />
      <path
        d="M470 612V410Q470 286 720 286Q970 286 970 410V612Z"
        fill="none"
        stroke="#8a65c2"
        strokeOpacity="0.34"
        strokeWidth="2"
      />
      <circle
        cx="720"
        cy="417"
        r="213"
        fill="none"
        stroke="#8addff"
        strokeOpacity="0.12"
        strokeWidth="2"
      />
      <circle
        cx="720"
        cy="417"
        r="184"
        fill="none"
        stroke="#b48aff"
        strokeOpacity="0.12"
        strokeWidth="2"
      />

      <g filter="url(#ad-soft-blur)" opacity="0.5">
        <polygon
          points="720,250 761,342 737,383 803,438 761,499 789,582 720,537 651,582 679,499 637,438 703,383 679,342"
          fill="url(#ad-rift)"
        />
      </g>
      <polygon
        className="portal-rift"
        points="720,250 761,342 737,383 803,438 761,499 789,582 720,537 651,582 679,499 637,438 703,383 679,342"
        fill="url(#ad-rift)"
        opacity="0.33"
      />

      <g opacity="0.7">
        <rect
          x="482"
          y="298"
          width="13"
          height="13"
          fill="#ffc86b"
          transform="rotate(45 488.5 304.5)"
        />
        <rect
          x="948"
          y="330"
          width="10"
          height="10"
          fill="#8be9ff"
          transform="rotate(45 953 335)"
        />
        <rect x="575" y="354" width="8" height="8" fill="#ff7da6" transform="rotate(45 579 358)" />
        <rect
          x="855"
          y="360"
          width="12"
          height="12"
          fill="#bd97ff"
          transform="rotate(45 861 366)"
        />
      </g>

      <rect x="0" y="613" width="1440" height="287" fill="url(#ad-floor)" />
      <g fill="none" stroke="#33264c" strokeWidth="3" opacity="0.65">
        <path d="M0 654H1440 M0 708H1440 M0 776H1440 M0 856H1440" />
        <path d="M520 613L40 900 M620 613L370 900 M720 613L720 900 M820 613L1070 900 M920 613L1400 900" />
      </g>
      <rect x="0" y="675" width="1440" height="225" fill="url(#ad-floor-shade)" />

      <Torch x={252} />
      <Torch x={1188} />

      <ellipse cx="724" cy="603" rx="93" ry="19" fill="#03020a" opacity="0.74" />
      <ellipse cx="873" cy="592" rx="55" ry="11" fill="#03020a" opacity="0.58" />
      <ellipse cx="960" cy="590" rx="35" ry="8" fill="#03020a" opacity="0.48" />

      <g className="trail-glow" filter="url(#ad-soft-blur)" opacity="0.3">
        {TRAIL_COLORS.map((color, index) => {
          const height =
            16 + Math.round(Math.sin(((index + 0.5) / TRAIL_COLORS.length) * Math.PI) * 66);
          const x = 213 + index * 27;
          return (
            <rect
              key={`trail-glow-${color}`}
              x={x}
              y={500 - height / 2}
              width="23"
              height={height}
              fill={color}
            />
          );
        })}
      </g>
      <g className="trail" transform="rotate(-3 440 500)">
        {TRAIL_COLORS.map((color, index) => {
          const height =
            16 + Math.round(Math.sin(((index + 0.5) / TRAIL_COLORS.length) * Math.PI) * 66);
          const x = 213 + index * 27;
          return (
            <rect
              key={`trail-${color}`}
              x={x}
              y={500 - height / 2}
              width="23"
              height={height}
              fill={color}
              opacity={0.48 + index * 0.035}
            />
          );
        })}
      </g>

      <circle cx="722" cy="510" r="145" fill="url(#ad-hero-glow)" />
      <PixelSprite sprite={HERO} x={658} y={436} cell={11} className="title-hero" />
      <PixelSprite sprite={SLIME} x={832} y={530} cell={6} className="title-slime" />
      <PixelSprite sprite={SMALL_SLIME} x={932} y={548} cell={4} className="title-slime-small" />

      <g opacity="0.85">
        <rect
          x="839"
          y="438"
          width="7"
          height="7"
          fill="#91edff"
          transform="rotate(45 842.5 441.5)"
        />
        <rect x="876" y="476" width="4" height="4" fill="#ffc56b" transform="rotate(45 878 478)" />
        <rect
          x="628"
          y="430"
          width="5"
          height="5"
          fill="#bd97ff"
          transform="rotate(45 630.5 432.5)"
        />
        <rect x="596" y="624" width="10" height="4" fill="#7ee8ff" opacity="0.8" />
        <rect x="612" y="638" width="5" height="3" fill="#ffc56b" opacity="0.75" />
      </g>
    </svg>
  );
}

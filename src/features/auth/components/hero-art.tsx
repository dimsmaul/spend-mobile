import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

const CLOUD = '#F2F2F2';
const INK = '#1C1C1C';

function Cloud({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${scale})`}>
      <Circle cx={38} cy={52} r={30} fill={CLOUD} />
      <Circle cx={82} cy={36} r={38} fill={CLOUD} />
      <Circle cx={130} cy={52} r={28} fill={CLOUD} />
      <Rect x={8} y={50} width={150} height={32} rx={16} fill={CLOUD} />
    </G>
  );
}

function Sparkle({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <Path
      transform={`translate(${x} ${y}) scale(${size / 10})`}
      d="M0 -10 Q1 -1 10 0 Q1 1 0 10 Q-1 1 -10 0 Q-1 -1 0 -10 Z"
      fill="#FFFFFF"
    />
  );
}

function Coin({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <G>
      <Circle cx={x} cy={y} r={r} fill="#FFFFFF" stroke={INK} strokeWidth={4} />
      <Circle cx={x} cy={y} r={r * 0.52} fill="none" stroke={INK} strokeWidth={3} />
    </G>
  );
}

/**
 * A smiling wallet among clouds, in greys. Drawn in code, so no image assets are needed.
 * The bottom of the drawing stays visible; the sides and top are cropped to fit.
 */
export function HeroArt() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 400 440" preserveAspectRatio="xMidYMax slice">
      <Cloud x={-34} y={96} />
      <Cloud x={222} y={46} scale={1.15} />
      <Sparkle x={196} y={70} size={16} />
      <Sparkle x={62} y={52} size={9} />
      <Sparkle x={352} y={196} size={10} />
      <Sparkle x={44} y={236} size={11} />
      <Sparkle x={328} y={292} size={7} />
      <Path d="M-20 276 Q200 348 420 270" stroke="#FFFFFF" strokeWidth={2} fill="none" />

      <Ellipse cx={200} cy={392} rx={118} ry={12} fill="#CFCFCF" />

      {/* Banknotes peeking out of the wallet */}
      <G transform="rotate(-12 170 220)">
        <Rect x={112} y={178} width={116} height={86} rx={10} fill="#BDBDBD" stroke={INK} strokeWidth={4} />
      </G>
      <G transform="rotate(9 236 220)">
        <Rect x={182} y={186} width={110} height={82} rx={10} fill="#FFFFFF" stroke={INK} strokeWidth={4} />
      </G>

      <Rect x={98} y={226} width={204} height={158} rx={34} fill={INK} />
      <Rect x={230} y={274} width={86} height={58} rx={29} fill="#FFFFFF" stroke={INK} strokeWidth={5} />
      <Circle cx={261} cy={303} r={9} fill={INK} />

      {/* Face */}
      <Circle cx={146} cy={292} r={10} fill="#FFFFFF" />
      <Circle cx={194} cy={292} r={10} fill="#FFFFFF" />
      <Circle cx={148} cy={294} r={5} fill={INK} />
      <Circle cx={196} cy={294} r={5} fill={INK} />
      <Path d="M150 322 Q170 344 190 322" stroke="#FFFFFF" strokeWidth={6} strokeLinecap="round" fill="none" />
      <Ellipse cx={130} cy={318} rx={10} ry={6} fill="#6B6B6B" />
      <Ellipse cx={210} cy={318} rx={10} ry={6} fill="#6B6B6B" />

      <Coin x={72} y={348} r={30} />
      <Coin x={338} y={364} r={22} />
      <Coin x={318} y={166} r={18} />
    </Svg>
  );
}

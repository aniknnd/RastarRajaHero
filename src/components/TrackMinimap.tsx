import React, { useEffect, useRef } from 'react';
import { CORRIDOR_CONFIG, GAME_CONFIG } from '../game/types';
import { GOLI_ALLEY_Z_POSITIONS } from '../game/world';

interface TrackMinimapProps {
  playerX: number;
  playerZ: number;
  playerYaw: number;
  speedNorm?: number;
  visible: boolean;
  subscribeMapPose?: (listener: ((x: number, z: number, yaw: number, speedNorm: number) => void) | null) => void;
}

// True 1:1 world-meter scale -> 10m = 1 SVG unit (X = x * S, Y = z * S; -Z North is UP)
const S = 0.1;
const VIEW_W = 84;
const VIEW_H = 96;

const sx = (worldX: number): number => +(worldX * S).toFixed(2);
const sy = (worldZ: number): number => +(worldZ * S).toFixed(2);

// Downtown Grid cross-boulevards & Goli connector alleys (z = -720 .. 0, x = -75 .. +75)
const DOWNTOWN_CROSS_PATHS = [
  ...GAME_CONFIG.INTERSECTION_Z_POSITIONS.filter((z) => z >= -720).map(
    (z) => `M ${sx(-75)} ${sy(z)} L ${sx(75)} ${sy(z)}`
  ),
  ...GOLI_ALLEY_Z_POSITIONS.filter((z) => z >= -720).map(
    (z) => `M ${sx(-75)} ${sy(z)} L ${sx(75)} ${sy(z)}`
  ),
  // Metro Extension intersections (-840, -920)
  `M ${sx(-16)} ${sy(-840)} L ${sx(16)} ${sy(-840)}`,
  `M ${sx(-16)} ${sy(-920)} L ${sx(16)} ${sy(-920)}`,
].join(' ');

// Downtown parallel N-S side avenues (-62, -34, +34, +62)
const DOWNTOWN_AVENUE_PATHS = [
  GAME_CONFIG.AVENUE_LEFT_OUTER_X,
  GAME_CONFIG.AVENUE_LEFT_INNER_X,
  GAME_CONFIG.AVENUE_RIGHT_INNER_X,
  GAME_CONFIG.AVENUE_RIGHT_OUTER_X,
]
  .map((x) => `M ${sx(x)} ${sy(2)} L ${sx(x)} ${sy(-720)}`)
  .join(' ');

// Primary Dhaka Highway Circuit (Metro Artery + Tejgaon Link + Spine + U-Turn Loops + 300ft Expressway)
const PRIMARY_ROAD_PATHS = [
  // Farmgate-Agargaon Metro Rail corridor + South U-turn & Metro End U-turn loops
  `M ${sx(-1.8)} ${sy(0)} Q ${sx(-20)} ${sy(46)} ${sx(0)} ${sy(46)} Q ${sx(20)} ${sy(46)} ${sx(1.8)} ${sy(0)}`,
  `M ${sx(0)} ${sy(20)} L ${sx(0)} ${sy(-1225)}`,
  `M ${sx(-13)} ${sy(-1202)} Q ${sx(-13)} ${sy(-1252)} ${sx(0)} ${sy(-1252)} Q ${sx(13)} ${sy(-1252)} ${sx(13)} ${sy(-1202)}`,
  // Tejgaon East Connector Link Road
  `M ${sx(0)} ${sy(CORRIDOR_CONFIG.TEJGAON_TURNOFF_Z)} L ${sx(CORRIDOR_CONFIG.SPINE_X)} ${sy(CORRIDOR_CONFIG.TEJGAON_TURNOFF_Z)}`,
  // Tejgaon South U-turn loop
  `M ${sx(CORRIDOR_CONFIG.SPINE_X - 11)} ${sy(-1044)} Q ${sx(CORRIDOR_CONFIG.SPINE_X - 11)} ${sy(-1008)} ${sx(CORRIDOR_CONFIG.SPINE_X)} ${sy(-1008)} Q ${sx(CORRIDOR_CONFIG.SPINE_X + 11)} ${sy(-1008)} ${sx(CORRIDOR_CONFIG.SPINE_X + 11)} ${sy(-1044)}`,
  // Tejgaon -> Mohakhali -> Banani -> Kuril -> Airport -> Uttara Highway Spine
  `M ${sx(CORRIDOR_CONFIG.SPINE_X)} ${sy(-1020)} L ${sx(CORRIDOR_CONFIG.SPINE_X)} ${sy(CORRIDOR_CONFIG.UTTARA_UTURN_Z)}`,
  // Uttara North U-turn loop
  `M ${sx(CORRIDOR_CONFIG.SPINE_X - 11)} ${sy(CORRIDOR_CONFIG.UTTARA_UTURN_Z + 12)} Q ${sx(CORRIDOR_CONFIG.SPINE_X - 11)} ${sy(CORRIDOR_CONFIG.UTTARA_UTURN_Z - 34)} ${sx(CORRIDOR_CONFIG.SPINE_X)} ${sy(CORRIDOR_CONFIG.UTTARA_UTURN_Z - 34)} Q ${sx(CORRIDOR_CONFIG.SPINE_X + 11)} ${sy(CORRIDOR_CONFIG.UTTARA_UTURN_Z - 34)} ${sx(CORRIDOR_CONFIG.SPINE_X + 11)} ${sy(CORRIDOR_CONFIG.UTTARA_UTURN_Z + 12)}`,
].join(' ');

// 300 Feet / Purbachal 6-Lane Dual-Carriageway Expressway + Canal Crossing Bridges + Purbachal U-Turn
const EXPRESSWAY_PATHS = [
  `M ${sx(CORRIDOR_CONFIG.SPINE_X)} ${sy(CORRIDOR_CONFIG.EXPRESSWAY_Z)} L ${sx(CORRIDOR_CONFIG.PURBACHAL_UTURN_X)} ${sy(CORRIDOR_CONFIG.EXPRESSWAY_Z)}`,
  // Purbachal East U-Turn loop
  `M ${sx(CORRIDOR_CONFIG.PURBACHAL_UTURN_X - 24)} ${sy(-2934)} Q ${sx(CORRIDOR_CONFIG.PURBACHAL_UTURN_X + 32)} ${sy(-2934)} ${sx(CORRIDOR_CONFIG.PURBACHAL_UTURN_X + 32)} ${sy(-2920)} Q ${sx(CORRIDOR_CONFIG.PURBACHAL_UTURN_X + 32)} ${sy(-2906)} ${sx(CORRIDOR_CONFIG.PURBACHAL_UTURN_X - 24)} ${sy(-2906)}`,
].join(' ');

// 4 Elevated Spine Flyovers + Exact Kuril Interchange Upper/Lower Cloverleaf Ramps
const FLYOVER_PATHS = [
  // Mohakhali Flyover
  `M ${sx(CORRIDOR_CONFIG.SPINE_X)} ${sy(CORRIDOR_CONFIG.MOHAKHALI_FLYOVER_START_Z)} L ${sx(CORRIDOR_CONFIG.SPINE_X)} ${sy(CORRIDOR_CONFIG.MOHAKHALI_FLYOVER_END_Z)}`,
  // Banani Flyover
  `M ${sx(CORRIDOR_CONFIG.SPINE_X)} ${sy(CORRIDOR_CONFIG.BANANI_FLYOVER_START_Z)} L ${sx(CORRIDOR_CONFIG.SPINE_X)} ${sy(CORRIDOR_CONFIG.BANANI_FLYOVER_END_Z)}`,
  // Airport Flyover
  `M ${sx(CORRIDOR_CONFIG.SPINE_X)} ${sy(CORRIDOR_CONFIG.AIRPORT_FLYOVER_START_Z)} L ${sx(CORRIDOR_CONFIG.SPINE_X)} ${sy(CORRIDOR_CONFIG.AIRPORT_FLYOVER_END_Z)}`,
  // Jashimuddin Flyover
  `M ${sx(CORRIDOR_CONFIG.SPINE_X)} ${sy(CORRIDOR_CONFIG.JOSIMUDDIN_FLYOVER_START_Z)} L ${sx(CORRIDOR_CONFIG.SPINE_X)} ${sy(CORRIDOR_CONFIG.JOSIMUDDIN_FLYOVER_END_Z)}`,
  // Kuril Upper Eastbound Flyover (R = 103.75m, center (240.5, -2826.75))
  `M ${sx(136.75)} ${sy(-2710)} L ${sx(136.75)} ${sy(-2826.75)} A ${sx(103.75)} ${sx(103.75)} 0 0 1 ${sx(240.5)} ${sy(-2930.5)} L ${sx(425.5)} ${sy(-2930.5)}`,
  // Kuril Lower Westbound Return Flyover (R = 62.5m, center (212.0, -2847.0))
  `M ${sx(395)} ${sy(-2909.5)} L ${sx(212)} ${sy(-2909.5)} A ${sx(62.5)} ${sx(62.5)} 0 0 0 ${sx(149.5)} ${sy(-2847)} L ${sx(149.5)} ${sy(-2775)}`,
].join(' ');

// Key Hero Showrooms & Fuel Stations along the network
const SHOWROOM_MARKERS: readonly [number, number][] = [
  [0, -600],
  [CORRIDOR_CONFIG.SPINE_X - 11, CORRIDOR_CONFIG.TEJGAON_SHOWROOM_Z],
  [CORRIDOR_CONFIG.SPINE_X - 11, -1662],
  [CORRIDOR_CONFIG.SPINE_X - 11, -2230],
  [CORRIDOR_CONFIG.SPINE_X - 11, -3180],
  [CORRIDOR_CONFIG.SPINE_X - 11, -4080],
  [CORRIDOR_CONFIG.SPINE_X - 11, -5280],
  [CORRIDOR_CONFIG.SPINE_X - 11, CORRIDOR_CONFIG.UTTARA_SHOWROOM_Z],
  [920, -2942],
  [CORRIDOR_CONFIG.NEELA_SHOWROOM_X, -2898],
  [1980, -2942],
  [3020, -2942],
  [4220, -2942],
  [5000, -2942],
];

const FUEL_MARKERS: readonly [number, number][] = [
  [-12, -360],
  [12, -840],
  [CORRIDOR_CONFIG.SPINE_X - 11, CORRIDOR_CONFIG.TEJGAON_PUMP_Z],
  [CORRIDOR_CONFIG.SPINE_X + 11, -2050],
  [CORRIDOR_CONFIG.SPINE_X - 11, CORRIDOR_CONFIG.BANANI_PUMP_Z],
  [CORRIDOR_CONFIG.SPINE_X - 11, -3650],
  [CORRIDOR_CONFIG.SPINE_X + 11, -4650],
  [CORRIDOR_CONFIG.SPINE_X - 11, -6050],
  [CORRIDOR_CONFIG.SPINE_X - 11, CORRIDOR_CONFIG.UTTARA_PUMP_Z],
  [CORRIDOR_CONFIG.EXPRESSWAY_SOUTH_PUMP_X, -2898],
  [CORRIDOR_CONFIG.EXPRESSWAY_NORTH_PUMP_X, -2942],
];

function computeCameraFrame(x: number, z: number, yaw: number, speedNorm: number) {
  const px = sx(x);
  const py = sy(z);
  const fwdX = -Math.sin(yaw);
  const fwdZ = -Math.cos(yaw);
  // Look-ahead shifts viewport smoothly ahead along heading while moving bike visibly in real time
  const lookAhead = 8.5 + Math.max(0, Math.min(1, speedNorm)) * 7.5;
  const cx = px + fwdX * lookAhead;
  const cy = py + fwdZ * lookAhead;
  const vx = cx - VIEW_W * 0.5;
  const vy = cy - VIEW_H * 0.5;
  const headingDeg = (-yaw * 180) / Math.PI;
  return { px, py, cx, cy, vx, vy, headingDeg };
}

export const TrackMinimap: React.FC<TrackMinimapProps> = ({
  playerX,
  playerZ,
  playerYaw,
  speedNorm = 0,
  visible,
  subscribeMapPose,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const maskRef = useRef<SVGMaskElement | null>(null);
  const maskRectRef = useRef<SVGRectElement | null>(null);
  const maskGradRef = useRef<SVGRadialGradientElement | null>(null);
  const ringRef = useRef<SVGCircleElement | null>(null);
  const northRef = useRef<SVGGElement | null>(null);
  const markerRef = useRef<SVGGElement | null>(null);
  const coneRef = useRef<SVGPathElement | null>(null);

  const applyPoseToDom = (x: number, z: number, yaw: number, spd: number) => {
    const svg = svgRef.current;
    const marker = markerRef.current;
    if (!svg || !marker) return;

    const { px, py, cx, cy, vx, vy, headingDeg } = computeCameraFrame(x, z, yaw, spd);
    svg.setAttribute('viewBox', `${vx.toFixed(2)} ${vy.toFixed(2)} ${VIEW_W} ${VIEW_H}`);

    if (maskRef.current && maskRectRef.current && maskGradRef.current) {
      const vxStr = vx.toFixed(2);
      const vyStr = vy.toFixed(2);
      const cxStr = cx.toFixed(2);
      const cyStr = cy.toFixed(2);
      maskRef.current.setAttribute('x', vxStr);
      maskRef.current.setAttribute('y', vyStr);
      maskRectRef.current.setAttribute('x', vxStr);
      maskRectRef.current.setAttribute('y', vyStr);
      maskGradRef.current.setAttribute('cx', cxStr);
      maskGradRef.current.setAttribute('cy', cyStr);
    }

    if (ringRef.current) {
      ringRef.current.setAttribute('cx', cx.toFixed(2));
      ringRef.current.setAttribute('cy', cy.toFixed(2));
    }

    if (northRef.current) {
      northRef.current.setAttribute('transform', `translate(${cx.toFixed(2)}, ${(vy + 5.2).toFixed(2)})`);
    }

    marker.setAttribute('transform', `translate(${px.toFixed(2)}, ${py.toFixed(2)}) rotate(${headingDeg.toFixed(1)})`);

    if (coneRef.current) {
      const coneLen = 11 + Math.max(0, Math.min(1, spd)) * 9;
      coneRef.current.setAttribute('d', `M 0 0 L -5.5 -${coneLen.toFixed(1)} Q 0 -${(coneLen + 2.5).toFixed(1)} 5.5 -${coneLen.toFixed(1)} Z`);
    }
  };

  useEffect(() => {
    if (!visible || !subscribeMapPose) return;
    subscribeMapPose((x, z, yaw, spd) => {
      applyPoseToDom(x, z, yaw, spd);
    });
    return () => {
      subscribeMapPose(null);
    };
  }, [visible, subscribeMapPose]);

  if (!visible) return null;

  const init = computeCameraFrame(playerX, playerZ, playerYaw, speedNorm);
  const coneLen = 11 + Math.max(0, Math.min(1, speedNorm)) * 9;

  return (
    <div
      aria-label="Live Dhaka Track Map"
      className="fixed left-2 sm:left-4 bottom-[9.25rem] min-[390px]:bottom-[10.25rem] sm:bottom-[11.25rem] [@media(max-height:520px)]:bottom-3 [@media(max-height:520px)]:left-[11.5rem] z-20 pointer-events-none select-none"
    >
      <svg
        ref={svgRef}
        viewBox={`${init.vx.toFixed(2)} ${init.vy.toFixed(2)} ${VIEW_W} ${VIEW_H}`}
        className="w-[96px] h-[108px] min-[390px]:w-[108px] min-[390px]:h-[122px] sm:w-[128px] sm:h-[144px] [@media(max-height:520px)]:w-[84px] [@media(max-height:520px)]:h-[94px] overflow-visible drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)]"
      >
        <defs>
          <radialGradient
            ref={maskGradRef}
            id="minimapFadeGrad"
            gradientUnits="userSpaceOnUse"
            cx={init.cx.toFixed(2)}
            cy={init.cy.toFixed(2)}
            r={VIEW_W * 0.52}
          >
            <stop offset="0%" stopColor="white" stopOpacity="1" />
            <stop offset="68%" stopColor="white" stopOpacity="0.96" />
            <stop offset="88%" stopColor="white" stopOpacity="0.45" />
            <stop offset="100%" stopColor="white" stopOpacity="0" />
          </radialGradient>

          <mask
            ref={maskRef}
            id="minimapFadeMask"
            maskUnits="userSpaceOnUse"
            x={init.vx.toFixed(2)}
            y={init.vy.toFixed(2)}
            width={VIEW_W}
            height={VIEW_H}
          >
            <rect
              ref={maskRectRef}
              x={init.vx.toFixed(2)}
              y={init.vy.toFixed(2)}
              width={VIEW_W}
              height={VIEW_H}
              fill="url(#minimapFadeGrad)"
            />
          </mask>

          <linearGradient id="headingBeamGrad" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#ef4444" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
          </linearGradient>
        </defs>

        <g mask="url(#minimapFadeMask)">
          {/* HSIA Airport Runway & Terminal Footprint (West of Spine at z = -4360) */}
          <g opacity="0.82">
            <rect
              x={sx(42)}
              y={sy(-4540)}
              width={5.8}
              height={36}
              rx={0.8}
              fill="rgba(15, 23, 42, 0.72)"
              stroke="rgba(148, 163, 184, 0.55)"
              strokeWidth="0.45"
            />
            <line
              x1={sx(71)}
              y1={sy(-4520)}
              x2={sx(71)}
              y2={sy(-4200)}
              stroke="rgba(255,255,255,0.65)"
              strokeWidth="0.45"
              strokeDasharray="1.8 1.5"
            />
          </g>

          {/* Downtown Side Avenues & Goli Cross-Streets (casing + crisp road) */}
          <path
            d={DOWNTOWN_AVENUE_PATHS}
            fill="none"
            stroke="rgba(15, 23, 42, 0.8)"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <path
            d={DOWNTOWN_CROSS_PATHS}
            fill="none"
            stroke="rgba(15, 23, 42, 0.78)"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
          <path
            d={DOWNTOWN_AVENUE_PATHS}
            fill="none"
            stroke="rgba(203, 213, 225, 0.7)"
            strokeWidth="1.05"
            strokeLinecap="round"
          />
          <path
            d={DOWNTOWN_CROSS_PATHS}
            fill="none"
            stroke="rgba(203, 213, 225, 0.65)"
            strokeWidth="0.95"
            strokeLinecap="round"
          />

          {/* Primary Dhaka Highways & U-Turns (dark casing + bright road + lane divider) */}
          <path
            d={PRIMARY_ROAD_PATHS}
            fill="none"
            stroke="rgba(15, 23, 42, 0.88)"
            strokeWidth="4.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={EXPRESSWAY_PATHS}
            fill="none"
            stroke="rgba(15, 23, 42, 0.9)"
            strokeWidth="5.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={PRIMARY_ROAD_PATHS}
            fill="none"
            stroke="rgba(241, 245, 249, 0.86)"
            strokeWidth="2.45"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={EXPRESSWAY_PATHS}
            fill="none"
            stroke="rgba(241, 245, 249, 0.88)"
            strokeWidth="3.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* 300ft Purbachal Expressway Central Canal Strip */}
          <line
            x1={sx(220)}
            y1={sy(CORRIDOR_CONFIG.EXPRESSWAY_Z)}
            x2={sx(CORRIDOR_CONFIG.PURBACHAL_UTURN_X - 30)}
            y2={sy(CORRIDOR_CONFIG.EXPRESSWAY_Z)}
            stroke="rgba(45, 212, 191, 0.82)"
            strokeWidth="0.85"
          />
          {/* Expressway Canal Bridges (x = 796 & Neela Market x = 1380) */}
          <rect x={sx(778)} y={sy(-2942)} width={sx(40)} height={sx(44)} fill="rgba(241,245,249,0.9)" />
          <rect x={sx(1356)} y={sy(-2942)} width={sx(48)} height={sx(44)} fill="rgba(241,245,249,0.9)" />

          {/* Dashed Highway Centerlines */}
          <path
            d={PRIMARY_ROAD_PATHS}
            fill="none"
            stroke="rgba(15, 23, 42, 0.45)"
            strokeWidth="0.4"
            strokeDasharray="1.8 1.6"
          />

          {/* Elevated Flyovers & Kuril Cloverleaf Ramps */}
          <path
            d={FLYOVER_PATHS}
            fill="none"
            stroke="rgba(15, 23, 42, 0.92)"
            strokeWidth="3.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={FLYOVER_PATHS}
            fill="none"
            stroke="#38bdf8"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Tejgaon Flagship Start Line */}
          <line
            x1={sx(CORRIDOR_CONFIG.SPINE_X - 11)}
            y1={sy(CORRIDOR_CONFIG.TEJGAON_SHOWROOM_Z)}
            x2={sx(CORRIDOR_CONFIG.SPINE_X + 11)}
            y2={sy(CORRIDOR_CONFIG.TEJGAON_SHOWROOM_Z)}
            stroke="#facc15"
            strokeWidth="1.25"
            strokeLinecap="round"
          />

          {/* Fuel Stations (Emerald Green Dots) */}
          {FUEL_MARKERS.map(([fx, fz], idx) => (
            <circle
              key={`fuel_${idx}`}
              cx={sx(fx)}
              cy={sy(fz)}
              r="1.35"
              fill="#10b981"
              stroke="#0f172a"
              strokeWidth="0.55"
            />
          ))}

          {/* Hero Showrooms (Gold Diamonds) */}
          {SHOWROOM_MARKERS.map(([rx, rz], idx) => {
            const x = sx(rx);
            const y = sy(rz);
            return (
              <polygon
                key={`sr_${idx}`}
                points={`${x},${y - 1.65} ${x + 1.65},${y} ${x},${y + 1.65} ${x - 1.65},${y}`}
                fill="#facc15"
                stroke="#0f172a"
                strokeWidth="0.55"
              />
            );
          })}
        </g>

        {/* Subtle transparent radar perimeter ring (no box/card background) */}
        <circle
          ref={ringRef}
          cx={init.cx.toFixed(2)}
          cy={init.cy.toFixed(2)}
          r={(VIEW_W * 0.45).toFixed(2)}
          fill="none"
          stroke="rgba(255, 255, 255, 0.16)"
          strokeWidth="0.55"
        />

        {/* Subtle North pip */}
        <g ref={northRef} transform={`translate(${init.cx.toFixed(2)}, ${(init.vy + 5.2).toFixed(2)})`}>
          <circle cx="0" cy="0" r="2.6" fill="rgba(15, 23, 42, 0.72)" stroke="rgba(255,255,255,0.45)" strokeWidth="0.45" />
          <text
            x="0"
            y="1.05"
            textAnchor="middle"
            fill="#f8fafc"
            fontSize="3.2"
            fontWeight="800"
            fontFamily="Chakra Petch, sans-serif"
          >
            N
          </text>
        </g>

        {/* Live 60 FPS Player Position & Direction Marker */}
        <g ref={markerRef} transform={`translate(${init.px.toFixed(2)}, ${init.py.toFixed(2)}) rotate(${init.headingDeg.toFixed(1)})`}>
          <path
            ref={coneRef}
            d={`M 0 0 L -5.5 -${coneLen.toFixed(1)} Q 0 -${(coneLen + 2.5).toFixed(1)} 5.5 -${coneLen.toFixed(1)} Z`}
            fill="url(#headingBeamGrad)"
          />
          <circle cx="0" cy="0" r="5.4" fill="rgba(239, 68, 68, 0.25)" />
          <circle
            cx="0"
            cy="0"
            r="3.8"
            fill="#ef4444"
            stroke="#ffffff"
            strokeWidth="1.15"
          />
          <polygon
            points="0,-2.7 2.15,2.0 0,0.9 -2.15,2.0"
            fill="#ffffff"
          />
        </g>
      </svg>
    </div>
  );
};

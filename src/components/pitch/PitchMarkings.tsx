import { PITCH_GRID_COLS, PITCH_GRID_ROWS } from '@/lib/coordinates';
import type { PitchOrientation } from '@/types';

interface PitchMarkingsProps {
  orientation: PitchOrientation;
  showGrid?: boolean;
}

/**
 * Proportional 11-a-side football pitch SVG markings (68m x 105m scaled x10).
 * Uses DESIGN.md colours: #4F8B60 pitch, #E8F0E7 lines, #3D6E4B outline.
 */
export function PitchMarkings({ orientation, showGrid = false }: PitchMarkingsProps) {
  const isVertical = orientation === 'vertical';
  const cellWidth = 680 / PITCH_GRID_COLS;
  const cellHeight = 1050 / PITCH_GRID_ROWS;

  return (
    <svg
      viewBox={isVertical ? '0 0 680 1050' : '0 0 1050 680'}
      className="block h-full w-full select-none rounded-[10px]"
      aria-hidden="true"
    >
      <defs>
        <pattern
          id="pitch-grid-dots"
          x={-2}
          y={-2}
          width={cellWidth}
          height={cellHeight}
          patternUnits="userSpaceOnUse"
        >
          <circle cx={2} cy={2} r={1.6} fill="#E8F0E7" fillOpacity={0.35} />
        </pattern>
      </defs>

      {/* Pitch surface */}
      <rect
        x={0}
        y={0}
        width={isVertical ? 680 : 1050}
        height={isVertical ? 1050 : 680}
        rx={10}
        fill="#4F8B60"
        stroke="#3D6E4B"
        strokeWidth={4}
      />

      {/* Markings group: drawn in vertical 680x1050 space, rotated when horizontal */}
      <g
        transform={isVertical ? undefined : 'translate(1050, 0) rotate(90)'}
        fill="none"
        stroke="#E8F0E7"
        strokeWidth={3}
        strokeOpacity={0.9}
      >
        {showGrid && (
          <rect
            x={34}
            y={52.5}
            width={612}
            height={945}
            fill="url(#pitch-grid-dots)"
            stroke="none"
          />
        )}
        {/* Outer touchlines and goal lines (25px margin inside pitch) */}
        <rect x={25} y={25} width={630} height={1000} />

        {/* Halfway line */}
        <line x1={25} y1={525} x2={655} y2={525} />

        {/* Centre circle & spot */}
        <circle cx={340} cy={525} r={88} />
        <circle cx={340} cy={525} r={4} fill="#E8F0E7" />

        {/* Top penalty area, goal area, spot, arc, and goal */}
        <rect x={148} y={25} width={384} height={158} />
        <rect x={252} y={25} width={176} height={54} />
        <circle cx={340} cy={130} r={3.5} fill="#E8F0E7" />
        <path d="M 272 183 A 88 88 0 0 0 408 183" />
        <rect x={304} y={11} width={72} height={14} strokeWidth={2.5} />

        {/* Bottom penalty area, goal area, spot, arc, and goal */}
        <rect x={148} y={867} width={384} height={158} />
        <rect x={252} y={971} width={176} height={54} />
        <circle cx={340} cy={920} r={3.5} fill="#E8F0E7" />
        <path d="M 272 867 A 88 88 0 0 1 408 867" />
        <rect x={304} y={1025} width={72} height={14} strokeWidth={2.5} />

        {/* Corner arcs */}
        <path d="M 25 41 A 16 16 0 0 0 41 25" />
        <path d="M 639 25 A 16 16 0 0 0 655 41" />
        <path d="M 25 1009 A 16 16 0 0 1 41 1025" />
        <path d="M 639 1025 A 16 16 0 0 1 655 1009" />
      </g>
    </svg>
  );
}

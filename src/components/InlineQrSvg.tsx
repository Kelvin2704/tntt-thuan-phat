import React, { useMemo } from 'react';
import { buildQrMatrix } from '../utils/formatters';

interface InlineQrSvgProps {
  value: string;
  size?: number;
  /** Optional accent color for the 3 finder corners (defaults to current division primary color) */
  accentColor?: string;
}

/**
 * Crisp inline vector ISO QR code rendered directly on pages (Profile Overview & Class Info)
 * so leaders can scan immediately without opening an extra sheet.
 */
export const InlineQrSvg: React.FC<InlineQrSvgProps> = ({
  value,
  size = 120,
  accentColor = 'var(--d-pri, #B83A4B)',
}) => {
  const matrix = useMemo(() => buildQrMatrix(value), [value]);
  const n = matrix.length;
  const quiet = 2;
  const total = n + quiet * 2;

  return (
    <div
      className="bg-white rounded-2xl p-2 inline-flex items-center justify-center shrink-0 shadow-sm"
      style={{ border: '1px solid var(--p-border)' }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${total} ${total}`}
        shapeRendering="crispEdges"
        aria-label={`Mã QR ${value}`}
        role="img"
      >
        <rect x={0} y={0} width={total} height={total} fill="#FFFFFF" />
        {matrix.map((row, r) =>
          row.map((cell, c) => {
            if (cell !== 1) return null;
            const isFinder =
              (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);
            return (
              <rect
                key={`${r}-${c}`}
                x={c + quiet}
                y={r + quiet}
                width={1}
                height={1}
                fill={isFinder ? accentColor : '#1F171A'}
              />
            );
          }),
        )}
      </svg>
    </div>
  );
};

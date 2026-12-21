import React, { useMemo } from 'react';
import { buildQrMatrix } from '../utils/formatters';

interface QrCodeSvgProps {
  value: string;
}

export const QrCodeSvg: React.FC<QrCodeSvgProps> = ({ value }) => {
  const matrix = useMemo(() => buildQrMatrix(value), [value]);
  const n = matrix.length;
  return (
    <svg viewBox={`0 0 ${n + 4} ${n + 4}`} className="w-full h-full">
      <rect width={n + 4} height={n + 4} fill="#ffffff" rx="2" />
      <g fill="#18181B">
        {matrix.map((row, r) =>
          row.map((cell, c) =>
            cell === 1 ? <rect key={`${r}-${c}`} x={c + 2} y={r + 2} width="1" height="1" rx="0.22" /> : null,
          ),
        )}
      </g>
    </svg>
  );
};

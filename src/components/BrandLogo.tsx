import React from 'react';

interface BrandLogoProps {
  size?: number;
  className?: string;
  src?: string;
  alt?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 38,
  className = '',
  src,
  alt = 'Logo Đoàn Thiếu Nhi Thánh Thể Thuận Phát',
}) => {
  return (
    <img
      src={src || '/logo-tntt-thuan-phat.png'}
      alt={alt}
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`rounded-full object-cover shrink-0 select-none ${className}`}
    />
  );
};

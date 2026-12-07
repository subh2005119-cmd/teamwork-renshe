import React from 'react';

interface BrandLogoProps {
  size?: 'md' | 'lg';
  className?: string;
}

/**
 * 原版人社徽标纯图案（去底、无圆框、放大协调）
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 'md', className = '' }) => {
  const heightCls = size === 'lg' ? 'h-14 sm:h-16' : 'h-12 sm:h-14';
  return (
    <img
      src={`${import.meta.env.BASE_URL}assets/logo-mark.png`}
      alt="人社服务徽标"
      className={`brand-mark w-auto shrink-0 ${heightCls} ${className}`}
    />
  );
};

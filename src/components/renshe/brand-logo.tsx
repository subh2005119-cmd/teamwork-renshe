import logoMark from '@/assets/renshe/logo-mark.png';
import { cn } from '@/lib/utils';

export function BrandLogo({ className }: { className?: string }) {
  return (
    <img
      src={logoMark}
      alt="人社服务标识"
      className={cn(
        'gov-brand-mark h-12 w-12 shrink-0 object-contain',
        className,
      )}
    />
  );
}

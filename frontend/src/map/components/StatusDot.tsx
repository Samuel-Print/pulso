import { BUSINESS_STATUS_STYLES } from '../../establishments/constants';
import type { BusinessStatus } from '../../establishments/types';
import { cn } from '../../shared/utils/cn';
import { DOT_RING_STYLES } from '../constants';

interface StatusDotProps {
  status: BusinessStatus;
  // Draws a soft ring of the same color around the dot (used in the detail panel)
  halo?: boolean;
  className?: string;
}

// Small colored circle that tells the business status. Decorative: the status name is always written next to it
export function StatusDot({ status, halo = false, className }: StatusDotProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-block shrink-0 rounded-full',
        BUSINESS_STATUS_STYLES[status].dot,
        halo ? cn('size-3 ring-[5px]', DOT_RING_STYLES[status]) : 'size-2.5',
        className
      )}
    />
  );
}

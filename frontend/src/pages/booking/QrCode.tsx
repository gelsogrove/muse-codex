import styles from './QrCode.module.scss';
import { qrModules } from '../../../../backend/src/shared/qrModules';

/** A value as a QR code, always dark on white. */
export function QrCode({ value, label }: { value: string; label: string }) {
  const { size, runs } = qrModules(value);
  return (
    <svg className={styles.qr} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} shapeRendering="crispEdges">
      <rect className={styles.light} width={size} height={size} />
      <path className={styles.dark} d={runs.map(([x, y, length]) => `M${x} ${y}h${length}v1h-${length}z`).join('')} />
    </svg>
  );
}

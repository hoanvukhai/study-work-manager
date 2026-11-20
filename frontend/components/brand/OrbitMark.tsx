/**
 * Logo Orbit (plan/12 7.10): một hành tinh, một quỹ đạo nghiêng và một vệ tinh nhỏ.
 * Mỗi Không gian là một hành tinh, Trang chủ là cả quỹ đạo. Màu theo currentColor.
 */
export default function OrbitMark({ size = 20, className }: { size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(-25 12 12)" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="12" cy="12" r="4" fill="currentColor" />
      <circle cx="21.06" cy="7.77" r="1.9" fill="currentColor" />
    </svg>
  );
}

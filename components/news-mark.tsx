export default function NewsMark({ size = 30, color = 'currentColor' }: { size?: number; color?: string }) {
  return (
    <svg className="news-mark" width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path d="M5 25V7h5l12 18h5V7" stroke={color} strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M5 16h7M20 16h7" stroke={color} strokeWidth="2" />
      <circle cx="27" cy="5" r="3" fill={color} />
    </svg>
  );
}

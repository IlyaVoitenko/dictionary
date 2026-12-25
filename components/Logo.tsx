/** Знак End Words — две карточки, тот же, что на значке приложения. */
export default function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg className="logo-mark" width={size} height={size} viewBox="0 0 512 512" aria-hidden="true">
      <rect width="512" height="512" rx="120" fill="#4255ff" />
      <rect x="136" y="176" width="270" height="190" rx="28" fill="#a8b1ff" />
      <rect x="106" y="146" width="270" height="190" rx="28" fill="#fff" />
      <rect x="150" y="200" width="150" height="24" rx="12" fill="#4255ff" />
      <rect x="150" y="250" width="100" height="24" rx="12" fill="#ffcd1f" />
    </svg>
  );
}

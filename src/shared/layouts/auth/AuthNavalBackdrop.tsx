export function AuthNavalBackdrop() {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
      <img src="/images/auth-bg.webp" alt="" className="h-full w-full object-cover object-bottom" />
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(6, 18, 43, 0.58) 0%, rgba(6, 18, 43, 0.42) 45%, rgba(6, 18, 43, 0.72) 100%)',
        }}
      />
    </div>
  );
}

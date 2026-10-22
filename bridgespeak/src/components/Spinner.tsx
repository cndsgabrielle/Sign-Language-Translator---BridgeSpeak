export default function Spinner() {
  return (
    <svg
      width="48"
      height="48"
      viewBox="0 0 48 48"
      fill="none"
      className="animate-spin"
      aria-hidden="true"
    >
      <circle cx="24" cy="24" r="18" stroke="#e5e7eb" strokeWidth="4" fill="none" />
      <path
        d="M24 6 A18 18 0 0 1 42 24"
        stroke="#0038A8"
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

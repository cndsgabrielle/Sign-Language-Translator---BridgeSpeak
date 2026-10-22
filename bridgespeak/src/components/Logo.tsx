interface LogoProps {
  className?: string;
}

/** The BridgeSpeak hand mark (transparent PNG, no background). */
export default function Logo({ className = "h-9 w-auto" }: LogoProps) {
  return (
    <img
      src={`${import.meta.env.BASE_URL}logo.png`}
      alt=""
      aria-hidden="true"
      className={className}
      draggable={false}
    />
  );
}

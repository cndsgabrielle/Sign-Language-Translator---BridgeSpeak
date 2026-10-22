import Logo from "./Logo";

export default function Footer() {
  return (
    <footer className="bg-primary px-4 py-8">
      <div className="mx-auto flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-6 text-sm">
        <div className="flex items-center gap-2">
          <Logo className="h-7 w-auto" />
          <span className="font-display font-bold text-white">BridgeSpeak</span>
        </div>
        <span className="hidden text-blue-300/60 sm:inline" aria-hidden="true">·</span>
        <p className="text-sm text-blue-200">
          AI Sign Language Interpretation
        </p>
        <span className="hidden text-blue-300/60 sm:inline" aria-hidden="true">·</span>
        <p className="text-xs text-blue-300">© {new Date().getFullYear()} BridgeSpeak</p>
      </div>
    </footer>
  );
}

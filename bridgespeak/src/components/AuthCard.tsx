import type { ReactNode } from "react";
import Logo from "./Logo";

interface AuthCardProps {
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}

/** Shared card layout for the Log In and Sign Up pages. */
export default function AuthCard({ subtitle, children, footer }: AuthCardProps) {
  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 py-16">
      <div className="w-full max-w-md rounded-3xl border border-gray-100 bg-white p-10 shadow-lg">
        <div className="mb-8 flex flex-col items-center">
          <Logo className="h-12 w-auto" />
          <h1 className="mt-3 font-display text-2xl font-bold text-primary">BridgeSpeak</h1>
          <p className="mt-1 text-sm text-gray-500">{subtitle}</p>
        </div>
        {children}
        <p className="mt-6 text-center text-sm text-gray-500">{footer}</p>
      </div>
    </div>
  );
}

export const inputClass =
  "w-full rounded-xl border border-gray-200 px-4 py-3 text-sm transition focus:border-transparent focus:outline-none focus:ring-2 focus:ring-primary";

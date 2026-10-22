import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import AuthCard, { inputClass } from "@/components/AuthCard";
import { useAuth } from "@/context/AuthContext";
import { resendConfirmationEmail } from "@/services/auth";

export default function LoginPage() {
  const { user, logIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string } | null)?.from ?? "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState("");

  if (user) return <Navigate to={redirectTo} replace />;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Please fill in all fields.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await logIn({ email, password });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not log in. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCard
      subtitle="Sign in to your account"
      footer={
        <>
          Don't have an account?{" "}
          <Link to="/signup" className="font-semibold text-primary hover:underline">
            Sign Up
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-gray-700">
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-gray-700">
            Password
          </label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className={inputClass}
          />
        </div>

        {error && (
          <div role="alert" className="flex flex-col gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-danger">
            <p className="flex items-center gap-1.5 font-medium">
              <span aria-hidden="true">⚠</span> {error}
            </p>
            {error.toLowerCase().includes("email not confirmed") && (
              <div className="flex flex-col gap-1.5 border-t border-red-200/60 pt-2 text-xs text-gray-700">
                <p>
                  This account was created while email confirmation was required. Please check your inbox (and Spam folder) for the verification link, or click below:
                </p>
                <button
                  type="button"
                  onClick={async () => {
                    if (!email) return;
                    try {
                      setResending(true);
                      await resendConfirmationEmail(email);
                      setResendMessage("Verification email resent! Check your inbox.");
                    } catch (err) {
                      setResendMessage(err instanceof Error ? err.message : "Failed to resend email.");
                    } finally {
                      setResending(false);
                    }
                  }}
                  disabled={resending}
                  className="font-semibold text-primary underline text-left hover:opacity-80 disabled:opacity-50"
                >
                  {resending ? "Sending link…" : "Resend confirmation email"}
                </button>
                {resendMessage && (
                  <p className="text-emerald-700 font-medium">{resendMessage}</p>
                )}
              </div>
            )}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="mt-2 w-full rounded-xl bg-primary py-3 font-bold text-white transition hover:opacity-90 disabled:opacity-60"
        >
          {loading ? "Signing in…" : "Log In"}
        </button>
      </form>
    </AuthCard>
  );
}

import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="font-display text-4xl font-bold text-primary">Page not found</h1>
      <p className="text-gray-500">The page you are looking for doesn't exist.</p>
      <Link to="/" className="rounded-xl bg-primary px-6 py-3 font-bold text-white hover:opacity-90">
        Back to Home
      </Link>
    </div>
  );
}

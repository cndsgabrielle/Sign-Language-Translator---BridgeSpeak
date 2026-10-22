import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { listHistory } from "@/services/history";
import type { HistoryEntry } from "@/types";

const th = "px-6 py-4 text-xs font-bold uppercase tracking-wide text-primary font-display";

export default function HistoryPage() {
  const { user, ready } = useAuth();
  const [entries, setEntries] = useState<HistoryEntry[] | null>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    listHistory(user.id).then((list) => {
      if (!cancelled) setEntries(list);
    });
    return () => {
      cancelled = true;
    };
  }, [user]);

  if (ready && !user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="px-4 py-12">
      <div className="mx-auto max-w-4xl">
        <h1 className="mb-2 text-3xl font-bold text-primary">Translation History</h1>
        <p className="mb-6 text-sm text-gray-400">View your past translations here.</p>


        {entries === null ? (
          <p className="text-sm text-gray-400">Loading…</p>
        ) : entries.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-gray-200 bg-white p-16 text-center">
            <svg width="48" height="48" viewBox="0 0 48 48" fill="none" opacity="0.25" aria-hidden="true">
              <circle cx="24" cy="24" r="18" stroke="#0038A8" strokeWidth="2.5" />
              <line x1="24" y1="14" x2="24" y2="26" stroke="#0038A8" strokeWidth="2.5" strokeLinecap="round" />
              <circle cx="24" cy="32" r="2" fill="#0038A8" />
            </svg>
            <p className="text-sm text-gray-400">
              No translations yet.{" "}
              <Link to="/translate" className="font-semibold text-primary hover:underline">
                Head to Translate
              </Link>{" "}
              to get started.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-gray-100 bg-white shadow-sm">
            <table className="w-full">
              <thead>
                <tr className="bg-primary-50">
                  <th className={`${th} text-left`}>Date</th>
                  <th className={`${th} text-left`}>Type</th>
                  <th className={`${th} text-left`}>Filipino Sign</th>
                  <th className={`${th} text-left`}>English</th>
                  <th className={`${th} text-left`}>Category</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry, i) => (
                  <tr key={entry.id} className={i % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                    <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                      {new Date(entry.createdAt).toLocaleString("en-PH", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                      {entry.mode === "video" ? "Video" : "Letter"}
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-display text-sm font-bold text-gray-800">{entry.sign}</span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600 italic">
                      {entry.englishSign || "—"}
                    </td>
                    <td className="px-6 py-4">
                      <span className="rounded-full bg-primary-50 px-2.5 py-1 text-xs font-semibold text-primary">
                        {entry.category}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

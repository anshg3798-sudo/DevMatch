import { useState } from "react";
import api from "../api/axios";
import { useAuth } from "../context/session";
export default function ResumeDownload({ studentId }) {
  const { user } = useAuth();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function download() {
    setBusy(true);
    setError("");
    try {
      const { data } = await api.get(
        "/users/resume/" + (studentId || user.id),
        { responseType: "blob" },
      );
      const link = document.createElement("a");
      link.href = URL.createObjectURL(data);
      link.download = "resume.pdf";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    } catch {
      setError("Resume unavailable. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <span>
      <button
        type="button"
        className="text-indigo-300 hover:underline"
        disabled={busy}
        onClick={download}
      >
        {busy ? "Downloading..." : "Download resume"}
      </button>
      {error && (
        <span role="alert" className="block text-red-400">
          {error}
        </span>
      )}
    </span>
  );
}

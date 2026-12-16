import { useState } from "react";
import { Link } from "react-router-dom";
import API from "../../api/axios";

export default function EmailCode({ email, code, setCode, change = false }) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [requested, setRequested] = useState(false);

  function editEmail() {
    setCode("");
    setNotice("");
    setError("");
    setRequested(false);
    const field = document.getElementById("verification-email");
    field?.focus();
    field?.select();
  }

  async function send() {
    const field = document.getElementById("verification-email");
    if (field && !field.reportValidity()) return;
    setBusy(true);
    setError("");
    try {
      const { data } = await API.post(change ? "/auth/email-change/code" : "/auth/signup/code", { email });
      if (!field?.isConnected) return;
      setCode("");
      setRequested(true);
      setNotice(data.message);
    } catch (err) {
      setError(err.response?.data?.message || "Could not request a code. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="mt-3 space-y-3">
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" onClick={send} disabled={busy || !email.trim()}
        className="rounded-lg border border-indigo-400 px-3 py-2 text-sm text-indigo-200 disabled:opacity-50">
        {busy ? "Checking email..." : requested ? "Resend code" : "Send verification code"}
      </button>
      {(requested || error) && <button type="button" onClick={editEmail} disabled={busy}
        className="text-sm text-indigo-300 underline underline-offset-4">Edit email</button>}
    </div>
    {error ? <p role="alert" className="text-sm text-red-300">{error}</p> :
      <p role="status" className="text-sm text-zinc-300">{notice || "Request a code to verify your email address."}</p>}
    {requested && !change && <p className="text-sm text-zinc-400">Already registered? <Link to="/login" className="text-indigo-300 underline">Sign in</Link> instead.</p>}
    <label className="block text-sm text-zinc-300">Email verification code
      <input required inputMode="numeric" autoComplete="one-time-code" maxLength={6}
        pattern="[0-9]{6}" placeholder="6-digit code" value={code}
        onChange={event => setCode(event.target.value.replace(/\D/g, ""))}
        className="mt-2 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-3 text-white focus:border-indigo-500" />
    </label>
  </div>;
}

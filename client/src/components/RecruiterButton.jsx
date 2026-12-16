import { useRef, useState } from "react";
import { UserRound, X } from "lucide-react";
import API from "../api/axios";
import RecruiterCard from "./RecruiterCard";

export default function RecruiterButton({ projectId }) {
  const modal = useRef(null);
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState("");
  const current = useRef(0);

  async function open() {
    const request = ++current.current;
    setProfile(null);
    setError("");
    if (!modal.current.open) modal.current.showModal();
    try {
      const { data } = await API.get("/projects/" + projectId + "/recruiter");
      if (current.current === request) setProfile(data.profile);
    } catch (err) {
      if (current.current === request) setError(err.response?.data?.message || "Could not load this profile.");
    }
  }

  return <>
    <button type="button" onClick={open} aria-haspopup="dialog" className="mt-3 inline-flex items-center gap-2 rounded-lg border border-indigo-400/40 px-3 py-2 text-sm font-medium text-indigo-200 hover:bg-indigo-500/15">
      <UserRound size={16} /> View Recruiter Profile
    </button>
    <dialog ref={modal} aria-labelledby="profile-heading" className="m-auto max-h-[90dvh] w-[92vw] max-w-md overflow-y-auto rounded-2xl border border-zinc-700 bg-zinc-900 p-6 text-white shadow-xl backdrop:bg-black/70">
      <div className="mb-5 flex items-center justify-between">
        <h2 id="profile-heading" className="text-sm font-medium text-zinc-300">Recruiter profile</h2>
        <button type="button" aria-label="Close profile" onClick={() => modal.current.close()} className="rounded-lg p-2 hover:bg-zinc-800"><X size={18}/></button>
      </div>
      {profile ? <RecruiterCard profile={profile} /> : error ?
        <div role="alert">{error} <button onClick={open} className="text-indigo-300 underline">Retry</button></div>
        : <p role="status">Loading profile...</p>}
    </dialog>
  </>;
}

import { useEffect, useState } from "react";
import DashboardLayout from "../components/dashboard/DashboardLayout";
import RecruiterCard from "../components/RecruiterCard";
import EmailCode from "../components/auth/EmailCode";
import { useAuth } from "../context/session";
import { getProfile, updateProfile } from "../services/userService";

const input = "mt-2 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-3 text-base text-white outline-none focus:border-indigo-400";
const fields = [
  ["name", "Full name", 100, "Your name"],
  ["title", "Role or title", 80, "Project lead"],
  ["organization", "Organization or college", 100, "Team, company or college"],
  ["linkedin", "LinkedIn profile", 200, "https://www.linkedin.com/in/your-name"],
];

function Editor({ initial }) {
  const { login, token, user } = useAuth();
  const [view, setView] = useState(initial.studentView);
  const [draft, setDraft] = useState({ ...initial.recruiterProfile, name: initial.name, email: initial.email });
  const [original, setOriginal] = useState(initial.email);
  const [code, setCode] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const changed = draft.email.trim().toLowerCase() !== original;
  function field(key) {
    return { value: draft[key] || "", onChange: event => {
      setDraft({ ...draft, [key]: event.target.value });
      if (key === "email") setCode("");
      setSaved(false);
      setError("");
    }};
  }
  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      const { name, email, ...recruiterProfile } = draft;
      const { user: updated } = await updateProfile({ name, email, recruiterProfile, code });
      setDraft({ ...updated.recruiterProfile, name: updated.name, email: updated.email });
      setView({ ...view, emailVerified: Boolean(updated.emailVerifiedAt) });
      setOriginal(updated.email);
      setCode("");
      login({ ...user, name: updated.name, email: updated.email }, token);
      setSaved(true);
    } catch (err) {
      setError(err.response?.data?.message || "Could not save your changes. Please try again.");
    } finally {
      setSaving(false);
    }
  }
  return (
    <div className="mx-auto max-w-5xl text-white">
      <h1 className="text-3xl font-semibold">Recruiter profile</h1>
      <p className="mt-2 text-sm text-zinc-400">Introduce yourself to students considering your projects.</p>
      <div className="mt-7 grid items-start gap-6 xl:grid-cols-[1.4fr_1fr]">
        <form onSubmit={submit}>
          <fieldset disabled={saving} className="min-w-0 space-y-5 rounded-2xl border border-zinc-800 bg-zinc-900 p-5 sm:p-6">
            <h2 className="font-semibold">About you</h2>
            <p className="text-sm text-zinc-400">Only your name is required here. Leave out private contact details.</p>
            {fields.map(([key,label,limit,placeholder]) => (
              <label key={key} className="block text-sm text-zinc-300">{label}
                <input {...field(key)} required={key === "name"} placeholder={placeholder} maxLength={limit} className={input} />
              </label>
            ))}
            <label className="block text-sm text-zinc-300">Introduction
              <textarea {...field("about")} rows={4} maxLength={400} placeholder="What do you build, and how do you work with students?" className={input} />
              <span className="block text-right text-xs text-zinc-400">{draft.about?.length || 0}/400</span>
            </label>
            <div className="border-t border-zinc-800 pt-5">
              <label className="block text-sm text-zinc-300">Account email (private)
                <input {...field("email")} required id="verification-email" type="email" className={input} />
              </label>
              {changed && <EmailCode key={draft.email} change email={draft.email} code={code} setCode={setCode} />}
            </div>
            {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
            {saved && <p role="status" className="text-sm text-emerald-300">Profile saved.</p>}
            <button disabled={saving} className="rounded-lg bg-indigo-600 px-5 py-3 font-medium hover:bg-indigo-500 disabled:opacity-50">{saving ? "Saving..." : "Save changes"}</button>
          </fieldset>
        </form>
        <aside className="min-w-0 rounded-2xl border border-zinc-800 bg-zinc-900 p-6 xl:sticky xl:top-6">
          <h2 className="mb-6 text-sm font-medium text-zinc-300">Student preview</h2>
          <RecruiterCard profile={{ ...view, ...draft, emailVerified: !changed && view.emailVerified, linkedin: draft.linkedin?.trim().replace(/^(?:https:\/\/)?(?:www\.)?linkedin\.com\/in\/([a-z0-9_-]+)\/?(?:[?#].*)?$/i,"https://www.linkedin.com/in/$1") }} />
        </aside>
      </div>
    </div>
  );
}

export default function Profile() {
  const [initial, setInitial] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    getProfile().then(({ user }) => { if (active) setInitial(user); })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, []);
  return <DashboardLayout>
    {initial ? <Editor initial={initial} /> :
      <p role="status" className="text-zinc-300">{failed ? "Could not load your profile. Refresh to retry." : "Loading profile..."}</p>}
  </DashboardLayout>;
}

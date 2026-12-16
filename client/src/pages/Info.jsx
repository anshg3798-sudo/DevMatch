export default function Info() {
  return (
    <main className="min-h-screen bg-zinc-950 px-6 py-16 text-zinc-200">
      <article className="mx-auto max-w-xl space-y-6 leading-7">
        <h1 className="text-3xl font-semibold">Privacy and terms of use</h1>
        <p>
          DevMatch stores your account details, profile, applications and
          messages. We use email to verify accounts and send account and
          application updates.
        </p>
        <p>
          Project listings and their creators\u0027 names are public. Students
          can view recruiter profiles. Recruiters can search student profiles
          and see portfolio links. Applying shares your email and current resume
          with the project owner. Only upload information you want to share.
        </p>
        <p>
          Use accurate information and credit collaborators. Connecting GitHub
          lets DevMatch compare your linked account with public repository
          activity. Activity alone cannot establish authorship. Match scores
          compare profile details with project requirements.
        </p>
        <p>
          Use applicant information only to review applications. Do not
          impersonate anyone, send spam or redistribute resumes.
        </p>
        <a href="/" className="text-indigo-300 underline">
          Back to DevMatch
        </a>
      </article>
    </main>
  );
}

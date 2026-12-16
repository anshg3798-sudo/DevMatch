const { Resolver } = require("node:dns/promises");
const resolver = new Resolver({ timeout: 1800, tries: 2 });

async function acceptsMail(domain, dns = resolver) {
  // Check routing only. A valid mail domain cannot prove a mailbox exists.
  try {
    const records = await dns.resolveMx(domain);
    if (records.length) return records.some(({ exchange }) => exchange && exchange !== ".");
  } catch (err) {
    if (err.code === "ENOTFOUND") return false;
    if (err.code !== "ENODATA") throw err;
  }
  // Without MX, SMTP can fall back to the domain's address records.
  const answers = await Promise.allSettled([dns.resolve4(domain), dns.resolve6(domain)]);
  if (answers.some(r => r.status === "fulfilled" && r.value.length)) return true;
  const failure = answers.find(r => r.status === "rejected" && !["ENOTFOUND", "ENODATA"].includes(r.reason.code));
  if (failure) throw failure.reason;
  return false;
}
module.exports = { acceptsMail };

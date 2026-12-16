require("dotenv").config({ quiet: true });
const mail = require("./services/mail");
mail.verify().then(() => console.log("Gmail SMTP authentication succeeded. No email sent."))
  .catch(error => {
    console.error(mail.reason(error), "Check GMAIL_USER, the 16-character app password and access to smtp.gmail.com on port 465.");
    process.exitCode = 1;
  });

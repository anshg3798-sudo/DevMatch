const mail = require("./mail");
const Application = require("../models/Application");

const retryDelay = 60 * 1000;
const retryWindow = 23 * 60 * 60 * 1000;
let running = false;

async function deliverSelectionEmails() {
  if (running || !mail.configured()) return;
  running = true;

  try {
    for (let count = 0; count < 10; count += 1) {
      const now = new Date();
      const application = await Application.findOneAndUpdate({
        "selectionEmail.nextAttemptAt": { $lte: now },
        $or: [
          { "selectionEmail.retryUntil": null },
          { "selectionEmail.retryUntil": { $gt: now } },
        ],
      }, [{
        $set: {
          "selectionEmail.nextAttemptAt": new Date(now.getTime() + retryDelay),
          "selectionEmail.retryUntil": {
            $ifNull: ["$selectionEmail.retryUntil", new Date(now.getTime() + retryWindow)],
          },
        },
      }], { returnDocument: "after", updatePipeline: true, timestamps: false }).select("+selectionEmail");

      if (!application) break;

      const email = application.selectionEmail;
      const rejected = email.status === "Rejected";
      const message = rejected
        ? `Thank you for applying to "${email.projectTitle}". The recruiter has decided not to move forward with your application. You can continue browsing and applying to other projects on DevMatch.`
        : `Congratulations! Your application for "${email.projectTitle}" has been accepted. The recruiter will contact you about the next steps.`;
      try {
        await mail.send({
            to: email.to,
            messageId: "<selection-" + application.id + "-" + (email.decisionId || "original") + "@devmatch.local>",
            subject: rejected ? "Your DevMatch application was rejected" : "Your DevMatch application was accepted",
            text: message,
        });

        await Application.updateOne({
          _id: application._id,
          "selectionEmail.decisionId": email.decisionId ?? { $exists: false },
        }, {
          $set: { selectionEmail: { sentAt: new Date() } },
        }, { timestamps: false });
      } catch (error) {
        console.warn("Selection email attempt failed:", application.id, mail.reason(error));
      }
    }
  } catch (error) {
    console.warn("Unable to process selection emails:", error.name);
  } finally {
    running = false;
  }
}

function startSelectionEmailWorker() {
  if (!mail.configured()) {
    console.warn("Selection emails will queue until Gmail SMTP is configured.");
    return;
  }
  void deliverSelectionEmails();
  setInterval(deliverSelectionEmails, 15000).unref();
}

module.exports = { startSelectionEmailWorker, deliverSelectionEmails };


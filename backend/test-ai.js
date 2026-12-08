
import analyzeEmailWithAI from "./src/utils/aiAnalyzer.js";

const testEmails = [
  {
    name: "Normal Email",
    sender: "team@example.com",
    content: `
Subject: Weekly Project Meeting

Hello Team,

This is a reminder about our weekly project meeting
scheduled for Monday at 10 AM.

Please review your project updates before the meeting.

Thank you,
Project Team
`
  },
  {
    name: "Suspicious Email",
    sender: "security-alert@fakebank-example.com",
    content: `
Subject: URGENT! Your Bank Account Will Be Suspended

Your bank account has been temporarily suspended.

Verify your password immediately using this link:
http://192.168.1.1/login

Enter your password, OTP and bank details within 24 hours
to avoid permanent suspension.

Thank you,
Bank Security Team
`
  }
];

const test = async () => {
  for (const email of testEmails) {
    try {
      console.log("\n================================");
      console.log("Testing:", email.name);
      console.log("================================");

      const result = await analyzeEmailWithAI(
        email.content,
        email.sender
      );

      console.log(JSON.stringify(result, null, 2));

    } catch (error) {
      console.error("TEST FAILED:", error.message);
    }
  }
};

test();

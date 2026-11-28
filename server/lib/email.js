import nodemailer from "nodemailer";

function createTransporter() {
  return nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_APP_PASSWORD,
    },
  });
}

export async function sendOtpEmail(to, otp) {
  const transporter = createTransporter();

  await transporter.sendMail({
    from: `"Scholarship Slot System" <${process.env.GMAIL_USER}>`,
    to,
    subject: "Your Student Login OTP",

    text: `
Your Scholarship Slot System verification code is: ${otp}

This code expires in 5 minutes.
Do not share this code with anyone.
`,

    html: `
      <div style="font-family: Arial, sans-serif; max-width: 500px;">
        <h2>Student Login Verification</h2>
        <p>Your verification code is:</p>
        <h1 style="letter-spacing: 6px;">${otp}</h1>
        <p>This code expires in <strong>5 minutes</strong>.</p>
        <p>Do not share this code with anyone.</p>
      </div>
    `,
  });
}
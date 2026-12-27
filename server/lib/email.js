import { Resend } from "resend";
import nodemailer from "nodemailer";

const DEFAULT_SENDER_NAME = "Scholarship Slot System";

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[char];
  });
}

async function sendViaBrevo({ to, subject, text, html }) {
  const apiKey = process.env.BREVO_API_KEY?.trim();
  const senderEmail = (
    process.env.BREVO_SENDER_EMAIL ||
    process.env.GMAIL_USER ||
    ""
  ).trim();
  const senderName = (
    process.env.BREVO_SENDER_NAME || DEFAULT_SENDER_NAME
  ).trim();

  if (!apiKey) {
    throw new Error("BREVO_API_KEY is not configured.");
  }

  if (!senderEmail) {
    throw new Error("BREVO_SENDER_EMAIL is not configured.");
  }

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      accept: "application/json",
      "api-key": apiKey,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      sender: {
        name: senderName,
        email: senderEmail,
      },
      to: [{ email: to }],
      subject,
      textContent: text,
      htmlContent: html,
    }),
    signal: AbortSignal.timeout(15000),
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const detail = data?.message || data?.code || `HTTP ${response.status}`;
    throw new Error(`Brevo email failed: ${detail}`);
  }

  console.log("Email accepted by Brevo:", {
    messageId: data?.messageId,
    to,
  });

  return data;
}

async function sendViaResend({ to, subject, text, html }) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail = process.env.RESEND_FROM_EMAIL?.trim();

  if (!apiKey) {
    throw new Error("RESEND_API_KEY is not configured.");
  }

  if (!fromEmail) {
    throw new Error("RESEND_FROM_EMAIL is not configured.");
  }

  const resend = new Resend(apiKey);

  const { data, error } = await resend.emails.send({
    from: fromEmail,
    to,
    subject,
    text,
    html,
  });

  if (error) {
    throw new Error(`Resend email failed: ${error.message}`);
  }

  console.log("Email accepted by Resend:", {
    id: data?.id,
    to,
  });

  return data;
}

async function sendViaGmail({ to, subject, text, html }) {
  const user = process.env.GMAIL_USER?.trim();
  const pass = process.env.GMAIL_APP_PASSWORD?.trim();
  const senderName = (
    process.env.BREVO_SENDER_NAME || DEFAULT_SENDER_NAME
  ).trim();

  if (!user || !pass) {
    throw new Error("GMAIL_USER or GMAIL_APP_PASSWORD is not configured.");
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user,
      pass,
    },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
  });

  const info = await transporter.sendMail({
    from: `"${senderName}" <${user}>`,
    to,
    subject,
    text,
    html,
  });

  console.log("Email accepted by Gmail SMTP:", {
    messageId: info.messageId,
    to,
  });

  return info;
}

function getConfiguredProviders() {
  const explicitProvider = process.env.EMAIL_PROVIDER?.trim().toLowerCase();

  if (explicitProvider === "brevo") {
    return [{ name: "brevo", send: sendViaBrevo }];
  }

  if (explicitProvider === "resend") {
    return [{ name: "resend", send: sendViaResend }];
  }

  if (explicitProvider === "gmail") {
    return [{ name: "gmail", send: sendViaGmail }];
  }

  const providers = [];

  if (
    process.env.BREVO_API_KEY?.trim() &&
    (process.env.BREVO_SENDER_EMAIL?.trim() || process.env.GMAIL_USER?.trim())
  ) {
    providers.push({ name: "brevo", send: sendViaBrevo });
  }

  if (
    process.env.RESEND_API_KEY?.trim() &&
    process.env.RESEND_FROM_EMAIL?.trim()
  ) {
    providers.push({ name: "resend", send: sendViaResend });
  }

  if (
    process.env.GMAIL_USER?.trim() &&
    process.env.GMAIL_APP_PASSWORD?.trim()
  ) {
    providers.push({ name: "gmail", send: sendViaGmail });
  }

  return providers;
}

async function sendEmail({ to, subject, text, html }) {
  const providers = getConfiguredProviders();

  if (providers.length === 0) {
    throw new Error(
      "No email provider is configured. Set BREVO_API_KEY + BREVO_SENDER_EMAIL (recommended), RESEND_API_KEY + RESEND_FROM_EMAIL, or GMAIL_USER + GMAIL_APP_PASSWORD."
    );
  }

  const errors = [];

  for (const provider of providers) {
    try {
      return await provider.send({ to, subject, text, html });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : String(error);
      console.error(`Email delivery via ${provider.name} failed:`, message);
      errors.push(`${provider.name}: ${message}`);
    }
  }

  throw new Error(`All configured email providers failed (${errors.join(" | ")})`);
}

export async function sendOtpEmail(to, otp, studentName = "") {
  const trimmedName = typeof studentName === "string" ? studentName.trim() : "";
  const greetingText = trimmedName ? `Hello ${trimmedName},\n\n` : "";
  const greetingHtml = trimmedName
    ? `<p>Hello ${escapeHtml(trimmedName)},</p>`
    : "";

  await sendEmail({
    to,
    subject: "Your Student Login OTP",

    text: `${greetingText}Your Scholarship Slot System verification code is: ${otp}

This code expires in 5 minutes.
Do not share this code with anyone.
`,

    html: `
      <div style="font-family: Arial, sans-serif; max-width: 500px; color: #26352b;">
        <h2>Student Login Verification</h2>
        ${greetingHtml}
        <p>Your verification code is:</p>
        <h1 style="letter-spacing: 6px; color: #244b38;">${escapeHtml(otp)}</h1>
        <p>This code expires in <strong>5 minutes</strong>.</p>
        <p>Do not share this code with anyone.</p>
      </div>
    `,
  });
}

export async function sendBookingNotificationEmail(
  to,
  notification,
  booking
) {

  const startAt = new Date(booking.slot.startAt);
  const endAt = new Date(booking.slot.endAt);

  const dateFormatter = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  const timeFormatter = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });

  const studentName = escapeHtml(booking.student.fullName);
  const bookingCode = escapeHtml(booking.bookingCode);
  const venueName = escapeHtml(booking.slot.venue.name);
  const building = escapeHtml(booking.slot.venue.building);
  const facultyName = escapeHtml(booking.slot.faculty.fullName);

  const date = dateFormatter.format(startAt);
  const startTime = timeFormatter.format(startAt);
  const endTime = timeFormatter.format(endAt);

  let subject = "Scholarship Verification Notification";

  if (notification.type === "BOOKING_CONFIRMED") {
    subject = "Your Scholarship Verification Booking is Confirmed";
  } else if (notification.type === "REMINDER_24_HOURS") {
    subject = "Reminder: Your Verification Slot is Tomorrow";
  } else if (notification.type === "REMINDER_1_HOUR") {
    subject = "Reminder: Your Verification Slot is in 1 Hour";
  }

  const text = `
Hello ${booking.student.fullName},

${notification.message}

Booking Reference: ${booking.bookingCode}
Verification Date: ${date}
Verification Time: ${startTime} - ${endTime}
Venue: ${booking.slot.venue.name}
Building: ${booking.slot.venue.building}
Assigned Faculty: ${booking.slot.faculty.fullName}

Please arrive on time and bring your required documents.

Scholarship Slot System
`;

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 550px; margin: auto; color: #26352b;">
      <h2>${escapeHtml(notification.title)}</h2>

      <p>Hello ${studentName},</p>
      <p>${escapeHtml(notification.message)}</p>

      <div style="background: #f3f7f4; padding: 18px; border-radius: 8px;">
        <p><strong>Booking Reference:</strong> ${bookingCode}</p>
        <p><strong>Verification Date:</strong> ${date}</p>
        <p><strong>Verification Time:</strong> ${startTime} - ${endTime}</p>
        <p><strong>Venue:</strong> ${venueName}</p>
        <p><strong>Building:</strong> ${building}</p>
        <p><strong>Assigned Faculty:</strong> ${facultyName}</p>
      </div>

      <p>Please arrive on time and bring your required documents.</p>
      <p>Regards,<br />Scholarship Slot System</p>
    </div>
  `;

 await sendEmail({
  to,
  subject,
  text,
  html,
});
}

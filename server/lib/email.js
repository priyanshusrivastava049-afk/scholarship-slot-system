import { Resend } from "resend";

async function sendEmail({ to, subject, text, html }) {
  if (!process.env.RESEND_API_KEY) {
    throw new Error("RESEND_API_KEY is not configured.");
  }

  if (!process.env.RESEND_FROM_EMAIL) {
    throw new Error("RESEND_FROM_EMAIL is not configured.");
  }

  const resend = new Resend(process.env.RESEND_API_KEY);

  const { data, error } = await resend.emails.send({
    from: process.env.RESEND_FROM_EMAIL,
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

export async function sendOtpEmail(to, otp) {
  await sendEmail({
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

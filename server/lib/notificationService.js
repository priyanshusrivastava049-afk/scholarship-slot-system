
export async function createBookingNotifications(tx, booking) {
  const now = new Date();

  const slotStart = new Date(booking.slot.startAt);

  const reminder24Hours = new Date(
    slotStart.getTime() - 24 * 60 * 60 * 1000
  );

  const reminder1Hour = new Date(
    slotStart.getTime() - 60 * 60 * 1000
  );

  const notifications = [
    {
      type: "BOOKING_CONFIRMED",
      title: "Booking Confirmed",
      message: "Your scholarship verification slot has been successfully allocated.",
      scheduledAt: now,
    },
  ];

  // Schedule reminders only if their scheduled time
  // has not already passed.
  if (reminder24Hours > now) {
    notifications.push({
      type: "REMINDER_24_HOURS",
      title: "Verification Reminder",
      message: "Your scholarship verification slot is in 24 hours.",
      scheduledAt: reminder24Hours,
    });
  }

  if (reminder1Hour > now) {
    notifications.push({
      type: "REMINDER_1_HOUR",
      title: "Final Verification Reminder",
      message: "Your scholarship verification slot is in 1 hour.",
      scheduledAt: reminder1Hour,
    });
  }

  await tx.studentNotification.createMany({
    data: notifications.map((notification) => ({
      ...notification,
      studentId: booking.studentId,
      bookingId: booking.id,
    })),
  });
}

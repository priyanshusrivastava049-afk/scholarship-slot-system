import prisma from "../lib/prisma.js";
import { sendBookingNotificationEmail } from "../lib/email.js";
const POLL_INTERVAL = 10 * 1000; // Check every 10 seconds
const MAX_ATTEMPTS = 5;
const BATCH_SIZE = 10;
async function getPendingNotifications() {
  const now = new Date();

  return prisma.studentNotification.findMany({
    where: {
      emailStatus: "PENDING",
      scheduledAt: {
        lte: now,
      },
      OR: [
        { nextAttemptAt: null },
        { nextAttemptAt: { lte: now } },
      ],
      emailAttempts: {
        lt: MAX_ATTEMPTS,
      },
    },
    orderBy: {
      scheduledAt: "asc",
    },
    take: BATCH_SIZE,
  });
}
async function claimNotification(notificationId) {
  const result = await prisma.studentNotification.updateMany({
    where: {
  id: notificationId,
  emailStatus: "PENDING",
  scheduledAt: {
    lte: new Date(),
  },
  OR: [
    { nextAttemptAt: null },
    { nextAttemptAt: { lte: new Date() } },
  ],
  emailAttempts: {
    lt: MAX_ATTEMPTS,
  },
},
    data: {
      emailStatus: "PROCESSING",
      processingAt: new Date(),
      emailAttempts: {
        increment: 1,
      },
    },
  });

  return result.count === 1;
}
async function recoverStaleNotifications() {
  const staleBefore = new Date(Date.now() - 5 * 60 * 1000);

  await prisma.studentNotification.updateMany({
    where: {
      emailStatus: "PROCESSING",
      processingAt: {
        lt: staleBefore,
      },
      emailAttempts: {
        lt: MAX_ATTEMPTS,
      },
    },
    data: {
      emailStatus: "PENDING",
      processingAt: null,
      nextAttemptAt: new Date(),
      emailLastError: "Recovered after interrupted email processing.",
    },
  });

  await prisma.studentNotification.updateMany({
    where: {
      emailStatus: "PROCESSING",
      processingAt: {
        lt: staleBefore,
      },
      emailAttempts: {
        gte: MAX_ATTEMPTS,
      },
    },
    data: {
      emailStatus: "FAILED",
      processingAt: null,
      nextAttemptAt: null,
      emailLastError: "Maximum attempts reached after interrupted processing.",
    },
  });
}
async function markEmailAsSent(notificationId) {
  await prisma.studentNotification.update({
    where: {
      id: notificationId,
    },
    data: {
      emailStatus: "SENT",
      emailSentAt: new Date(),
      processingAt: null,
      nextAttemptAt: null,
      emailLastError: null,
    },
  });
}
async function markEmailAsFailed(notificationId, error, attempts) {
  const shouldRetry = attempts < MAX_ATTEMPTS;

  const retryDelay = Math.min(
    60 * 60 * 1000,
    60 * 1000 * 2 ** (attempts - 1)
  );

  await prisma.studentNotification.update({
    where: {
      id: notificationId,
    },
    data: {
      emailStatus: shouldRetry ? "PENDING" : "FAILED",
      processingAt: null,
      nextAttemptAt: shouldRetry
        ? new Date(Date.now() + retryDelay)
        : null,
      emailLastError: String(error?.message || error).slice(0, 1000),
    },
  });
}
async function processNotification(notification) {
  const claimed = await claimNotification(notification.id);

  if (!claimed) {
    return;
  }

  try {
    const notificationWithDetails =
      await prisma.studentNotification.findUnique({
        where: {
          id: notification.id,
        },
        include: {
          student: true,
          booking: {
            include: {
                student: true,
              slot: {
                include: {
                  venue: true,
                  faculty: true,
                },
              },
            },
          },
        },
      });

    if (!notificationWithDetails) {
      throw new Error("Notification record not found.");
    }

    if (notificationWithDetails.booking.status !== "CONFIRMED") {
      await prisma.studentNotification.update({
        where: {
          id: notification.id,
        },
        data: {
          emailStatus: "FAILED",
          processingAt: null,
          emailLastError: "Booking is no longer confirmed.",
        },
      });

      return;
    }

    await sendBookingNotificationEmail(
      notificationWithDetails.student.email,
      notificationWithDetails,
      notificationWithDetails.booking
    );

    await markEmailAsSent(notification.id);

    console.log(`Notification ${notification.id} sent successfully.`);
  } catch (error) {
    console.error(
      `Failed to send notification ${notification.id}:`,
      error.message
    );

    await markEmailAsFailed(
      notification.id,
      error,
      notification.emailAttempts + 1
    );
  }
}
async function processPendingNotifications() {
  try {
    await recoverStaleNotifications();
    const notifications = await getPendingNotifications();

    if (notifications.length === 0) {
      return;
    }

    console.log(
      `Found ${notifications.length} pending notification(s).`
    );

    for (const notification of notifications) {
      await processNotification(notification);
    }
  } catch (error) {
    console.error("Notification worker error:", error);
  }
}
export function startNotificationWorker() {
  console.log("Notification worker started.");

  processPendingNotifications();

  setInterval(() => {
    processPendingNotifications();
  }, POLL_INTERVAL);
}
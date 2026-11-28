-- CreateTable
CREATE TABLE "StudentOtp" (
    "id" SERIAL NOT NULL,
    "studentId" INTEGER NOT NULL,
    "otpHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StudentOtp_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "StudentOtp_studentId_key" ON "StudentOtp"("studentId");

-- CreateIndex
CREATE INDEX "StudentOtp_expiresAt_idx" ON "StudentOtp"("expiresAt");

-- AddForeignKey
ALTER TABLE "StudentOtp" ADD CONSTRAINT "StudentOtp_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;

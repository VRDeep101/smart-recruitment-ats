const { z } = require("zod");

const cuidSchema = z.string().trim().min(1).max(191);
const roomSchema = z.string().trim().min(1).max(100).optional();
const interviewIdParamSchema = z.object({
  interviewId: cuidSchema,
}).strict();

const createInterviewSchema = z
  .object({
    applicationId: cuidSchema,
    scheduledAt: z.string().datetime({ offset: true }),
    durationMinutes: z.number().int().min(15).max(480).optional().default(60),
    interviewerId: cuidSchema.optional(),
    roomId: roomSchema,
  })
  .strict();

const rescheduleInterviewSchema = z
  .object({
    scheduledAt: z.string().datetime({ offset: true }),
    durationMinutes: z.number().int().min(15).max(480).optional(),
  })
  .strict();

module.exports = {
  createInterviewSchema,
  rescheduleInterviewSchema,
  interviewIdParamSchema,
};

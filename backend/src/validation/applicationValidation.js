const { z } = require("zod");

const applicationIdParamSchema = z.object({
  applicationId: z.string().trim().min(1).max(191),
}).strict();

const stageSchema = z.object({
  status: z.enum([
    "APPLIED",
    "SCREENING",
    "INTERVIEW",
    "SELECTED",
    "OFFERED",
    "REJECTED",
    "WITHDRAWN",
  ]),
}).strict();

module.exports = { applicationIdParamSchema, stageSchema };

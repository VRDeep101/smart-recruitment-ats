const fs = require("fs/promises");
const AdmZip = require("adm-zip");
const { prisma } = require("../config/prisma");
const { AppError } = require("../errors/AppError");
const { LocalResumeStorage } = require("../storage/localResumeStorage");

const storage = new LocalResumeStorage();
const ZIP_SIGNATURES = [
  Buffer.from([0x50, 0x4b, 0x03, 0x04]),
  Buffer.from([0x50, 0x4b, 0x05, 0x06]),
  Buffer.from([0x50, 0x4b, 0x07, 0x08]),
];

function validatePdf(buffer) {
  if (buffer.length < 25 || buffer.subarray(0, 5).toString("ascii") !== "%PDF-") {
    return false;
  }

  const contents = buffer.toString("latin1");
  const hasCrossReference = /(?:^|\n)xref(?:\r?\n|\s)/m.test(contents)
    || /\/Type\s*\/XRef\b/.test(contents);
  return (
    hasCrossReference &&
    /trailer\b/.test(contents) &&
    /startxref\s+\d+\s+%%EOF\s*$/.test(contents)
  );
}

function validateDocx(buffer) {
  if (!ZIP_SIGNATURES.some((signature) => buffer.subarray(0, 4).equals(signature))) {
    return false;
  }

  try {
    const archive = new AdmZip(buffer);
    const entries = new Set(archive.getEntries().map((entry) => entry.entryName));
    return entries.has("[Content_Types].xml") && entries.has("word/document.xml");
  } catch {
    return false;
  }
}

function sanitizeOriginalFilename(filename, extension) {
  const basename = filename
    .replace(/\\/g, "/")
    .split("/")
    .pop()
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .trim()
    .slice(0, 255);

  return basename || `resume${extension}`;
}

async function validateResumeFile(file) {
  if (!file) {
    throw new AppError(400, "Resume file is required", "RESUME_REQUIRED");
  }

  const buffer = await fs.readFile(file.path);
  const lowercaseName = file.originalname.toLowerCase();
  const extension = lowercaseName.endsWith(".pdf")
    ? ".pdf"
    : lowercaseName.endsWith(".docx")
      ? ".docx"
      : null;

  const valid =
    (extension === ".pdf" &&
      file.mimetype === "application/pdf" &&
      validatePdf(buffer)) ||
    (
      extension === ".docx" &&
      file.mimetype === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" &&
      validateDocx(buffer)
    );

  if (!valid) {
    await storage.temporaryCleanup(file);
    throw new AppError(400, "Only valid PDF or DOCX resumes are allowed", "INVALID_FILE_TYPE");
  }

  return extension;
}

async function replaceResume(candidateId, file) {
  const extension = await validateResumeFile(file);
  const storedFilename = storage.createStoredFilename(extension);
  let stored = false;

  try {
    await storage.moveTemporaryFile(file.path, storedFilename);
    stored = true;

    const existing = await prisma.resume.findUnique({
      where: { candidateId },
      select: { storedFilename: true },
    });

    await prisma.resume.upsert({
      where: { candidateId },
      create: {
        candidateId,
        storedFilename,
        originalName: sanitizeOriginalFilename(file.originalname, extension),
        mimeType: file.mimetype,
        fileSize: file.size,
      },
      update: {
        storedFilename,
        originalName: sanitizeOriginalFilename(file.originalname, extension),
        mimeType: file.mimetype,
        fileSize: file.size,
      },
    });

    if (existing?.storedFilename && existing.storedFilename !== storedFilename) {
      await storage.remove(existing.storedFilename).catch(() => undefined);
    }

    const resume = await prisma.resume.findUnique({
      where: { candidateId },
      select: {
        id: true,
        originalName: true,
        mimeType: true,
        fileSize: true,
        uploadedAt: true,
      },
    });

    return resume;
  } catch (error) {
    if (stored) {
      await storage.remove(storedFilename).catch(() => undefined);
    } else {
      await storage.temporaryCleanup(file).catch(() => undefined);
    }
    throw error;
  }
}

module.exports = { replaceResume };

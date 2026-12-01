const fs = require("fs");
const path = require("path");
const multer = require("multer");
const crypto = require("crypto");

const temporaryDirectory = path.resolve(process.cwd(), "uploads", ".tmp");
fs.mkdirSync(temporaryDirectory, { recursive: true, mode: 0o700 });

const storage = multer.diskStorage({
  destination(_request, _file, callback) {
    callback(null, temporaryDirectory);
  },
  filename(_request, file, callback) {
    const extension = path.extname(file.originalname).toLowerCase();
    const safeExtension = extension === ".pdf" || extension === ".docx"
      ? extension
      : ".upload";
    callback(null, `${crypto.randomUUID()}${safeExtension}`);
  },
});

function fileFilter(_request, file, callback) {
  const extension = path.extname(file.originalname).toLowerCase();
  const allowed =
    (extension === ".pdf" && file.mimetype === "application/pdf") ||
    (
      extension === ".docx" &&
      file.mimetype === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    );

  if (allowed) {
    callback(null, true);
    return;
  }

  const error = new multer.MulterError("LIMIT_UNEXPECTED_FILE", "resume");
  error.code = "UNSUPPORTED_FILE_TYPE";
  callback(error);
}

const resumeUpload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
}).single("resume");

module.exports = { resumeUpload };

const fs = require("fs/promises");
const path = require("path");
const crypto = require("crypto");
const { env } = require("../config/env");

class LocalResumeStorage {
  constructor(baseDirectory = env.UPLOAD_DIR) {
    this.baseDirectory = path.resolve(process.cwd(), baseDirectory);
  }

  async ensureDirectory() {
    await fs.mkdir(this.baseDirectory, { recursive: true, mode: 0o700 });
  }

  createStoredFilename(extension) {
    return `${crypto.randomUUID()}${extension}`;
  }

  async moveTemporaryFile(sourcePath, storedFilename) {
    await this.ensureDirectory();
    const destination = path.join(this.baseDirectory, storedFilename);
    await fs.rename(sourcePath, destination);
  }

  async remove(storedFilename) {
    if (!storedFilename) return;
    const destination = path.resolve(this.baseDirectory, storedFilename);
    const prefix = `${this.baseDirectory}${path.sep}`;
    if (!destination.startsWith(prefix)) return;

    try {
      await fs.unlink(destination);
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }

  async temporaryCleanup(file) {
    if (!file?.path) return;
    try {
      await fs.unlink(file.path);
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
}

module.exports = { LocalResumeStorage };

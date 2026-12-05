const fs = require("node:fs");
const path = require("node:path");
const AdmZip = require("adm-zip");
const bcrypt = require("bcrypt");

const uploadRoot = path.join(process.cwd(), "uploads");
fs.mkdirSync(uploadRoot, { recursive: true });
const fixtureStorage = fs.mkdtempSync(path.join(uploadRoot, ".day6-storage-"));
process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/test?schema=public";
process.env.JWT_SECRET = "test-only-day6-secret-with-more-than-32-characters";
process.env.JWT_EXPIRES_IN = "1h";
process.env.JWT_ISSUER = "smart-recruitment-ats";
process.env.JWT_AUDIENCE = "smart-recruitment-ats-web";
process.env.CORS_ORIGIN = "http://localhost:5173";
process.env.NODE_ENV = "test";
process.env.UPLOAD_DIR = fixtureStorage;
process.env.AUTH_RATE_LIMIT_WINDOW_MS = "60000";
process.env.AUTH_RATE_LIMIT_MAX = "100";
process.env.TRUST_PROXY = "0";

jest.mock("../src/config/prisma", () => ({
  prisma: {
    user: { findUnique: jest.fn() },
    resume: {
      findUnique: jest.fn(),
      upsert: jest.fn(),
    },
    notification: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
    application: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    interview: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    $transaction: jest.fn(),
  },
}));

const jwt = require("jsonwebtoken");
const request = require("supertest");
const app = require("../src/app");
const { env } = require("../src/config/env");
const { prisma } = require("../src/config/prisma");

const users = {
  candidateA: {
    id: "candidate-a",
    name: "Candidate A",
    email: "candidate-a@example.test",
    role: "CANDIDATE",
    organizationId: null,
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
  },
  candidateB: {
    id: "candidate-b",
    name: "Candidate B",
    email: "candidate-b@example.test",
    role: "CANDIDATE",
    organizationId: null,
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
  },
  hrA: {
    id: "hr-a",
    name: "HR A",
    email: "hr-a@example.test",
    role: "HR",
    organizationId: "org-a",
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
  },
};

function tokenFor(user, claims = {}, options = {}) {
  return jwt.sign(
    { sub: user.id, role: user.role, ...claims },
    options.secret || env.JWT_SECRET,
    {
      algorithm: options.algorithm || "HS256",
      issuer: env.JWT_ISSUER,
      audience: env.JWT_AUDIENCE,
      ...(options.expiresIn !== undefined ? { expiresIn: options.expiresIn } : { expiresIn: "1h" }),
    }
  );
}

function mockTransaction(tx) {
  prisma.$transaction.mockImplementation((callback) => callback(tx));
}

function clearMocks() {
  jest.clearAllMocks();
  prisma.user.findUnique.mockImplementation(async ({ where }) => (
    Object.values(users).find((user) => user.id === where.id) || null
  ));
}

function validPdf() {
  const header = "%PDF-1.4\n";
  const object = "1 0 obj\n<< /Type /Catalog >>\nendobj\n";
  const objectOffset = Buffer.byteLength(header, "ascii");
  const xrefOffset = objectOffset + Buffer.byteLength(object, "ascii");
  return Buffer.from(
    `${header}${object}xref\n0 2\n0000000000 65535 f \n${String(objectOffset).padStart(10, "0")} 00000 n \ntrailer\n<< /Size 2 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`,
    "ascii"
  );
}

function validDocx() {
  const zip = new AdmZip();
  zip.addFile(
    "[Content_Types].xml",
    Buffer.from(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
      "</Types>"
    )
  );
  zip.addFile(
    "_rels/.rels",
    Buffer.from(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
      "</Relationships>"
    )
  );
  zip.addFile(
    "word/document.xml",
    Buffer.from(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
      "<w:body><w:p><w:r><w:t>Resume</w:t></w:r></w:p></w:body></w:document>"
    )
  );
  return zip.toBuffer();
}

async function uploadResume({
  user = users.candidateA,
  filename = "resume.pdf",
  contentType = "application/pdf",
  content = validPdf(),
  candidateId,
} = {}) {
  let upload = request(app)
    .post("/api/candidate/resume")
    .set("Authorization", `Bearer ${tokenFor(user)}`);
  if (candidateId) upload = upload.field("candidateId", candidateId);
  return upload.attach("resume", content, { filename, contentType });
}

describe("Day 6 authorization and IDOR regression tests", () => {
  beforeEach(clearMocks);

  test("candidate profile endpoint only returns the authenticated user's profile", async () => {
    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${tokenFor(users.candidateA)}`);

    expect(response.status).toBe(200);
    expect(response.body.data.user.id).toBe(users.candidateA.id);
    expect(response.body.data.user.id).not.toBe(users.candidateB.id);
    expect(prisma.user.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: users.candidateA.id } })
    );
  });

  test.each([
    ["another candidate profile", "/api/users/candidate-b"],
    ["another candidate resume", "/api/candidate/resume/candidate-b"],
    ["application details", "/api/applications/application-b"],
    ["private interview details", "/api/interviews/interview-b"],
  ])("changing the resource ID cannot access %s", async (_resource, endpoint) => {
    const response = await request(app)
      .get(endpoint)
      .set("Authorization", `Bearer ${tokenFor(users.candidateA)}`);

    expect(response.status).toBe(404);
    expect(JSON.stringify(response.body)).not.toContain("candidate-b");
    expect(JSON.stringify(response.body)).not.toContain("application-b");
  });

  test("candidate cannot mutate another application or respond to another candidate's offer", async () => {
    const application = {
      id: "application-b",
      candidateId: users.candidateB.id,
      organizationId: "org-a",
      status: "OFFERED",
      offerStatus: "ISSUED",
    };
    const tx = {
      application: {
        findUnique: jest.fn().mockResolvedValue(application),
        update: jest.fn(),
      },
    };
    mockTransaction(tx);

    const stage = await request(app)
      .patch("/api/applications/application-b/stage")
      .set("Authorization", `Bearer ${tokenFor(users.candidateA)}`)
      .send({ status: "REJECTED" });
    const offer = await request(app)
      .post("/api/applications/application-b/offer/accept")
      .set("Authorization", `Bearer ${tokenFor(users.candidateA)}`);

    expect(stage.status).toBe(403);
    expect(offer.status).toBe(403);
    expect(tx.application.update).not.toHaveBeenCalled();
    expect(JSON.stringify(stage.body)).not.toContain(users.candidateB.email);
    expect(JSON.stringify(offer.body)).not.toContain(users.candidateB.email);
  });

  test("HR cannot change a stage or issue an offer outside their organization", async () => {
    const application = {
      id: "application-b",
      candidateId: users.candidateB.id,
      organizationId: "org-b",
      status: "APPLIED",
      offerStatus: "NONE",
    };
    const tx = {
      application: {
        findUnique: jest.fn().mockResolvedValue(application),
        update: jest.fn(),
      },
    };
    mockTransaction(tx);

    const stage = await request(app)
      .patch("/api/applications/application-b/stage")
      .set("Authorization", `Bearer ${tokenFor(users.hrA)}`)
      .send({ status: "SCREENING" });
    const offer = await request(app)
      .post("/api/applications/application-b/offer")
      .set("Authorization", `Bearer ${tokenFor(users.hrA)}`);

    expect(stage.status).toBe(403);
    expect(offer.status).toBe(403);
    expect(tx.application.update).not.toHaveBeenCalled();
  });

  test("HR cannot reschedule an interview belonging to another organization", async () => {
    const tx = {
      interview: {
        findUnique: jest.fn().mockResolvedValue({
          id: "interview-b",
          status: "SCHEDULED",
          candidateId: users.candidateB.id,
          interviewerId: null,
          roomId: null,
          durationMinutes: 60,
          application: { id: "application-b", organizationId: "org-b" },
        }),
        update: jest.fn(),
        findFirst: jest.fn(),
      },
    };
    mockTransaction(tx);

    const response = await request(app)
      .patch("/api/interviews/interview-b")
      .set("Authorization", `Bearer ${tokenFor(users.hrA)}`)
      .send({ scheduledAt: "2099-01-01T10:00:00.000Z" });

    expect(response.status).toBe(403);
    expect(tx.interview.update).not.toHaveBeenCalled();
  });

  test("candidate notification list and read operation are scoped to that user", async () => {
    prisma.notification.findMany.mockResolvedValue([]);
    prisma.notification.findFirst.mockResolvedValue(null);

    const list = await request(app)
      .get("/api/notifications")
      .set("Authorization", `Bearer ${tokenFor(users.candidateA)}`);
    const read = await request(app)
      .patch("/api/notifications/notification-b/read")
      .set("Authorization", `Bearer ${tokenFor(users.candidateA)}`);

    expect(list.status).toBe(200);
    expect(prisma.notification.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { recipientId: users.candidateA.id } })
    );
    expect(read.status).toBe(404);
    expect(prisma.notification.findFirst).toHaveBeenCalledWith({
      where: { id: "notification-b", recipientId: users.candidateA.id },
    });
    expect(prisma.notification.update).not.toHaveBeenCalled();
  });

  test("candidate cannot access interview management operations", async () => {
    const response = await request(app)
      .delete("/api/interviews/interview-b")
      .set("Authorization", `Bearer ${tokenFor(users.candidateA)}`);

    expect(response.status).toBe(403);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});

describe("Day 6 JWT authentication regression tests", () => {
  beforeEach(clearMocks);

  test.each([
    ["missing authorization header", undefined],
    ["empty bearer token", "Bearer "],
    ["malformed JWT", "Bearer not-a-jwt"],
    ["random token", "Bearer " + Buffer.from("random-token").toString("base64url")],
  ])("rejects %s", async (_scenario, authorization) => {
    let call = request(app).get("/api/auth/me");
    if (authorization !== undefined) call = call.set("Authorization", authorization);
    const response = await call;

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
    expect(JSON.stringify(response.body)).not.toMatch(/secret|stack|jwt\.verify/i);
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
  });

  test.each([
    ["incorrect signing secret", () => tokenFor(users.candidateA, {}, { secret: "incorrect-secret-value-long-enough" })],
    ["expired access token", () => tokenFor(users.candidateA, {}, { expiresIn: -1 })],
    ["expiration in the past", () => jwt.sign(
      { sub: users.candidateA.id, role: users.candidateA.role, exp: Math.floor(Date.now() / 1000) - 30 },
      env.JWT_SECRET,
      { algorithm: "HS256", issuer: env.JWT_ISSUER, audience: env.JWT_AUDIENCE }
    )],
    ["missing subject claim", () => jwt.sign(
      { role: users.candidateA.role },
      env.JWT_SECRET,
      { algorithm: "HS256", issuer: env.JWT_ISSUER, audience: env.JWT_AUDIENCE, expiresIn: "1h" }
    )],
    ["malformed role claim", () => tokenFor(users.candidateA, { role: { admin: true } })],
    ["role claim that disagrees with the database", () => tokenFor(users.candidateA, { role: "HR" })],
    ["unsupported signing algorithm", () => tokenFor(users.candidateA, {}, { algorithm: "HS512" })],
  ])("rejects token with %s", async (_scenario, makeToken) => {
    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${makeToken()}`);

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
    expect(JSON.stringify(response.body)).not.toMatch(/secret|stack|jwt\.verify/i);
  });

  test("rejects a token whose payload was modified after signing", async () => {
    const token = tokenFor(users.candidateA);
    const segments = token.split(".");
    const payload = JSON.parse(Buffer.from(segments[1], "base64url").toString("utf8"));
    payload.sub = users.candidateB.id;
    segments[1] = Buffer.from(JSON.stringify(payload)).toString("base64url");

    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${segments.join(".")}`);

    expect(response.status).toBe(401);
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
  });

  test("accepts valid tokens while resolving the current database role", async () => {
    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${tokenFor(users.candidateA)}`);

    expect(response.status).toBe(200);
    expect(response.body.data.user.id).toBe(users.candidateA.id);
  });

  test("login issues a valid token accepted by protected routes", async () => {
    const password = "Correct-password-for-test-only";
    const loginUser = {
      ...users.candidateA,
      passwordHash: await bcrypt.hash(password, 4),
    };
    prisma.user.findUnique.mockImplementation(async ({ where }) => (
      where.email === loginUser.email
        ? loginUser
        : where.id === loginUser.id
          ? users.candidateA
          : null
    ));

    const login = await request(app)
      .post("/api/auth/login")
      .send({ email: loginUser.email, password });

    expect(login.status).toBe(200);
    expect(login.body.data.token).toEqual(expect.any(String));
    const protectedResponse = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${login.body.data.token}`);

    expect(protectedResponse.status).toBe(200);
    expect(protectedResponse.body.data.user.id).toBe(users.candidateA.id);
  });
});

describe("Day 6 resume upload content validation tests", () => {
  const temporaryDirectory = path.join(uploadRoot, ".tmp");
  let temporaryFilesBefore;

  beforeEach(() => {
    clearMocks();
    temporaryFilesBefore = fs.readdirSync(temporaryDirectory).sort();
    prisma.resume.findUnique
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({
        id: "resume-a",
        originalName: "resume.pdf",
        mimeType: "application/pdf",
        fileSize: validPdf().length,
        uploadedAt: new Date("2026-01-01T00:00:00.000Z"),
      });
    prisma.resume.upsert.mockResolvedValue({});
  });

  afterEach(() => {
    expect(fs.readdirSync(temporaryDirectory).sort()).toEqual(temporaryFilesBefore);
  });

  test("accepts a structurally plausible PDF and binds it to the authenticated candidate", async () => {
    const response = await uploadResume({ candidateId: users.candidateB.id });

    expect(response.status).toBe(200);
    expect(prisma.resume.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { candidateId: users.candidateA.id },
        create: expect.objectContaining({ candidateId: users.candidateA.id }),
      })
    );
  });

  test("accepts a valid DOCX archive", async () => {
    const response = await uploadResume({
      filename: "resume.docx",
      contentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      content: validDocx(),
    });

    expect(response.status).toBe(200);
  });

  test("stores traversal-style client filenames as safe metadata and uses a generated disk name", async () => {
    const response = await uploadResume({
      filename: "..\\..\\private\\resume.pdf",
      contentType: "application/pdf",
      content: validPdf(),
    });

    expect(response.status).toBe(200);
    const createData = prisma.resume.upsert.mock.calls[0][0].create;
    expect(createData.originalName).toBe("resume.pdf");
    expect(createData.storedFilename).toMatch(/^[a-f0-9-]{36}\.pdf$/);
    expect(path.basename(createData.storedFilename)).toBe(createData.storedFilename);
  });

  test.each([
    ["executable renamed as PDF", "malware.pdf", "application/pdf", Buffer.from("MZ\x90\x00payload")],
    ["image renamed as PDF", "photo.pdf", "application/pdf", Buffer.from([0xff, 0xd8, 0xff, 0xe0])],
    ["invalid body with PDF MIME type", "broken.pdf", "application/pdf", Buffer.from("not a PDF")],
    ["corrupted PDF", "broken.pdf", "application/pdf", Buffer.from("%PDF-1.7\nbroken")],
    ["corrupted DOCX", "broken.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", Buffer.from("PK\x03\x04broken")],
    ["empty PDF", "empty.pdf", "application/pdf", Buffer.alloc(0)],
  ])("rejects %s and does not persist resume metadata", async (_scenario, filename, contentType, content) => {
    const storedBefore = fs.readdirSync(fixtureStorage).sort();
    const response = await uploadResume({ filename, contentType, content });

    expect(response.status).toBe(400);
    expect(prisma.resume.upsert).not.toHaveBeenCalled();
    expect(fs.readdirSync(fixtureStorage).sort()).toEqual(storedBefore);
  });

  test.each([
    ["PDF with incorrect MIME type", "resume.pdf", "application/octet-stream"],
    ["DOCX with incorrect MIME type", "resume.docx", "application/zip"],
    ["unsupported file extension", "resume.exe", "application/octet-stream"],
  ])("rejects %s", async (_scenario, filename, contentType) => {
    const storedBefore = fs.readdirSync(fixtureStorage).sort();
    const response = await uploadResume({ filename, contentType, content: validPdf() });

    expect(response.status).toBe(400);
    expect(prisma.resume.upsert).not.toHaveBeenCalled();
    expect(fs.readdirSync(fixtureStorage).sort()).toEqual(storedBefore);
  });

  test("rejects files larger than 5 MB", async () => {
    const storedBefore = fs.readdirSync(fixtureStorage).sort();
    const response = await uploadResume({
      content: Buffer.alloc(5 * 1024 * 1024 + 1, 0x41),
    });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("FILE_TOO_LARGE");
    expect(prisma.resume.upsert).not.toHaveBeenCalled();
    expect(fs.readdirSync(fixtureStorage).sort()).toEqual(storedBefore);
  });

  test("rejects missing files and non-candidate roles", async () => {
    const storedBefore = fs.readdirSync(fixtureStorage).sort();
    const missing = await request(app)
      .post("/api/candidate/resume")
      .set("Authorization", `Bearer ${tokenFor(users.candidateA)}`);
    const wrongRole = await uploadResume({ user: users.hrA });

    expect(missing.status).toBe(400);
    expect(wrongRole.status).toBe(403);
    expect(prisma.resume.upsert).not.toHaveBeenCalled();
    expect(fs.readdirSync(fixtureStorage).sort()).toEqual(storedBefore);
  });
});

afterAll(() => {
  if (fs.existsSync(fixtureStorage)) {
    fs.rmSync(fixtureStorage, { recursive: true, force: true });
  }
});

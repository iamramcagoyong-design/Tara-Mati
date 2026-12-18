const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const multer = require("multer");

const verificationDirectory = path.join(__dirname, "..", "..", "data", "private", "business-verification");
fs.mkdirSync(verificationDirectory, { recursive: true });

const extensions = {
  "application/pdf": ".pdf",
  "image/jpeg": ".jpg",
  "image/png": ".png"
};
const upload = multer({
  storage: multer.diskStorage({
    destination: verificationDirectory,
    filename(req, file, callback) {
      callback(null, `${crypto.randomUUID()}${extensions[file.mimetype] || ""}`);
    }
  }),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 2,
    fields: 10,
    fieldSize: 100 * 1024
  },
  fileFilter(req, file, callback) {
    if (!extensions[file.mimetype]) {
      const error = new Error("Documents must be PDF, JPG, or PNG files.");
      error.code = "INVALID_DOCUMENT_TYPE";
      return callback(error);
    }
    callback(null, true);
  }
});

function handleVerificationUpload(req, res, next) {
  upload.fields([
    { name: "birDocument", maxCount: 1 },
    { name: "governmentId", maxCount: 1 }
  ])(req, res, error => {
    if (!error) return next();
    if (error instanceof multer.MulterError) {
      const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
      const message = error.code === "LIMIT_FILE_SIZE"
        ? "Each verification document must be 5 MB or smaller."
        : "Upload one BIR document and one government ID.";
      return res.status(status).json({ success: false, message });
    }
    if (error.code === "INVALID_DOCUMENT_TYPE") {
      return res.status(400).json({ success: false, message: error.message });
    }
    next(error);
  });
}

function getUploadedDocuments(req) {
  return {
    birDocument: req.files && req.files.birDocument && req.files.birDocument[0],
    governmentId: req.files && req.files.governmentId && req.files.governmentId[0]
  };
}

async function removeUploadedDocuments(req) {
  const files = Object.values(req.files || {}).flat();
  await Promise.all(files.map(file => fs.promises.unlink(file.path).catch(error => {
    if (error.code !== "ENOENT") throw error;
  })));
}

async function removeStoredDocuments(filenames) {
  const files = filenames.filter(Boolean).map(resolveDocumentPath);
  await Promise.all(files.map(file => fs.promises.unlink(file).catch(error => {
    if (error.code !== "ENOENT") throw error;
  })));
}

function resolveDocumentPath(filename) {
  if (typeof filename !== "string" || !/^[0-9a-f-]{36}\.(pdf|jpg|png)$/.test(filename)) {
    throw new Error("Stored verification document name is invalid.");
  }
  return path.join(verificationDirectory, filename);
}

async function getDocumentMimeType(file) {
  const handle = await fs.promises.open(file.path, "r");
  const header = Buffer.alloc(8);
  try {
    const { bytesRead } = await handle.read(header, 0, header.length, 0);
    if (bytesRead >= 5 && header.subarray(0, 5).toString("ascii") === "%PDF-") return "application/pdf";
    if (bytesRead >= 3 && header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff) return "image/jpeg";
    if (bytesRead === 8 && header.equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
      return "image/png";
    }
    return null;
  } finally {
    await handle.close();
  }
}

function validateFilesForRole(req, res, next, role) {
  const documents = getUploadedDocuments(req);
  const hasAnyDocument = Boolean(documents.birDocument || documents.governmentId);

  const reject = async (message) => {
    try {
      await removeUploadedDocuments(req);
      res.status(400).json({ success: false, message });
    } catch (error) {
      next(error);
    }
  };

  if (role !== "tourist" && role !== "business_owner") {
    return reject("Role must be tourist or business_owner.");
  }
  if (role === "tourist" && hasAnyDocument) {
    return reject("Verification documents are only required for business-owner accounts.");
  }
  if (role === "business_owner" && (!documents.birDocument || !documents.governmentId)) {
    return reject("Upload both a BIR Certificate of Registration and a valid government ID.");
  }
  if (role === "tourist") return next();

  Promise.all(Object.values(documents).map(async file => {
    const detectedType = await getDocumentMimeType(file);
    if (!detectedType || detectedType !== file.mimetype) {
      const error = new Error("A document file does not match its PDF, JPG, or PNG format.");
      error.code = "INVALID_DOCUMENT_CONTENT";
      throw error;
    }
  })).then(() => next()).catch(async error => {
    try {
      await removeUploadedDocuments(req);
      if (error.code === "INVALID_DOCUMENT_CONTENT") {
        return res.status(400).json({ success: false, message: error.message });
      }
      next(error);
    } catch (cleanupError) {
      next(cleanupError);
    }
  });
}

function validateRegistrationDocuments(req, res, next) {
  validateFilesForRole(req, res, next, (req.body && req.body.role) || "tourist");
}

function validateBusinessDocuments(req, res, next) {
  validateFilesForRole(req, res, next, "business_owner");
}

module.exports = {
  getUploadedDocuments,
  handleVerificationUpload,
  removeStoredDocuments,
  removeUploadedDocuments,
  resolveDocumentPath,
  validateBusinessDocuments,
  validateRegistrationDocuments,
  verificationDirectory
};

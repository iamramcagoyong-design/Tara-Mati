const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const multer = require("multer");

const verificationDirectory = path.join(__dirname, "..", "..", "data", "private", "business-verification");

const extensions = {
  "application/pdf": ".pdf",
  "image/jpeg": ".jpg",
  "image/png": ".png"
};

const upload = multer({
  storage: multer.memoryStorage(),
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
    if (error) {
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
      return next(error);
    }

    for (const file of Object.values(req.files || {}).flat()) {
      file.filename = `${crypto.randomUUID()}${extensions[file.mimetype]}`;
    }
    next();
  });
}

function getUploadedDocuments(req) {
  return {
    birDocument: req.files && req.files.birDocument && req.files.birDocument[0],
    governmentId: req.files && req.files.governmentId && req.files.governmentId[0]
  };
}

async function removeUploadedDocuments(req) {
  req.files = undefined;
}

async function removeStoredDocuments(filenames) {
  const files = filenames.filter(Boolean).map(resolveDocumentPath);
  await Promise.all(files.map(file => fs.promises.unlink(file).catch(error => {
    if (error.code !== "ENOENT") throw error;
  })));
}

function resolveDocumentPath(filename, directory = verificationDirectory) {
  if (typeof filename !== "string" || !/^[0-9a-f-]{36}\.(pdf|jpg|png)$/.test(filename)) {
    throw new Error("Stored verification document name is invalid.");
  }
  return path.join(directory, filename);
}

function detectDocumentMimeType(content) {
  const header = Buffer.from(content).subarray(0, 8);
  if (header.subarray(0, 5).toString("ascii") === "%PDF-") return "application/pdf";
  if (header.length >= 3 && header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff) {
    return "image/jpeg";
  }
  if (header.equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return "image/png";
  }
  return null;
}

async function saveBusinessDocuments(db, userId, documents) {
  const documentTypes = [
    ["bir", documents.birDocument],
    ["id", documents.governmentId]
  ];
  const saved = [];
  try {
    for (const [documentType, file] of documentTypes) {
      await db.prepare(`
        INSERT INTO business_documents (user_id, document_type, filename, mime_type, content)
        VALUES (?, ?, ?, ?, ?)
      `).run(userId, documentType, file.filename, file.mimetype, file.buffer);
      saved.push([documentType, file.filename]);
    }
  } catch (error) {
    try {
      for (const [documentType, filename] of saved) {
        await deleteBusinessDocument(db, userId, documentType, filename);
      }
    } catch (cleanupError) {
      throw new Error("Document upload failed and its partial data could not be removed.", { cause: cleanupError });
    }
    throw error;
  }
}

async function deleteBusinessDocuments(db, userId) {
  await db.prepare("DELETE FROM business_documents WHERE user_id = ?").run(userId);
}

async function deleteBusinessDocument(db, userId, documentType, filename) {
  await db.prepare(`
    DELETE FROM business_documents
    WHERE user_id = ? AND document_type = ? AND filename = ?
  `).run(userId, documentType, filename);
}

async function updateBusinessDocuments(db, userId, documents) {
  await db.batch([
    {
      sql: `
        UPDATE users SET bir_document = ?, government_id_document = ?,
          verification_status = 'pending', updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `,
      args: [documents.birDocument.filename, documents.governmentId.filename, userId]
    },
    {
      sql: `
        DELETE FROM business_documents
        WHERE user_id = ?
          AND NOT (
            (document_type = 'bir' AND filename = ?)
            OR (document_type = 'id' AND filename = ?)
          )
      `,
      args: [userId, documents.birDocument.filename, documents.governmentId.filename]
    }
  ]);
}

async function getBusinessDocument(db, userId, documentType, filename) {
  return db.prepare(`
    SELECT filename, mime_type, content
    FROM business_documents
    WHERE user_id = ? AND document_type = ? AND filename = ?
  `).get(userId, documentType, filename);
}

async function migrateLegacyDocuments(db, directory = verificationDirectory) {
  const users = await db.prepare(`
    SELECT id, bir_document, government_id_document
    FROM users
    WHERE bir_document IS NOT NULL OR government_id_document IS NOT NULL
  `).all();

  for (const user of users) {
    for (const [documentType, filename] of [
      ["bir", user.bir_document],
      ["id", user.government_id_document]
    ]) {
      if (!filename) continue;
      const existing = await db.prepare(`
        SELECT filename FROM business_documents
        WHERE user_id = ? AND document_type = ? AND filename = ?
      `).get(user.id, documentType, filename);
      if (existing) continue;

      const filePath = resolveDocumentPath(filename, directory);
      let content;
      try {
        content = await fs.promises.readFile(filePath);
      } catch (error) {
        if (error.code === "ENOENT") {
          console.warn(`Legacy verification document is missing for account ${user.id} (${documentType}).`);
          continue;
        }
        throw error;
      }
      const mimeType = detectDocumentMimeType(content);
      if (!mimeType) {
        console.warn(`Legacy verification document is invalid for account ${user.id} (${documentType}).`);
        continue;
      }
      await db.prepare(`
        INSERT INTO business_documents (user_id, document_type, filename, mime_type, content)
        VALUES (?, ?, ?, ?, ?)
      `).run(user.id, documentType, filename, mimeType, content);
    }
  }
}

function validateFilesForRole(req, res, next, role) {
  const documents = getUploadedDocuments(req);
  const hasAnyDocument = Boolean(documents.birDocument || documents.governmentId);

  if (role !== "tourist" && role !== "business_owner") {
    return res.status(400).json({ success: false, message: "Role must be tourist or business_owner." });
  }
  if (role === "tourist" && hasAnyDocument) {
    return res.status(400).json({
      success: false,
      message: "Verification documents are only required for business-owner accounts."
    });
  }
  if (role === "business_owner" && (!documents.birDocument || !documents.governmentId)) {
    return res.status(400).json({
      success: false,
      message: "Upload both a BIR Certificate of Registration and a valid government ID."
    });
  }
  if (role === "tourist") return next();

  for (const file of Object.values(documents)) {
    if (!file) continue;
    if (detectDocumentMimeType(file.buffer) !== file.mimetype) {
      return res.status(400).json({
        success: false,
        message: "A document file does not match its PDF, JPG, or PNG format."
      });
    }
  }
  next();
}

function validateRegistrationDocuments(req, res, next) {
  validateFilesForRole(req, res, next, (req.body && req.body.role) || "tourist");
}

function validateBusinessDocuments(req, res, next) {
  validateFilesForRole(req, res, next, "business_owner");
}

module.exports = {
  deleteBusinessDocument,
  deleteBusinessDocuments,
  detectDocumentMimeType,
  getBusinessDocument,
  getUploadedDocuments,
  handleVerificationUpload,
  migrateLegacyDocuments,
  removeStoredDocuments,
  removeUploadedDocuments,
  resolveDocumentPath,
  saveBusinessDocuments,
  updateBusinessDocuments,
  validateBusinessDocuments,
  validateRegistrationDocuments,
  verificationDirectory
};

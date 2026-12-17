require("dotenv").config();

const crypto = require("crypto");
const Database = require("better-sqlite3");
const fs = require("fs");
const path = require("path");
const { initializeDatabase } = require("./init");
const {
  detectDocumentMimeType,
  resolveDocumentPath,
  verificationDirectory
} = require("../middleware/business-documents");

const defaultSourcePath = path.join(__dirname, "..", "..", "data", "tara-mati.db");
const sourcePath = path.resolve(process.env.LOCAL_DATABASE_PATH || defaultSourcePath);
const documentsDirectory = path.resolve(process.env.LOCAL_DOCUMENTS_PATH || verificationDirectory);
const tableOrder = [
  "users",
  "listings",
  "submissions",
  "contact_messages",
  "tourist_favorites"
];

function toStatements(table, rows, destinationColumns) {
  const columns = destinationColumns.get(table);
  if (!columns || !columns.length) return [];
  const includedColumns = columns;
  const placeholders = includedColumns.map(() => "?").join(", ");
  const updates = includedColumns
    .filter(column => column !== "id")
    .map(column => `${column} = excluded.${column}`);
  const conflictColumns = table === "tourist_favorites"
    ? "user_id, listing_id"
    : table === "business_documents" ? "user_id, document_type, filename" : "id";
  const conflictAction = updates.length
    ? `DO UPDATE SET ${updates.join(", ")}`
    : "DO NOTHING";
  const sql = `
    INSERT INTO ${table} (${includedColumns.join(", ")})
    VALUES (${placeholders})
    ON CONFLICT(${conflictColumns}) ${conflictAction}
  `;
  return rows.map(row => ({
    sql,
    args: includedColumns.map(column => row[column] === undefined ? null : row[column])
  }));
}

async function importInBatches(db, statements, label) {
  const batchSize = 50;
  for (let offset = 0; offset < statements.length; offset += batchSize) {
    await db.batch(statements.slice(offset, offset + batchSize));
  }
  console.log(`Imported ${statements.length} ${label}.`);
}

async function main() {
  if (!process.env.TURSO_DATABASE_URL || !process.env.TURSO_AUTH_TOKEN) {
    throw new Error("Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN before migrating.");
  }
  if (!fs.existsSync(sourcePath)) {
    throw new Error(`Local SQLite database was not found at ${sourcePath}.`);
  }

  const sourceHash = crypto.createHash("sha256").update(fs.readFileSync(sourcePath)).digest("hex");
  const source = new Database(sourcePath, { readonly: true, fileMustExist: true });
  const target = await initializeDatabase();

  try {
    await target.exec(`
      CREATE TABLE IF NOT EXISTS local_migration_runs (
        source_hash TEXT PRIMARY KEY,
        status TEXT NOT NULL,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);
    const previousRun = await target.prepare(
      "SELECT status FROM local_migration_runs WHERE source_hash = ?"
    ).get(sourceHash);
    if (previousRun && previousRun.status === "completed") {
      console.log("This local database has already been migrated to Turso.");
      return;
    }

    if (!previousRun) {
      const targetCounts = await Promise.all(
        [...tableOrder, "business_documents"].map(async table => {
          const result = await target.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get();
          return Number(result.count);
        })
      );
      if (targetCounts.some(count => count > 0)) {
        throw new Error("The Turso database is not empty. Refusing to merge unrelated data.");
      }
      await target.prepare(`
        INSERT INTO local_migration_runs (source_hash, status)
        VALUES (?, 'in_progress')
      `).run(sourceHash);
    }

    const destinationColumns = new Map();
    for (const table of [...tableOrder, "business_documents"]) {
      const columns = await target.prepare(`PRAGMA table_info(${table})`).all();
      destinationColumns.set(table, columns.map(column => column.name));
    }

    for (const table of tableOrder) {
      const exists = source.prepare(
        "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?"
      ).get(table);
      if (!exists) continue;

      const sourceColumns = source.pragma(`table_info(${table})`).map(column => column.name);
      const commonColumns = destinationColumns.get(table).filter(column => sourceColumns.includes(column));
      const rows = source.prepare(`SELECT ${commonColumns.join(", ")} FROM ${table}`).all();
      await importInBatches(target, toStatements(table, rows, new Map([[table, commonColumns]])), table);
    }

    const documentRows = [];
    const hasDocumentTable = Boolean(source.prepare(
      "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'business_documents'"
    ).get());
    if (hasDocumentTable) {
      documentRows.push(...source.prepare("SELECT * FROM business_documents").all());
    }

    const users = source.prepare(`
      SELECT id, bir_document, government_id_document
      FROM users
      WHERE bir_document IS NOT NULL OR government_id_document IS NOT NULL
    `).all();
    const savedDocuments = new Set(documentRows.map(row => `${row.user_id}:${row.document_type}`));
    for (const user of users) {
      for (const [documentType, filename] of [
        ["bir", user.bir_document],
        ["id", user.government_id_document]
      ]) {
        if (!filename || savedDocuments.has(`${user.id}:${documentType}`)) continue;
        const content = await fs.promises.readFile(resolveDocumentPath(filename, documentsDirectory));
        const mimeType = detectDocumentMimeType(content);
        if (!mimeType) {
          throw new Error(`Verification document for account ${user.id} (${documentType}) is invalid.`);
        }
        documentRows.push({
          user_id: user.id,
          document_type: documentType,
          filename,
          mime_type: mimeType,
          content,
          created_at: new Date().toISOString()
        });
      }
    }

    const documentColumns = destinationColumns.get("business_documents");
    const documentStatements = toStatements(
      "business_documents",
      documentRows,
      new Map([["business_documents", documentColumns]])
    );
    await importInBatches(target, documentStatements, "protected verification documents");

    await target.prepare(`
      UPDATE local_migration_runs SET status = 'completed', updated_at = CURRENT_TIMESTAMP
      WHERE source_hash = ?
    `).run(sourceHash);
    console.log("Local database migration to Turso completed. Source files were not modified.");
  } finally {
    source.close();
    await target.close();
  }
}

main().catch(error => {
  console.error("Turso migration failed:", error.message);
  process.exitCode = 1;
});

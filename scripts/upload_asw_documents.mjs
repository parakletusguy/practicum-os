import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { PDFDocument } from "pdf-lib";

const directory = process.argv[2];
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!directory || !url || !key) throw new Error("Supply the local PDF directory and configure the target Supabase URL and service role key.");

const edition = "ASW_RIVERS_STATE_2026_12";
const bucket = "asw-programme-documents";
const expected = [
  ["ASW_Practicum_Handbook_Crayon_Cover.pdf", 20],
  ["ASW_Fieldwork_Practicum_Logbook_Rivers_State.pdf", 38],
  ["ASW_Fieldwork_Practicum_Logbook_Crayon_Cover.pdf", 38],
];
const documents = await Promise.all(expected.map(async ([filename, pages]) => {
  const data = await readFile(join(directory, filename));
  if ((await PDFDocument.load(data)).getPageCount() !== pages) throw new Error(`Unexpected page count for ${filename}`);
  return { filename, data };
}));

const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const listed = await supabase.storage.listBuckets();
if (listed.error) throw listed.error;
const existing = listed.data.find(item => item.id === bucket);
if (existing?.public) throw new Error("The ASW document bucket must be private before uploading.");
if (!existing) {
  const created = await supabase.storage.createBucket(bucket, { public: false, allowedMimeTypes: ["application/pdf"], fileSizeLimit: 10 * 1024 * 1024 });
  if (created.error) throw created.error;
}
for (const { filename, data } of documents) {
  const path = `${edition}/${filename}`;
  const storage = supabase.storage.from(bucket);
  const upload = await storage.upload(path, data, { contentType: "application/pdf", upsert: true });
  if (upload.error) throw upload.error;
  const saved = await storage.download(path);
  if (saved.error) throw saved.error;
  if (!data.equals(Buffer.from(await saved.data.arrayBuffer()))) throw new Error(`Uploaded bytes differ for ${filename}`);
  console.log(`Verified ${filename}`);
}

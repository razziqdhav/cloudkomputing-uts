const express = require("express");
const cors = require("cors");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = process.env.PORT || 5000;
const frontendDir = path.join(__dirname, "..", "frontend");

const uploadsDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const safeName = file.originalname.replace(/\s+/g, "-");
    cb(null, `${Date.now()}-${safeName}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
      return;
    }
    cb(new Error("File harus berupa gambar."));
  },
});

app.use(cors());
app.use(express.json());
app.use("/uploads", express.static(uploadsDir));
app.use(express.static(frontendDir));

const laporan = [];

app.get("/laporan", (_req, res) => {
  res.json(laporan);
});

app.post("/laporan", upload.single("foto"), (req, res) => {
  try {
    const { deskripsi } = req.body;
    const foto = req.file;

    if (!deskripsi || !foto) {
      res.status(400).json({ message: "Deskripsi dan foto wajib diisi." });
      return;
    }

    const laporanBaru = {
      id: laporan.length + 1,
      deskripsi: deskripsi.trim(),
      fotoUrl: `/uploads/${foto.filename}`,
      createdAt: new Date().toISOString(),
    };

    laporan.push(laporanBaru);
    res.status(201).json({
      message: "Laporan berhasil disimpan.",
      data: laporanBaru,
    });
  } catch (error) {
    res.status(500).json({ message: "Terjadi kesalahan server." });
  }
});

app.use((error, _req, res, _next) => {
  if (error instanceof multer.MulterError) {
    res.status(400).json({ message: "Ukuran file maksimal 5MB." });
    return;
  }

  res.status(400).json({ message: error.message || "Request tidak valid." });
});

app.get("/", (_req, res) => {
  res.sendFile(path.join(frontendDir, "index.html"));
});

const server = app.listen(PORT, () => {
  console.log(`TrashReport backend berjalan di http://localhost:${PORT}`);
});

server.on("error", (error) => {
  if (error.code === "EADDRINUSE") {
    console.log(
      `Port ${PORT} sudah dipakai. Backend kemungkinan sudah berjalan di http://localhost:${PORT}`
    );
    process.exit(0);
  }

  console.error("Gagal menjalankan backend:", error.message);
  process.exit(1);
});

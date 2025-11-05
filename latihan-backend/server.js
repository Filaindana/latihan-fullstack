const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const fs = require("fs");
const bodyParser = require("body-parser");
let items = require("./data");

const app = express();
app.use(cors());
app.use(bodyParser.json());

const SECRET_KEY = "rahasiabanget"; // ganti kalau mau
const USERS_FILE = "./users.json";

// 🧩 Helper: Baca dan Simpan User
const readUsers = () => JSON.parse(fs.readFileSync(USERS_FILE));
const saveUsers = (data) =>
  fs.writeFileSync(USERS_FILE, JSON.stringify(data, null, 2));

// ✅ REGISTER
app.post("/api/auth/register", (req, res) => {
  const { name, email, password } = req.body;
  const users = readUsers();

  if (users.find((u) => u.email === email)) {
    return res.status(400).json({ message: "Email sudah terdaftar" });
  }

  const hashed = bcrypt.hashSync(password, 8);
  users.push({ id: Date.now(), name, email, password: hashed });
  saveUsers(users);
  res.json({ message: "Registrasi berhasil" });
});

// ✅ LOGIN
app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body;
  const users = readUsers();
  const user = users.find((u) => u.email === email);

  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ message: "Email atau password salah" });
  }

  const token = jwt.sign({ id: user.id, email: user.email }, SECRET_KEY, {
    expiresIn: "1h",
  });
  res.json({ token });
});

// ✅ Middleware: Verifikasi Token
const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(403).json({ message: "Token diperlukan" });

  const token = authHeader.split(" ")[1];
  try {
    const decoded = jwt.verify(token, SECRET_KEY);
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ message: "Token tidak valid" });
  }
};

// ✅ GET semua data (dashboard)
app.get("/api/items", verifyToken, (req, res) => {
  res.json(items);
});

// ✅ POST tambah data
app.post("/api/items", verifyToken, (req, res) => {
  const { title, description } = req.body;
  const newItem = { id: Date.now(), title, description };
  items.push(newItem);
  res.json(newItem);
});

// ✅ PUT edit data
app.put("/api/items/:id", verifyToken, (req, res) => {
  const id = parseInt(req.params.id);
  const { title, description } = req.body;
  items = items.map((item) =>
    item.id === id ? { ...item, title, description } : item
  );
  res.json({ message: "Data berhasil diupdate" });
});

// ✅ DELETE hapus data
app.delete("/api/items/:id", verifyToken, (req, res) => {
  const id = parseInt(req.params.id);
  items = items.filter((item) => item.id !== id);
  res.json({ message: "Data berhasil dihapus" });
});

// ✅ Jalankan server
const PORT = 5000;
app.listen(PORT, () =>
  console.log(`✅ Server running on http://localhost:${PORT}`)
);

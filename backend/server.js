const express = require("express");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);

const rawFrontendUrls = (process.env.FRONTEND_URL || "http://localhost:3000")
  .split(",")
  .map((url) => url.trim().replace(/\/+$/, ""))
  .filter(Boolean);

const allowedOrigins = Array.from(
  new Set([...rawFrontendUrls, "http://localhost:3000"])
);

const corsOptions = {
  origin: allowedOrigins,
  methods: ["GET", "POST", "PUT", "DELETE"],
  allowedHeaders: ["Content-Type"],
};

const io = new Server(server, {
  cors: corsOptions,
});

app.use(cors(corsOptions));
app.use(express.json());

// Temporary employee data
let employees = [
  { id: 1, name: "Rahul", role: "Developer" },
  { id: 2, name: "Priya", role: "Designer" },
];

let nextId = 3;

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${req.method} ${req.url}`);
  next();
});

// GET: Read all employees
app.get("/employees", (req, res) => {
  res.json(employees);
});

// POST: Create an employee
app.post("/employees", (req, res) => {
  const { name, role } = req.body;

  if (!name?.trim() || !role?.trim()) {
    return res.status(400).json({
      message: "Name and role are required",
    });
  }

  const employee = {
    id: nextId++,
    name: name.trim(),
    role: role.trim(),
  };

  employees.push(employee);
  io.emit("employeesUpdated", employees);

  res.status(201).json(employee);
});

// PUT: Update an employee
app.put("/employees/:id", (req, res) => {
  const employee = employees.find(
    (e) => e.id === Number(req.params.id)
  );

  if (!employee) {
    return res.status(404).json({ message: "Employee not found" });
  }

  const { name, role } = req.body;

  if (!name?.trim() || !role?.trim()) {
    return res.status(400).json({
      message: "Name and role are required",
    });
  }

  employee.name = name.trim();
  employee.role = role.trim();

  io.emit("employeesUpdated", employees);
  res.json(employee);
});

// DELETE: Remove an employee
app.delete("/employees/:id", (req, res) => {
  const id = Number(req.params.id);

  if (!employees.some((e) => e.id === id)) {
    return res.status(404).json({ message: "Employee not found" });
  }

  employees = employees.filter((e) => e.id !== id);

  io.emit("employeesUpdated", employees);
  res.json({ message: "Employee deleted successfully" });
});

// Real-time connection
io.on("connection", (socket) => {
  console.log("Client connected:", socket.id);
  socket.emit("employeesUpdated", employees);

  socket.on("disconnect", () => {
    console.log("Client disconnected:", socket.id);
  });
});

app.get("/", (req, res) => {
  res.send("Employee API is running");
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Backend running on port ${PORT}`);
});

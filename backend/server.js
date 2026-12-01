const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
const server = http.createServer(app);

// Define allowed frontend origins (local development + your live Vercel domain)
const allowedOrigins = [
  "http://localhost:3000",
  "https://employee-crud-practical.vercel.app" // Update this if your Vercel domain is slightly different
];

// Configure CORS for Express
app.use(cors({
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));

app.use(express.json());

// Configure Socket.io with matching CORS settings
const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true
  }
});

// In-memory employee store (replace with database if required)
let employees = [
  { id: 1, name: "Alice Smith", role: "Software Engineer" },
  { id: 2, name: "Bob Jones", role: "Product Manager" }
];
let nextId = 3;

// Root route (Render shows this so you know the API is running)
app.get('/', (req, res) => {
  res.send('API is running successfully!');
});

// GET all employees
app.get('/employees', (req, res) => {
  res.json(employees);
});

// POST add a new employee
app.post('/employees', (req, res) => {
  const { name, role } = req.body;
  if (!name || !role) {
    return res.status(400).json({ message: "Name and role are required" });
  }

  const newEmployee = { id: nextId++, name, role };
  employees.push(newEmployee);

  // Broadcast update to all connected clients in real-time
  io.emit("employeesUpdated", employees);

  res.status(201).json(newEmployee);
});

// PUT update an employee
app.put('/employees/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const { name, role } = req.body;

  const employee = employees.find(e => e.id === id);
  if (!employee) {
    return res.status(404).json({ message: "Employee not found" });
  }

  if (name) employee.name = name;
  if (role) employee.role = role;

  // Broadcast update in real-time
  io.emit("employeesUpdated", employees);

  res.json(employee);
});

// DELETE an employee
app.delete('/employees/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const index = employees.findIndex(e => e.id === id);

  if (index === -1) {
    return res.status(404).json({ message: "Employee not found" });
  }

  const deleted = employees.splice(index, 1)[0];

  // Broadcast update in real-time
  io.emit("employeesUpdated", employees);

  res.json({ message: "Employee deleted successfully", deleted });
});

// Socket.io connection listener
io.on('connection', (socket) => {
  console.log('A client connected:', socket.id);
  
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

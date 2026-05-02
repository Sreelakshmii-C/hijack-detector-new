const express = require("express");
const cors = require("cors");

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

// Test route
app.get("/", (req, res) => {
  res.send("Backend working");
});

// In-memory data store for users
const users = [];

app.post('/register', (req, res) => {
  const { name, email, password } = req.body;
  
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  // Check if email already exists
  const existingUser = users.find(u => u.email === email);
  if (existingUser) {
    return res.status(400).json({ error: 'User already exists' });
  }

  const newUser = { name, email, password };
  users.push(newUser);

  res.status(201).json(newUser);
});

app.post('/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const user = users.find(u => u.email === email && u.password === password);
  if (user) {
    res.status(200).json(user);
  } else {
    res.status(401).json({ error: 'Invalid email or password' });
  }
});

// In-memory data store for alerts
let alerts = [];
const MAX_ALERTS = 50;

// Get all alerts
app.get('/api/alerts', (req, res) => {
  res.json(alerts);
});

// Create a new alert
app.post('/api/alerts', (req, res) => {
  const { id, message, type, severity, time, status, resolved } = req.body;
  if (!message || !type) {
    return res.status(400).json({ error: 'Message and type are required' });
  }
  
  const newAlert = {
    id: id || `alt-${Date.now()}`,
    message,
    type,
    severity: severity || 'medium',
    time: time || new Date().toISOString(),
    status: status || 'Active',
    resolved: resolved || false,
    timestamp: new Date().toISOString()
  };
  
  // Add to beginning of array
  alerts.unshift(newAlert);
  
  // Keep only the last MAX_ALERTS
  if (alerts.length > MAX_ALERTS) {
    alerts = alerts.slice(0, MAX_ALERTS);
  }
  
  res.status(201).json(newAlert);
});

// Resolve an alert
app.put('/api/alerts/:id', (req, res) => {
  const { id } = req.params;
  const alertIndex = alerts.findIndex(a => a.id === id);
  
  if (alertIndex !== -1) {
    alerts[alertIndex] = { 
      ...alerts[alertIndex], 
      status: 'Resolved',
      resolved: true 
    };
    return res.json(alerts[alertIndex]);
  }
  res.status(404).json({ error: 'Alert not found' });
});

// Resolve all alerts
app.put('/api/alerts/resolve-all', (req, res) => {
  alerts = alerts.map(a => ({ 
    ...a, 
    status: 'Resolved',
    resolved: true 
  }));
  res.json({ message: 'All alerts resolved' });
});

// Clear all alerts
app.delete('/api/alerts', (req, res) => {
  alerts = [];
  res.json({ message: 'All alerts cleared' });
});

app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
});

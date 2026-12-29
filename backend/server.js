
const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

// Home API
app.get("/", (req, res) => {
  res.send("Express Backend is Working Online!");
});

// Test API
app.get("/api/message", (req, res) => {
  res.json({
    message: "Hello from Express Backend!"
  });
});

// Save name temporarily in memory
let users = [];

app.post("/users", (req, res) => {
  const user = {
    id: Date.now(),
    name: req.body.name
  };

  users.push(user);
  res.json(user);
});

// Get users
app.get("/users", (req, res) => {
  res.json(users);
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

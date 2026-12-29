
import { useState, useEffect } from "react";
import "./App.css";

function App() {
  const [name, setName] = useState("");
  const [users, setUsers] = useState([]);
  const [message, setMessage] = useState("");

  // Backend URL (change after deploying Express)
  const API = "https://my-first-backend-mze5.onrender.com";

  // Get users from backend
  const getUsers = async () => {
    try {
      const response = await fetch(`${API}/users`);
      const data = await response.json();
      setUsers(data);
    } catch (error) {
      console.log("Backend connection failed");
    }
  };

  // Get backend message
  const getMessage = async () => {
    try {
      const response = await fetch(`${API}/api/message`);
      const data = await response.json();
      setMessage(data.message);
    } catch (error) {
      setMessage("Backend not connected");
    }
  };

  useEffect(() => {
    getUsers();
    getMessage();
  }, []);

  // Save name
  const saveUser = async () => {
    if (!name.trim()) {
      alert("Please enter your name");
      return;
    }

    try {
      await fetch(`${API}/users`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ name })
      });

      setName("");
      getUsers();
    } catch (error) {
      alert("Backend connection failed");
    }
  };

  return (
    <div className="container">
      <h1>My First MERN App</h1>
      <p>Welcome to my website!</p>

      <h3>Backend Status</h3>
      <p>{message}</p>

      <input
        type="text"
        placeholder="Enter your name"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />

      <button onClick={saveUser}>
        Save Name
      </button>

      <h2>Saved Users</h2>

      {users.map((user) => (
        <p key={user.id}>{user.name}</p>
      ))}
    </div>
  );
}

export default App;

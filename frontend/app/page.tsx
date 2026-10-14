
"use client";

import { useCallback, useEffect, useState } from "react";
import { io } from "socket.io-client";

type Employee = {
  id: number;
  name: string;
  role: string;
};
const API =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export default function Home() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [editId, setEditId] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const loadEmployees = useCallback(async () => {
    try {
      const response = await fetch(`${API}/employees`);
      if (!response.ok) throw new Error("Failed to load employees");

      setEmployees(await response.json());
    } catch {
      setMessage("Cannot connect to the backend.");
    }
  }, []);

  useEffect(() => {
    loadEmployees();

    const socket = io(API);

    socket.on("employeesUpdated", (data: Employee[]) => {
      setEmployees(data);
    });

    socket.on("connect_error", () => {
      setMessage("Real-time connection failed.");
    });

    return () => {
      socket.disconnect();
    };
  }, [loadEmployees]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    const isEditing = editId !== null;

    try {
      const response = await fetch(
        isEditing ? `${API}/employees/${editId}` : `${API}/employees`,
        {
          method: isEditing ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, role }),
        }
      );

      const data = await response.json();

      if (!response.ok) throw new Error(data.message || "Request failed");

      setName("");
      setRole("");
      setEditId(null);
      setMessage(isEditing ? "Employee updated!" : "Employee added!");
      await loadEmployees();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Request failed");
    } finally {
      setLoading(false);
    }
  }

  async function deleteEmployee(id: number) {
    if (!window.confirm("Delete this employee?")) return;

    try {
      const response = await fetch(`${API}/employees/${id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.message || "Delete failed");

      if (editId === id) {
        setEditId(null);
        setName("");
        setRole("");
      }

      setMessage("Employee deleted!");
      await loadEmployees();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Delete failed");
    }
  }

  return (
    <main
      style={{
        maxWidth: 850,
        margin: "40px auto",
        padding: 24,
        fontFamily: "Arial, sans-serif",
        color: "#1f2937",
      }}
    >
      <h1>Employee Management System</h1>
      <p>Next.js + Node.js + Socket.IO</p>

      {message && <p role="status">{message}</p>}

      <h2>{editId === null ? "Add Employee" : "Edit Employee"}</h2>

      <form
        onSubmit={handleSubmit}
        style={{ display: "grid", gap: 12, maxWidth: 400 }}
      >
        <input
          placeholder="Employee name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          maxLength={100}
          style={{ padding: 12 }}
        />

        <input
          placeholder="Employee role"
          value={role}
          onChange={(e) => setRole(e.target.value)}
          required
          maxLength={100}
          style={{ padding: 12 }}
        />

        <button disabled={loading} type="submit" style={{ padding: 12 }}>
          {loading
            ? "Please wait..."
            : editId === null
              ? "Add Employee"
              : "Save Changes"}
        </button>

        {editId !== null && (
          <button
            type="button"
            onClick={() => {
              setEditId(null);
              setName("");
              setRole("");
            }}
          >
            Cancel Edit
          </button>
        )}
      </form>

      <h2>Employees ({employees.length})</h2>

      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          textAlign: "left",
        }}
      >
        <thead>
          <tr>
            <th style={{ padding: 10 }}>ID</th>
            <th style={{ padding: 10 }}>Name</th>
            <th style={{ padding: 10 }}>Role</th>
            <th style={{ padding: 10 }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {employees.map((employee) => (
            <tr key={employee.id}>
              <td style={{ padding: 10 }}>{employee.id}</td>
              <td style={{ padding: 10 }}>{employee.name}</td>
              <td style={{ padding: 10 }}>{employee.role}</td>
              <td style={{ padding: 10 }}>
                <button
                  type="button"
                  onClick={() => {
                    setEditId(employee.id);
                    setName(employee.name);
                    setRole(employee.role);
                  }}
                >
                  Edit
                </button>{" "}
                <button
                  type="button"
                  onClick={() => deleteEmployee(employee.id)}
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <p style={{ color: "green", marginTop: 24 }}>
        ● Real-time updates enabled
      </p>
    </main>
  );
}

const express = require("express");
const app = express();

app.use(express.json()); // Needed to read JSON sent in POST body

let students = [
    { id: 1, name: "Devansh", branch: "CSE" },
    { id: 2, name: "Anant", branch: "CSE-DS" },
];

// GET: Read all students
app.get("/students", (req, res) => {
    res.json(students);
});

// POST: Add a new student
app.post("/students", (req, res) => {
    const newStudent = {
        id: students.length + 1,
        name: req.body.name,
        branch: req.body.branch,
    };

    students.push(newStudent);
    res.status(201).json(newStudent);
});

app.listen(3000, () => {
    console.log("Server running on http://localhost:3000");
});
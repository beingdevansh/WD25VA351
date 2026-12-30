const express = require('express');

const app = express();

app.use(express.json());

// Temporary student data
let students = [];

// POST API to add a student
app.post('/students', (req, res) => {
    const student = req.body;

    students.push(student);

    res.status(201).json({
        message: "Student added successfully",
        student: student
    });
});

// 2. GET - Read all students
app.get('/students', (req, res) => {
    res.json(students);
});

// 3. PUT - Update a student by ID
app.put('/students/:id', (req, res) => {
    const id = Number(req.params.id);

    const index = students.findIndex(s => s.id === id);

    if (index === -1) {
        return res.status(404).json({
            message: "Student not found"
        });
    }

    students[index] = req.body;

    res.json({
        message: "Student updated successfully",
        student: students[index]
    });
});

// 4. DELETE - Delete a student by ID
app.delete('/students/:id', (req, res) => {
    const id = Number(req.params.id);

    const index = students.findIndex(s => s.id === id);

    if (index === -1) {
        return res.status(404).json({
            message: "Student not found"
        });
    }

    const deletedStudent = students.splice(index, 1);

    res.json({
        message: "Student deleted successfully",
        student: deletedStudent[0]
    });
});

// Start server
app.listen(5000, () => {
    console.log("Server running at http://localhost:5000");
});

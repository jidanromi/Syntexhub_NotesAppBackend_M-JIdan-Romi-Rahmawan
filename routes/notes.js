const express = require('express');
const router = express.Router();
const Note = require('../models/Note');
const User = require('../models/User');

// Middleware to check authentication
function ensureAuthenticated(req, res, next) {
    if (req.isAuthenticated()) {
        return next();
    }
    res.status(401).json({ message: 'Harap login terlebih dahulu' });
}

// @route   POST /notes
// @desc    Create a new note
router.post('/', ensureAuthenticated, async (req, res) => {
    try {
        const { title, content } = req.body;
        const newNote = new Note({
            user: req.user.id,
            title,
            content
        });
        const note = await newNote.save();
        res.json(note);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// @route   GET /notes
// @desc    Get all user's notes (including populate Example)
router.get('/', ensureAuthenticated, async (req, res) => {
    try {
        const notes = await Note.find({ user: req.user.id, isDeleted: false })
            .populate('user', 'email') // Use Mongoose populate to fetch user email
            .sort({ createdAt: -1 });
        res.json(notes);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// @route   GET /notes/user-with-notes
// @desc    Get user with their notes (Reverse populate example)
router.get('/user-with-notes', ensureAuthenticated, async (req, res) => {
    try {
        // Find current user and manually find notes (since User schema doesn't have notes array by default in this simple ref approach)
        const user = await User.findById(req.user.id).select('-password');
        const notes = await Note.find({ user: req.user.id, isDeleted: false });

        res.json({ user, notes });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// @route   GET /notes/:id
// @desc    Get single note
router.get('/:id', ensureAuthenticated, async (req, res) => {
    try {
        const note = await Note.findById(req.params.id).populate('user', 'email');
        if (!note || note.isDeleted) return res.status(404).json({ message: 'Catatan tidak ditemukan' });

        // Ownership Check
        if (note.user._id.toString() !== req.user.id) {
            return res.status(403).json({ message: 'Akses ditolak' });
        }

        res.json(note);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// @route   PUT /notes/:id
// @desc    Update a note
router.put('/:id', ensureAuthenticated, async (req, res) => {
    try {
        let note = await Note.findById(req.params.id);
        if (!note || note.isDeleted) return res.status(404).json({ message: 'Catatan tidak ditemukan' });

        // Ownership Check
        if (note.user.toString() !== req.user.id) {
            return res.status(403).json({ message: 'Akses ditolak' });
        }

        const { title, content, isArchived } = req.body;
        note.title = title || note.title;
        note.content = content || note.content;
        if (isArchived !== undefined) note.isArchived = isArchived;

        const updatedNote = await note.save();
        res.json(updatedNote);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// @route   PATCH /notes/:id/archive
// @desc    Soft-delete / Archive a note
router.patch('/:id/archive', ensureAuthenticated, async (req, res) => {
    try {
        let note = await Note.findById(req.params.id);
        if (!note) return res.status(404).json({ message: 'Catatan tidak ditemukan' });

        if (note.user.toString() !== req.user.id) return res.status(403).json({ message: 'Akses ditolak' });

        note.isArchived = !note.isArchived;
        await note.save();
        res.json({ message: note.isArchived ? 'Catatan diarsipkan' : 'Catatan dikembalikan dari arsip', note });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// @route   DELETE /notes/:id
// @desc    Soft-delete (Flag as deleted)
router.delete('/:id', ensureAuthenticated, async (req, res) => {
    try {
        let note = await Note.findById(req.params.id);
        if (!note) return res.status(404).json({ message: 'Catatan tidak ditemukan' });

        if (note.user.toString() !== req.user.id) return res.status(403).json({ message: 'Akses ditolak' });

        note.isDeleted = true;
        await note.save();
        res.json({ message: 'Catatan dipindahkan ke tempat sampah' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;

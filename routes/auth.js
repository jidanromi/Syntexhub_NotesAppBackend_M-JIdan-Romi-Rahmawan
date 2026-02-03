const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const passport = require('passport');
const User = require('../models/User');

// Register
router.post('/register', (req, res) => {
    const { email, password } = req.body;

    User.findOne({ email }).then(user => {
        if (user) {
            return res.status(400).json({ message: 'Email sudah terdaftar' });
        } else {
            const newUser = new User({ email, password });

            bcrypt.genSalt(10, (err, salt) => {
                bcrypt.hash(newUser.password, salt, (err, hash) => {
                    if (err) throw err;
                    newUser.password = hash;
                    newUser.save()
                        .then(user => res.json({ message: 'User berhasil didaftarkan', user: { id: user.id, email: user.email } }))
                        .catch(err => console.log(err));
                });
            });
        }
    });
});

// Login
router.post('/login', (req, res, next) => {
    passport.authenticate('local', (err, user, info) => {
        if (err) return next(err);
        if (!user) return res.status(400).json({ message: info.message });

        req.logIn(user, (err) => {
            if (err) return next(err);
            return res.json({ message: 'Login berhasil', user: { id: user.id, email: user.email } });
        });
    })(req, res, next);
});

// Logout
router.get('/logout', (req, res) => {
    req.logout((err) => {
        if (err) return next(err);
        res.json({ message: 'Logout berhasil' });
    });
});

module.exports = router;

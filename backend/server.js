// server.js
const express = require('express');
const nodemailer = require('nodemailer');
const app = express();

app.use(express.json());

// Configure email transporter
const transporter = nodemailer.createTransporter({
    service: 'gmail', // or your email service
    auth: {
        user: 'your-email@company.com',
        pass: 'your-app-password'
    }
});

app.post('/send-email', async (req, res) => {
    try {
        const { to, subject, text } = req.body;
        
        await transporter.sendMail({
            from: 'hr@company.com',
            to: to,
            subject: subject,
            text: text
        });
        
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Failed to send email' });
    }
});

app.listen(3000, () => {
    console.log('Server running on port 3000');
});
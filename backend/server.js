// server.js
const express = require('express');
const nodemailer = require('nodemailer');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(cors({
    origin: ['http://localhost:8080', 'http://127.0.0.1:8080', 'http://localhost:5500']
}));

// Rate limiting
const emailLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 10,
    message: 'Too many email requests from this IP'
});

// Email configuration - FIXED SYNTAX
const transporter = nodemailer.createTransport({  // ✅ CORRECT: createTransport (not createTransporter)
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

// Email templates
const EMAIL_TEMPLATES = {
    selected: {
        subject: 'Congratulations! You\'ve been selected for [Position]',
        body: `Dear [Candidate Name],

We are pleased to inform you that you have been selected for the position of [Position].

We were impressed with your qualifications and believe you would be a great addition to our team.

Please reply to this email to confirm your acceptance, and we will send you the next steps in the process.

We look forward to working with you!

Best regards,
HR Team`
    },
    rejected: {
        subject: 'Thank you for your application - [Position]',
        body: `Dear [Candidate Name],

Thank you for applying for the position of [Position] and for taking the time to interview with us.

After careful consideration, we regret to inform you that we have decided to move forward with other candidates whose experience more closely matches our current needs.

We appreciate your interest in our company and encourage you to apply for future opportunities that match your skills and experience.

We wish you the best in your job search.

Best regards,
HR Team`
    }
};

// Validation middleware
const validateEmailData = (req, res, next) => {
    const { candidateName, candidateEmail, position, status } = req.body;
    
    if (!candidateName || !candidateEmail || !position || !status) {
        return res.status(400).json({
            error: 'Missing required fields',
            required: ['candidateName', 'candidateEmail', 'position', 'status']
        });
    }
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(candidateEmail)) {
        return res.status(400).json({
            error: 'Invalid email format'
        });
    }
    
    if (!['selected', 'rejected'].includes(status)) {
        return res.status(400).json({
            error: 'Invalid status. Must be "selected" or "rejected"'
        });
    }
    
    next();
};

// Routes
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'healthy', 
        timestamp: new Date().toISOString(),
        version: '1.0.0'
    });
});

app.get('/api/templates', (req, res) => {
    const templates = Object.keys(EMAIL_TEMPLATES).map(key => ({
        status: key,
        subject: EMAIL_TEMPLATES[key].subject,
        preview: EMAIL_TEMPLATES[key].body.substring(0, 100) + '...'
    }));
    
    res.json({ templates });
});

app.post('/api/send-email', emailLimiter, validateEmailData, async (req, res) => {
    try {
        const { candidateName, candidateEmail, position, status } = req.body;
        
        const template = EMAIL_TEMPLATES[status];
        if (!template) {
            return res.status(400).json({ error: 'Invalid status template' });
        }
        
        const subject = template.subject.replace(/\[Position\]/g, position);
        const emailBody = template.body
            .replace(/\[Candidate Name\]/g, candidateName)
            .replace(/\[Position\]/g, position);
        
        const mailOptions = {
            from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
            to: candidateEmail,
            subject: subject,
            text: emailBody,
            html: emailBody.replace(/\n/g, '<br>')
        };
        
        const info = await transporter.sendMail(mailOptions);
        
        console.log('Email sent successfully:', {
            messageId: info.messageId,
            to: candidateEmail,
            status: status,
            timestamp: new Date().toISOString()
        });
        
        res.json({
            success: true,
            message: 'Email sent successfully',
            messageId: info.messageId
        });
        
    } catch (error) {
        console.error('Email sending failed:', error);
        
        res.status(500).json({
            error: 'Failed to send email',
            details: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// Error handling
app.use((error, req, res, next) => {
    console.error('Server error:', error);
    res.status(500).json({
        error: 'Internal server error',
        timestamp: new Date().toISOString()
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 HR Email Server running on port ${PORT}`);
    console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
    console.log(`📧 Email API: http://localhost:${PORT}/api/send-email`);
    console.log(`📝 Templates: http://localhost:${PORT}/api/templates`);
});
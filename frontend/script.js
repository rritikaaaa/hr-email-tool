// script.js - Modified Frontend JavaScript that connects to backend

// API Configuration
const API_BASE_URL = window.location.hostname === 'localhost' 
    ? 'http://localhost:3000/api' 
    : 'https://your-backend-domain.com/api';

// Email templates (now fetched from backend, but keeping local fallback)
let EMAIL_TEMPLATES = {
    selected: `Subject: Congratulations! You've been selected for [Position]

Dear [Candidate Name],

We are pleased to inform you that you have been selected for the position of [Position].

We were impressed with your qualifications and believe you would be a great addition to our team.

Please reply to this email to confirm your acceptance, and we will send you the next steps in the process.

We look forward to working with you!

Best regards,
HR Team`,

    rejected: `Subject: Thank you for your application - [Position]

Dear [Candidate Name],

Thank you for applying for the position of [Position] and for taking the time to interview with us.

After careful consideration, we regret to inform you that we have decided to move forward with other candidates whose experience more closely matches our current needs.

We appreciate your interest in our company and encourage you to apply for future opportunities that match your skills and experience.

We wish you the best in your job search.

Best regards,
HR Team`
};

// DOM elements
const form = document.getElementById('candidateForm');
const previewBtn = document.getElementById('previewBtn');
const sendBtn = document.getElementById('sendBtn');
const previewSection = document.getElementById('previewSection');
const emailPreview = document.getElementById('emailPreview');
const messageContainer = document.getElementById('messageContainer');
const loading = document.getElementById('loading');
const radioOptions = document.querySelectorAll('.radio-option');

// Backend connection status
let isBackendConnected = false;

// API Functions
async function testBackendConnection() {
    try {
        showMessage('🔄 Checking server connection...', 'info');
        
        const response = await fetch(`${API_BASE_URL}/health`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
            },
        });

        if (!response.ok) {
            throw new Error(`Server returned ${response.status}`);
        }

        const data = await response.json();
        console.log('✅ Backend connection successful:', data);
        
        isBackendConnected = true;
        showMessage('✅ Server connection established', 'success');
        
        // Load templates from backend
        await loadTemplatesFromBackend();
        
        return true;
    } catch (error) {
        console.error('❌ Backend connection failed:', error);
        isBackendConnected = false;
        
        showMessage(
            '⚠️ Server unavailable. Using offline mode with local templates.', 
            'warning'
        );
        
        return false;
    }
}

async function loadTemplatesFromBackend() {
    try {
        const response = await fetch(`${API_BASE_URL}/templates`);
        if (response.ok) {
            const data = await response.json();
            console.log('Templates loaded from backend:', data);
            // You could update EMAIL_TEMPLATES here if backend provides them
        }
    } catch (error) {
        console.log('Using local templates as fallback');
    }
}

// MAIN API FUNCTION - Replaces simulateEmailSend
async function sendEmailToBackend(formData) {
    try {
        console.log('📧 Sending email via backend:', formData);
        
        const response = await fetch(`${API_BASE_URL}/send-email`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                // Add any authentication headers here if needed
                // 'Authorization': `Bearer ${getAuthToken()}`
            },
            body: JSON.stringify({
                candidateName: formData.candidateName,
                candidateEmail: formData.candidateEmail,
                position: formData.position,
                status: formData.status
            })
        });

        // Handle different response status codes
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            
            switch (response.status) {
                case 400:
                    throw new Error(errorData.error || 'Invalid form data. Please check all fields.');
                case 401:
                    throw new Error('Unauthorized. Please log in again.');
                case 429:
                    throw new Error('Too many email requests. Please wait before trying again.');
                case 500:
                    throw new Error('Server error. Please try again later.');
                default:
                    throw new Error(errorData.error || 'Failed to send email');
            }
        }

        // Parse successful response
        const result = await response.json();
        console.log('✅ Email sent successfully:', result);
        
        return result;
        
    } catch (error) {
        console.error('💥 Email sending failed:', error);
        
        // Handle network errors specifically
        if (error.name === 'TypeError' && error.message.includes('fetch')) {
            throw new Error('Cannot connect to server. Please check your internet connection.');
        }
        
        throw error;
    }
}

// Fallback function for offline mode
async function sendEmailOfflineMode(formData) {
    console.log('📧 Running in offline mode - email not actually sent');
    console.log('Email data that would be sent:', formData);
    
    // Simulate processing time
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // Simulate occasional failures for realism
    if (Math.random() > 0.9) {
        throw new Error('Simulated network error in offline mode');
    }
    
    return {
        success: true,
        message: 'Email processed in offline mode (not actually sent)',
        messageId: `offline-${Date.now()}`
    };
}

// Handle radio button styling
radioOptions.forEach(option => {
    option.addEventListener('click', () => {
        const radio = option.querySelector('input[type="radio"]');
        radio.checked = true;
        
        // Update visual state
        radioOptions.forEach(opt => opt.classList.remove('selected'));
        option.classList.add('selected');
        
        // Hide preview when status changes
        previewSection.style.display = 'none';
        sendBtn.disabled = true;
    });
});

// Preview email functionality
previewBtn.addEventListener('click', () => {
    if (!validateForm()) {
        showMessage('Please fill in all required fields.', 'error');
        return;
    }

    const formData = getFormData();
    const template = EMAIL_TEMPLATES[formData.status];
    
    if (!template) {
        showMessage('Please select a valid status.', 'error');
        return;
    }

    const emailContent = template
        .replace(/\[Candidate Name\]/g, formData.candidateName)
        .replace(/\[Position\]/g, formData.position);

    emailPreview.textContent = emailContent;
    previewSection.style.display = 'block';
    sendBtn.disabled = false;

    // Scroll to preview
    previewSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    
    showMessage('Email preview generated successfully!', 'success');
});

// MODIFIED: Send email functionality with backend connection
sendBtn.addEventListener('click', async () => {
    if (!validateForm()) {
        showMessage('Please fill in all required fields.', 'error');
        return;
    }

    const formData = getFormData();
    
    // Show loading state
    loading.style.display = 'block';
    sendBtn.disabled = true;
    previewBtn.disabled = true;

    try {
        let result;
        
        if (isBackendConnected) {
            // Use real backend API
            result = await sendEmailToBackend(formData);
            
            showMessage(
                `✅ Email sent successfully to ${formData.candidateEmail}!<br>
                Message ID: ${result.messageId}`, 
                'success'
            );
        } else {
            // Fallback to offline mode
            result = await sendEmailOfflineMode(formData);
            
            showMessage(
                `⚠️ Offline mode: Email preview generated but not actually sent.<br>
                Please connect to server to send real emails.`, 
                'warning'
            );
        }
        
        console.log('Email processing result:', result);
        
        // Reset form after successful send
        setTimeout(() => {
            resetForm();
        }, 3000);
        
    } catch (error) {
        console.error('Email sending error:', error);
        
        showMessage(
            `❌ Failed to send email: ${error.message}<br>
            Please try again or contact support.`, 
            'error'
        );
        
        // Re-enable send button on error
        sendBtn.disabled = false;
    } finally {
        loading.style.display = 'none';
        previewBtn.disabled = false;
    }
});

// Helper functions (unchanged from original, but enhanced)
function validateForm() {
    const candidateName = document.getElementById('candidateName').value.trim();
    const candidateEmail = document.getElementById('candidateEmail').value.trim();
    const position = document.getElementById('position').value.trim();
    const status = document.querySelector('input[name="status"]:checked');

    // Enhanced email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (candidateEmail && !emailRegex.test(candidateEmail)) {
        showMessage('Please enter a valid email address.', 'error');
        return false;
    }

    return candidateName && candidateEmail && position && status;
}

function getFormData() {
    return {
        candidateName: document.getElementById('candidateName').value.trim(),
        candidateEmail: document.getElementById('candidateEmail').value.trim(),
        position: document.getElementById('position').value.trim(),
        status: document.querySelector('input[name="status"]:checked')?.value
    };
}

function showMessage(message, type) {
    const messageTypes = {
        success: '✅',
        error: '❌',
        warning: '⚠️',
        info: 'ℹ️'
    };
    
    messageContainer.innerHTML = `
        <div class="message ${type}">
            ${messageTypes[type] || ''} ${message}
        </div>
    `;
    
    // Auto-hide non-error messages
    if (type !== 'error') {
        setTimeout(() => {
            messageContainer.innerHTML = '';
        }, 5000);
    }
}

function resetForm() {
    form.reset();
    radioOptions.forEach(opt => opt.classList.remove('selected'));
    previewSection.style.display = 'none';
    sendBtn.disabled = true;
    messageContainer.innerHTML = '';
    
    showMessage('Form reset. Ready for next candidate.', 'info');
}

// Enhanced form validation with real-time feedback
const inputs = document.querySelectorAll('input[required]');
inputs.forEach(input => {
    input.addEventListener('input', () => {
        // Clear preview when form changes
        if (previewSection.style.display === 'block') {
            previewSection.style.display = 'none';
            sendBtn.disabled = true;
        }
        
        // Clear any existing error messages
        if (messageContainer.innerHTML.includes('error')) {
            messageContainer.innerHTML = '';
        }
    });
});

// Add retry mechanism for failed backend connections
async function retryBackendConnection() {
    showMessage('🔄 Retrying server connection...', 'info');
    await testBackendConnection();
}

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    // Ctrl/Cmd + Enter to preview
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        if (!previewBtn.disabled) {
            previewBtn.click();
        }
    }
    
    // Ctrl/Cmd + Shift + Enter to send
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'Enter') {
        e.preventDefault();
        if (!sendBtn.disabled) {
            sendBtn.click();
        }
    }
});

// Initialize application
window.addEventListener('load', async () => {
    console.log('🚀 HR Email Tool loaded');
    console.log('🌐 API Base URL:', API_BASE_URL);
    
    // Test backend connection on load
    await testBackendConnection();
    
    // Add retry button if backend is not connected
    if (!isBackendConnected) {
        const retryButton = document.createElement('button');
        retryButton.textContent = '🔄 Retry Connection';
        retryButton.className = 'btn btn-preview';
        retryButton.style.margin = '10px 0';
        retryButton.onclick = retryBackendConnection;
        
        messageContainer.appendChild(retryButton);
    }
});

// Handle page visibility changes (reconnect when page becomes visible)
document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !isBackendConnected) {
        console.log('Page visible - retrying backend connection');
        testBackendConnection();
    }
});

// Export functions for testing (if needed)
if (typeof window !== 'undefined') {
    window.hrEmailTool = {
        testBackendConnection,
        sendEmailToBackend,
        validateForm,
        getFormData,
        showMessage
    };
}
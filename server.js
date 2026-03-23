require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs'); // 🔴 Swapped to bcryptjs for Windows compatibility

const app = express();

// Middleware
app.use(express.json()); // Parses incoming JSON requests
app.use(express.urlencoded({ extended: true })); // Parses form data
app.use(cors()); // Allows your frontend to communicate with your backend
app.use(express.static('public')); // Serves your HTML/CSS/JS files

// ==========================================
// 1. DATABASE CONNECTION
// ==========================================
// We are using a local MongoDB database named "resumeDB"
mongoose.connect('mongodb://127.0.0.1:27017/resumeDB')
  .then(() => console.log('✅ Connected to MongoDB successfully!'))
  .catch(err => console.error('❌ Could not connect to MongoDB:', err));

// ==========================================
// 2. DATABASE SCHEMAS
// ==========================================

// User Schema (For secure authentication)
const userSchema = new mongoose.Schema({
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true } // Will be hashed
});
const User = mongoose.model('User', userSchema);

// Resume Schema
const resumeSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, required: true },
    address: { type: String, required: true },
    education: { type: String, required: true },
    skills: { type: String, required: true },
    languageProficiency: { type: String, enum: ['Beginner', 'Intermediate/Advanced'], required: true },
    photoPath: { type: String, required: true } 
});
const Resume = mongoose.model('Resume', resumeSchema);

// Log Schema (For the Palindrome Terminal)
const logSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, 
    inputString: { type: String, required: true }, 
    outputResult: { type: Boolean, required: true }, 
    timestamp: { type: Date, default: Date.now } 
});
const Log = mongoose.model('Log', logSchema);


// ==========================================
// 3. SECURE AUTHENTICATION & OTP LOGIC
// ==========================================

// In-memory store for OTPs
const otpStore = {}; 

// Helper function to validate strong passwords
const isStrongPassword = (password) => {
    // Min 8 chars, 1 uppercase, 1 lowercase, 1 number, 1 special character
    const regex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    return regex.test(password);
};

// --- A. REGISTRATION ROUTE ---
app.post('/register', async (req, res) => {
    try {
        const { email, password } = req.body;

        // 1. Validate password strength
        if (!isStrongPassword(password)) {
            return res.status(400).json({ error: "Password must be at least 8 characters long and include an uppercase letter, lowercase letter, number, and special character." });
        }

        // 2. Check if user already exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ error: "Email is already registered." });
        }

        // 3. Hash the password using bcryptjs
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // 4. Save to database
        const newUser = new User({ email, password: hashedPassword });
        await newUser.save();

        res.status(201).json({ message: "Registration successful! You can now log in." });
    } catch (err) {
        console.error("🔴 REGISTRATION ERROR:", err); // 🔴 Added to catch exact errors
        res.status(500).json({ error: "Server error during registration." });
    }
});

// --- B. LOGIN & OTP GENERATION ROUTE ---
app.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        // 1. Find user
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(400).json({ error: "Invalid email or password." });
        }

        // 2. Compare hashed passwords
        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
            return res.status(400).json({ error: "Invalid email or password." });
        }

        // 3. Generate a 6-digit OTP
        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        
        // Store it temporarily mapped to the user's email
        otpStore[email] = otp;

        // 4. Simulate sending OTP via console
        console.log(`\n================================`);
        console.log(`🔑 SIMULATED EMAIL TO: ${email}`);
        console.log(`🔢 YOUR LOGIN OTP IS: ${otp}`);
        console.log(`================================\n`);

        res.status(200).json({ message: "OTP sent! Please check your server console.", email: email });
    } catch (err) {
        console.error("🔴 LOGIN ERROR:", err); // 🔴 Added to catch exact errors
        res.status(500).json({ error: "Server error during login." });
    }
});

// --- C. OTP VERIFICATION ROUTE ---
app.post('/verify-otp', async (req, res) => {
    try {
        const { email, otp } = req.body;

        if (otpStore[email] && otpStore[email] === otp) {
            delete otpStore[email]; // Clear OTP after use
            const user = await User.findOne({ email });
            res.status(200).json({ message: "Login successful!", userId: user._id });
        } else {
            res.status(400).json({ error: "Invalid or expired OTP." });
        }
    } catch (err) {
        console.error("🔴 OTP VERIFY ERROR:", err);
        res.status(500).json({ error: "Server error during verification." });
    }
});


// ==========================================
// 4. RESUME BUILDER & FILE UPLOADS
// ==========================================
const multer = require('multer');
const fs = require('fs');

if (!fs.existsSync('./uploads')) {
    fs.mkdirSync('./uploads');
}

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, './uploads/');
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + '-' + file.originalname);
    }
});
const upload = multer({ storage: storage });

app.post('/submit-resume', upload.single('photograph'), async (req, res) => {
    try {
        const { userId, name, email, phone, address, education, skills, languageProficiency } = req.body;
        const photoPath = req.file ? req.file.path : '';

        if (!userId || !name || !email || !photoPath) {
            return res.status(400).json({ error: "All fields, including photograph, are required." });
        }

        const newResume = new Resume({
            userId, name, email, phone, address, education, skills, languageProficiency, photoPath
        });

        await newResume.save();
        res.status(201).json({ message: "Resume saved successfully!" });
    } catch (err) {
        console.error("🔴 SUBMIT RESUME ERROR:", err);
        res.status(500).json({ error: "Server error while saving resume." });
    }
});


// ==========================================
// BONUS: PDF GENERATION MODULE
// ==========================================
const PDFDocument = require('pdfkit');

app.get('/download-resume/:userId', async (req, res) => {
    try {
        const userId = req.params.userId;
        const resume = await Resume.findOne({ userId });
        
        if (!resume) {
            return res.status(404).json({ error: "Resume not found. Please create one first." });
        }

        const doc = new PDFDocument({ margin: 50 });

        res.setHeader('Content-disposition', `attachment; filename=${resume.name.replace(/\s+/g, '_')}_Resume.pdf`);
        res.setHeader('Content-type', 'application/pdf');

        doc.pipe(res);

        if (resume.photoPath && fs.existsSync(resume.photoPath)) {
            doc.image(resume.photoPath, 450, 40, { width: 100 });
        }

        doc.fontSize(24).font('Helvetica-Bold').text(resume.name.toUpperCase(), { align: 'left' });
        doc.moveDown(0.5);
        doc.fontSize(12).font('Helvetica').text(`Email: ${resume.email}`);
        doc.text(`Phone: ${resume.phone}`);
        doc.text(`Address: ${resume.address}`);
        doc.moveDown(2);

        doc.fontSize(16).font('Helvetica-Bold').text('EDUCATION');
        doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke(); 
        doc.moveDown(0.5);
        doc.fontSize(12).font('Helvetica').text(resume.education);
        doc.moveDown(2);

        doc.fontSize(16).font('Helvetica-Bold').text('SKILLS');
        doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
        doc.moveDown(0.5);
        doc.text(resume.skills);
        doc.moveDown(2);

        doc.fontSize(16).font('Helvetica-Bold').text('LANGUAGE PROFICIENCY');
        doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
        doc.moveDown(0.5);
        doc.text(resume.languageProficiency);

        doc.end();

    } catch (err) {
        console.error("🔴 PDF ERROR:", err);
        res.status(500).json({ error: "Server error during PDF generation." });
    }
});


// ==========================================
// 5. CODING TERMINAL & DATABASE LOGGING
// ==========================================
app.post('/palindrome', async (req, res) => {
    try {
        const { userId, inputString } = req.body;

        if (!userId || !inputString) {
            return res.status(400).json({ error: "Missing required fields." });
        }

        const cleanStr = inputString.replace(/[^A-Za-z0-9]/g, '').toLowerCase();
        const isPalindrome = cleanStr === cleanStr.split('').reverse().join('');

        const newLog = new Log({
            userId,
            inputString,
            outputResult: isPalindrome
        });
        await newLog.save();

        res.status(200).json({ isPalindrome });
        
    } catch (err) {
        console.error("🔴 PALINDROME ERROR:", err);
        res.status(500).json({ error: "Server error during palindrome check." });
    }
});

const PORT = 3000;
app.listen(PORT, () => {
    console.log(`🚀 Server is running on http://localhost:${PORT}`);
});
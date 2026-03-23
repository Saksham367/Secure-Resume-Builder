# Secure Resume Builder & Coding Terminal

A full-stack web application developed for the Web Technologies / Software Engineering Lab. This project integrates secure user authentication, file uploads, conditional routing, and backend logic execution.

## Features Implemented
* Secure Authentication: User registration with strong password validation and bcrypt hashing.
* OTP Verification: Simulated OTP-based login system before granting dashboard access.
* Resume Builder Module: Captures personal details, educational background, skills, and securely handles photograph uploads via Multer.
* Intelligent Redirection: Dynamically routes users to either a Basic or Enhanced terminal based on their selected Language Proficiency.
* Interactive Coding Terminal: Evaluates strings to check if they are palindromes using backend processing.
* Database Logging: Automatically logs terminal activity (User ID, input, output, and timestamp) to MongoDB.

## Tech Stack
* Frontend: HTML5, CSS3, Vanilla JavaScript
* Backend: Node.js, Express.js
* Database: MongoDB (using Mongoose)
* Security: bcrypt (Password Hashing)

## Prerequisites
Before running this project, ensure you have the following installed on your machine:
1. Node.js
2. MongoDB (Running locally on default port 27017)

## Installation & Setup

1. Clone or Extract the Project
   Navigate to the project directory in your terminal.

2. Install Dependencies
   Run the following command to install required Node packages:
   npm install
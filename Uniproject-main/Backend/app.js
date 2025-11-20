const express = require('express');
const bodyParser = require('body-parser');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');
const multer = require('multer');
const fs = require('fs').promises;
const ExcelJS = require('exceljs');
const nodemailer = require('nodemailer');
const cloudinary = require('cloudinary').v2;

// Load environment variables from .env file
dotenv.config();

//db collection requirements
const { Student, Supervisor, Milestone, ReviewedProject,  MilestoneDeadline, MilestoneManagement, Unit} = require('./db');
const { loadEmailTemplate } = require('./utils/emailTemplates');

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

const app = express();

// Configure multer for memory storage instead of disk storage
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

//Document Uploading size limit
app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ limit: '50mb', extended: true }));

// CORS configuration
app.use(cors({
  origin: ['https://uniproject-admin-dezk.onrender.com','https://uniproject-student-a8dn.onrender.com','https://uniproject-supervisor-v3uy.onrender.com'],
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(bodyParser.json());

// Middleware to verify JWT token
const authenticateToken = (req, res, next) => {
  const authHeader = req.header('Authorization');

  if (!authHeader) {
      console.log('Authorization header is missing');
      return res.status(401).json({ message: 'Access denied' });
  }

  const token = authHeader.split(' ')[1];  // Extract token after 'Bearer'
  
  if (!token) {
      console.log('Token is missing from Authorization header');
      return res.status(401).json({ message: 'Access denied' });
  }

  console.log('Token:', token);  // Log the token for debugging

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
      if (err) {
          console.log('JWT Error:', err.message);  // Log JWT error for debugging
          return res.status(403).json({ message: 'Invalid token' });
      }

      console.log('JWT Verified:', user);  // Log the decoded token data for debugging

      // Check the role of the user in the JWT and set req.student or req.supervisor
      if (user.role === 'supervisor') {
          req.supervisor = { id: user.id };  // Attach supervisor ID
      } else if (user.role === 'student') {
          req.student = { id: user.id };  // Attach student ID
      } else {
          return res.status(403).json({ message: 'Unauthorized role' });
      }

      next();  // Proceed to the next middleware or route handler
  });
};

///////////////////////////////////////////////////STUDENT SECTION////////////////////////////////////////////////////////////////////////////////

// Student login route
app.post('/api/students/login', async (req, res) => {
  try {
    const { admissionNumber, password } = req.body;

    console.log('Login attempt for admission number:', admissionNumber);

    // Find the student by admission number
    const student = await Student.findOne({ admissionNumber });
    if (!student) {
      console.log('Student not found for admission number:', admissionNumber);
      return res.status(400).json({ message: 'Invalid admission number or password' });
    }

    // Check the password
    const validPassword = await bcrypt.compare(password, student.password);
    if (!validPassword) {
      console.log('Invalid password for admission number:', admissionNumber);
      return res.status(400).json({ message: 'Invalid admission number or password' });
    }

    // Generate JWT token
    const token = jwt.sign({ id: student._id, role:'student' }, process.env.JWT_SECRET);

    console.log('Login successful for admission number:', admissionNumber);
    res.json({ 
      message: 'Login successful', 
      token, 
      studentName: student.name,
      studentEmail: student.email,
       Unit: student.unit});
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});



// Student Forgot Password endpoint
app.post('/api/students/forgot-password', async (req, res) => {
  try {
      const { admissionNumber } = req.body;

      // Check if student exists
      const student = await Student.findOne({ admissionNumber });
      if (!student) {
          return res.status(404).json({ message: 'Student not found with this admission number' });
      }

      // Generate temporary password
      const tempPassword = Math.random().toString(36).slice(-8);
      const hashedPassword = await bcrypt.hash(tempPassword, 10);

      // Update student's password in database
      await Student.findOneAndUpdate(
          { admissionNumber },
          { password: hashedPassword }
      );

      // Send email with temporary password
      const emailTemplate = loadEmailTemplate('password-reset', {
        temporaryPassword: tempPassword
      });

      const mailOptions = {
        from: `"Uniproject-Admin" <${process.env.EMAIL_USER}>`,
        to: student.email,
        subject: emailTemplate.subject,
        text: emailTemplate.text,
        html: emailTemplate.html
      };

      await transporter.sendMail(mailOptions);

      res.json({ message: 'Temporary password has been sent to your email' });
  } catch (error) {
      console.error('Forgot password error:', error);
      res.status(500).json({ message: 'Error processing your request' });
  }
});


// Get current milestone status 
app.get('/api/milestone-status', authenticateToken, async (req, res) => {
  try {
    // Fetch the latest milestone from the Milestone schema for the student
    const latestMilestone = await Milestone.findOne({ student: req.student.id })
      .sort({ milestoneNumber: -1 })  // Sort by milestone number in descending order
      .select('-status');  // Exclude the 'status' field

    if (!latestMilestone) {
      return res.json({ 
        milestoneNumber: 1, 
        status: 'no previous submission', 
        hasSubmission: false 
      });
    }

    // Fetch the status from the ReviewedProject schema for the same milestone
    const reviewedProject = await ReviewedProject.findOne({
      student: req.student.id,
      milestoneNumber: latestMilestone.milestoneNumber
    }).select('status');

    res.json({
      projectTitle: latestMilestone.projectTitle,
      milestoneNumber: latestMilestone.milestoneNumber,
      reviewStatus: latestMilestone.reviewStatus,
      submissionDate: latestMilestone.submittedAt,
      status: reviewedProject ? reviewedProject.status : 'No status available',  // Use status from ReviewedProject
      hasSubmission: true
    });
  } catch (error) {
    console.error('Error fetching milestone status:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Route to fetch milestone titles
app.get('/api/milestone-titles', authenticateToken, async (req, res) => {
  try {
    const { unit } = req.query;
    if (!unit) {
      return res.status(400).json({ message: 'Unit parameter is required' });
    }

    const milestones = await MilestoneManagement.find({ unit })
      .sort({ milestoneNumber: 1 })
      .select('milestoneNumber milestoneName');
    
    
    
    res.json(milestones);
  } catch (error) {
    console.error('Error fetching milestone titles:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Route to submit milestone
app.post('/api/submit-milestone', authenticateToken, upload.single('document'), async (req, res) => {
  try {
    // Validate request
    if (!req.file) {
      return res.status(400).json({ message: 'No document uploaded' });
    }

    if (!req.body.milestone || !req.body.submissionType || !req.body.projectTitle) {
      return res.status(400).json({ 
        message: 'Missing required fields: milestone, submissionType, or projectTitle' 
      });
    }

    const { milestone, submissionType, projectTitle } = req.body;
    const student = await Student.findById(req.student.id);
    
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    // Check for pending reviews
    const pendingReview = await Milestone.findOne({ 
      student: student._id,
      reviewStatus: false 
    });

    if (pendingReview && submissionType !== 'correction') {
      return res.status(403).json({ 
        message: 'You have a pending milestone review. Please wait for supervisor feedback.' 
      });
    }

    // Convert buffer to Base64 string for Cloudinary upload
    const base64File = req.file.buffer.toString('base64');
    const dataURI = `data:${req.file.mimetype};base64,${base64File}`;

    // Upload file to Cloudinary
    const cloudinaryResponse = await cloudinary.uploader.upload(dataURI, {
      resource_type: 'raw',
      folder: 'project_submissions',
      public_id: `student_${student._id}_milestone_${milestone}_${Date.now()}`,
      format: 'pdf'
    });

    // Find existing milestone or create new one
    let milestoneDoc = await Milestone.findOne({
      student: student._id,
      milestoneNumber: parseInt(milestone)
    });

    if (milestoneDoc) {
      // If there's an existing document, delete it from Cloudinary
      if (milestoneDoc.documentPublicId) {
        try {
          await cloudinary.uploader.destroy(milestoneDoc.documentPublicId);
        } catch (deleteError) {
          console.error('Error deleting old file from Cloudinary:', deleteError);
        }
      }

      // Update existing milestone
      milestoneDoc.submissionType = submissionType;
      milestoneDoc.projectTitle = projectTitle;
      milestoneDoc.unit = student.unit;
      milestoneDoc.documentUrl = cloudinaryResponse.secure_url;
      milestoneDoc.documentPublicId = cloudinaryResponse.public_id;
      milestoneDoc.updatedAt = Date.now();
      milestoneDoc.reviewStatus = false;

      await milestoneDoc.save();
      
      res.status(200).json({ message: 'Milestone updated successfully.' });
    } else {
      // Create new milestone
      const newMilestone = new Milestone({
        student: student._id,
        milestoneNumber: parseInt(milestone),
        submissionType,
        projectTitle,
        unit: student.unit,
        documentUrl: cloudinaryResponse.secure_url,
        documentPublicId: cloudinaryResponse.public_id,
        reviewStatus: false,
        submittedAt: new Date()
      });

      await newMilestone.save();

      // Send confirmation email
      const emailTemplate = loadEmailTemplate('project-submission', {
        studentName: student.name,
        milestone: milestone,
        submissionDate: new Date().toLocaleDateString()
      });

      const mailOptions = {
        from: `"Uniproject-Admin" <${process.env.EMAIL_USER}>`,
        to: student.email,
        subject: emailTemplate.subject,
        text: emailTemplate.text,
        html: emailTemplate.html
      };

      await transporter.sendMail(mailOptions);

      res.status(201).json({ message: 'New milestone created successfully.' });
    }

  } catch (error) {
    console.error('Milestone submission error:', {
      error: error.message,
      stack: error.stack,
      body: req.body,
      file: req.file,
      studentId: req?.student?.id
    });
    
    res.status(500).json({ 
      message: 'Server error during submission',
      details: error.message 
    });
  }
});

// Routes to get milestone status
app.get('/api/milestone-status', authenticateToken, async (req, res) => {
  try {
    const latestMilestone = await Milestone.findOne({ student: req.student.id })
      .sort({ milestoneNumber: -1 });

    if (!latestMilestone) {
      return res.json({ 
        milestoneNumber: 1, 
        status: 'no previous submission', 
        hasSubmission: false,
        reviewStatus: true // No submission means no pending review
      });
    }

    const reviewedProject = await ReviewedProject.findOne({
      student: req.student.id,
      milestoneNumber: latestMilestone.milestoneNumber
    }).select('status');

    res.json({
      projectTitle: latestMilestone.projectTitle,
      milestoneNumber: latestMilestone.milestoneNumber,
      reviewStatus: latestMilestone.reviewStatus,
      submissionDate: latestMilestone.submittedAt,
      status: reviewedProject ? reviewedProject.status : 'pending',
      hasSubmission: true
    });
  } catch (error) {
    console.error('Error fetching milestone status:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

//Student feedback section route
app.get('/api/student-feedback', authenticateToken, async (req, res) => {
  try {
    const studentId = req.student.id;
    const feedbacks = await ReviewedProject.find({ student: studentId })
      .sort({ reviewDate: -1 }) // Sort by review date, latest first
      .select('milestoneNumber feedback reviewDate status reviewStatus');

    res.json(feedbacks);
  } catch (error) {
    console.error('Error fetching student feedback:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

//student schedule section route
app.get('/api/milestone-deadlines', authenticateToken, async (req, res) => {
  try {
    const unit = req.query.unit;  // Get unit from query parameters
    const milestones = await MilestoneDeadline.find({ unit }).sort({ startDate: 1 });
    res.json(milestones);
  } catch (error) {
    console.error('Error fetching milestone deadlines:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Route to change student password
app.put('/api/students/change-password', authenticateToken, async (req, res) => {
  try {
      const { password } = req.body;
      
      // Hash the new password
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      // Update the student's password in the database
      await Student.findByIdAndUpdate(req.student.id, { password: hashedPassword });

      res.status(200).json({ message: 'Password updated successfully' });
  } catch (error) {
      console.error('Error updating password:', error);
      res.status(500).json({ message: 'Server error' });
  }
});







///////////////////////////////////////////////////SUPERVISOR SECTION/////////////////////////////////////////////////////////////

// Supervisor login route
app.post('/api/supervisors/login', async (req, res) => { 
  try {
    const { email, password } = req.body;

    // Find the supervisor by email
    const supervisor = await Supervisor.findOne({ email });
    if (!supervisor) {
      return res.status(400).json({ message: 'Invalid email or password' });
    }

    // Check the password
    const validPassword = await bcrypt.compare(password, supervisor.password);
    if (!validPassword) {
      return res.status(400).json({ message: 'Invalid email or password' });
    }

    // Generate JWT token
    const token = jwt.sign({ id: supervisor._id, role:'supervisor' }, process.env.JWT_SECRET);

    console.log('Login successful for email:', email);

    // Send the token, supervisor name, and supervisorId to the frontend
    res.json({ 
      message: 'Login successful', 
      token, 
      supervisorName: supervisor.name, 
      supervisorId: supervisor._id,
      supervisorUnit: supervisor.unit,
      supervisorEmail: supervisor.email
       
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Forgot password route for supervisors
app.post('/api/supervisors/forgot-password', async (req, res) => {
  try {
      const { email } = req.body;

      // Find the supervisor by email
      const supervisor = await Supervisor.findOne({ email });
      if (!supervisor) {
          return res.status(404).json({ message: 'No account found with this email.' });
      }

      // Generate a temporary password
      const tempPassword = Math.random().toString(36).slice(-8);

      // Hash the temporary password
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(tempPassword, salt);

      // Update supervisor's password in the database
      await Supervisor.findByIdAndUpdate(supervisor._id, { password: hashedPassword });

      // Send email with temporary password
      const emailTemplate = loadEmailTemplate('password-reset', {
        temporaryPassword: tempPassword
      });

      const mailOptions = {
        from: `"Uniproject-Admin" <${process.env.EMAIL_USER}>`,
        to: email,
        subject: emailTemplate.subject,
        text: emailTemplate.text,
        html: emailTemplate.html
      };

      await transporter.sendMail(mailOptions);

      res.json({ message: 'Password reset email sent successfully' });
  } catch (error) {
      console.error('Password reset error:', error);
      res.status(500).json({ message: 'Server error' });
  }
});



/////Dashboard section
  
// Route for fetching active projects count
app.get('/api/active-projects-count', async (req, res) => {
  try {
    const { unit } = req.query; // Get the unit from query parameters

    // Count unique project titles where the unit matches the supervisor's unit
    const activeProjects = await Milestone.aggregate([
      { $match: { unit: unit } },  // Match the unit
      { $group: { _id: "$projectTitle" } } // Group by unique project titles
    ]);

    const activeProjectsCount = activeProjects.length;  // Count the number of unique project titles

    res.json({ activeProjectsCount });
  } catch (error) {
    console.error('Error fetching active project count:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Route for fetching pending reviews count
app.get('/api/pending-projects-count', async (req, res) => {
  try {
    const { unit } = req.query; // Get the unit from query parameters

    // Count unique project titles where reviewStatus is false and the unit matches the supervisor's unit
    const pendingProjects = await Milestone.aggregate([
      { $match: { reviewStatus: false, unit: unit } },  // Match pending projects with the same unit and reviewStatus: false
      { $group: { _id: "$projectTitle" } } // Group by unique project titles
    ]);

    const pendingProjectsCount = pendingProjects.length;  // Count the number of unique project titles

    res.json({ pendingProjectsCount });
  } catch (error) {
    console.error('Error fetching pending projects count:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Route for fetching recent submissions
app.get('/api/recent-submissions', async (req, res) => {
  try {
    const { unit } = req.query; // Get the unit from query parameters

    // Fetch recent submissions where reviewStatus is false and the unit matches
    const recentSubmissions = await Milestone.aggregate([
      { $match: { reviewStatus: false, unit: unit } },  // Match reviewStatus and unit
      { $group: { _id: "$projectTitle", submission: { $first: "$$ROOT" } } }, // Group by unique project titles
      { $sort: { "submission.submittedAt": -1 } },  // Sort by the most recent submissions
      { $limit: 4 } // Limit to 4 results
    ]);

    // Populate the student field in the grouped results
    const populatedSubmissions = await Milestone.populate(recentSubmissions.map(item => item.submission), {
      path: 'student',
      select: 'name admissionNumber'
    });

    res.json(populatedSubmissions); // Return the populated submissions
  } catch (error) {
    console.error('Error fetching recent submissions:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Fetch all milestone submissions for a specific supervisor's unit
app.get('/api/all-submissions', authenticateToken, async (req, res) => {
  try {
    // Get the supervisor's unit from query parameters (sent from the frontend)
    const { unit } = req.query; 

    if (!unit) {
      return res.status(400).json({ message: 'Supervisor unit is required' });
    }

    // Fetch submissions where the student's unit matches the supervisor's unit and reviewStatus is false
    const allSubmissions = await Milestone.find({ reviewStatus: false, unit: unit })
      .populate({
        path: 'student',
        select: 'name admissionNumber unit'
      })
      .sort({ submittedAt: -1 });

    // Filter out submissions where no student was matched
    const filteredSubmissions = allSubmissions.filter(submission => submission.student != null);

    res.json(filteredSubmissions);
  } catch (error) {
    console.error('Error fetching all submissions:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

//route to fetch document URL
app.get('/api/get-document/:submissionId', authenticateToken, async (req, res) => {
  try {
      const { submissionId } = req.params;
      const submission = await Milestone.findById(submissionId);

      if (!submission || !submission.documentUrl) {
          return res.status(404).json({ message: 'Document not found' });
      }

       // Transform URL to only show the document without toolbar features
       const cleanUrl = `${submission.documentUrl}.pdf#view=fitH`;
       
      res.json({ documentUrl: submission.documentUrl });
  } catch (error) {
      console.error('Error fetching document:', error);
      res.status(500).json({ message: 'Server error' });
  }
});

//route for fetching specific submissions
app.get('/api/all-submissions/:id', async (req, res) => {
  try {
    const submission = await Milestone.findById(req.params.id).populate('student');
    if (!submission) {
      return res.status(404).json({ message: 'Submission not found' });
    }
    res.json(submission);
  } catch (error) {
    console.error('Error fetching submission:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'An unexpected error occurred', error: err.message });
});

//route for fetching previous feedbacks
app.get('/api/previous-feedback/:studentId', async (req, res) => {
  try {
    const studentId = req.params.studentId;

    // Fetch the latest review by reviewDate
    const latestFeedback = await ReviewedProject.findOne({ student: studentId })
      .sort({ reviewDate: -1 })
      .select('feedback reviewDate');  // Only get feedback and reviewDate

    if (!latestFeedback) {
      return res.status(404).json({ message: 'No feedback found for this student.' });
    }

    res.json(latestFeedback);
  } catch (error) {
    console.error('Error fetching previous feedback:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Route to save or update a reviewed project
app.post('/api/save-reviewed-project', authenticateToken, async (req, res) => {
  try {
      const { 
          submissionId, 
          supervisorId, 
          feedback, 
          status,
          milestoneNumber,
          projectTitle,
          studentId,
          unit
      } = req.body;

      // Find the specific milestone submission
      const submission = await Milestone.findById(submissionId);
      if (!submission) {
          return res.status(404).json({ message: 'Submission not found' });
      }

      // Check if there's an existing review for this specific submission
      let reviewedProject = await ReviewedProject.findOne({ 
          submissionId: submissionId,
          milestoneNumber: milestoneNumber,
          student: studentId
      });

      if (reviewedProject) {
          // Update existing review
          reviewedProject.feedback = feedback;
          reviewedProject.status = status;
          reviewedProject.reviewDate = Date.now();
          reviewedProject.reviewStatus = true;
          reviewedProject.supervisor = supervisorId;
      } else {
          // Create new review
          reviewedProject = new ReviewedProject({
              submissionId,
              student: studentId,
              supervisor: supervisorId,
              projectTitle,
              milestoneNumber,
              feedback,
              status,
              reviewDate: Date.now(),
              reviewStatus: true,
              unit
          });
      }

      // Save the review
      await reviewedProject.save();

      // Update only the specific milestone submission's status
      submission.status = status;
      submission.reviewStatus = true;
      await submission.save();

      // Delete the file from Cloudinary if it exists
      if (submission.documentPublicId) {
          try {
              await cloudinary.uploader.destroy(submission.documentPublicId);
              console.log(`Deleted file with public ID: ${submission.documentPublicId} from Cloudinary`);
          } catch (cloudinaryError) {
              console.error('Error deleting file from Cloudinary:', cloudinaryError);
              // Continue execution even if Cloudinary deletion fails
          }
      }

      // Send email notification
      const student = await Student.findById(studentId);
      if (student && student.email) {
          const emailTemplate = loadEmailTemplate('project-feedback', {
            studentName: student.name,
            projectTitle,
            milestone: milestoneNumber,
            status,
            feedback
          });

          const mailOptions = {
            from: `"Uniproject" <${process.env.EMAIL_USER}>`,
            to: student.email,
            subject: emailTemplate.subject,
            text: emailTemplate.text,
            html: emailTemplate.html
          };

          transporter.sendMail(mailOptions)
              .catch(error => console.error('Error sending feedback email:', error));
      }

      res.status(200).json({ message: 'Feedback saved and email sent to student.' });
  } catch (error) {
      console.error('Error saving feedback:', error);
      res.status(500).json({ message: 'Server error' });
  }
});






// Route to fetch student project data with milestones
app.get('/api/student-projects', async (req, res) => {
  try {
    const { unit } = req.query; // Get the unit from query parameters

    // Step 1: Find all unique project titles and the latest milestone number from the Milestone schema where the unit matches
    const projects = await Milestone.aggregate([
      { $match: { unit: unit } },  // Match milestones with the same unit
      { 
        $group: { 
          _id: "$projectTitle",  // Group by project title to ensure uniqueness
          student: { $first: "$student" },  // Get the student for each unique project
          latestMilestone: { $max: "$milestoneNumber" }  // Get the latest milestone number
        }
      }
    ]);

    // Step 2: Populate the student field with the student's name
    const projectDetails = await Promise.all(projects.map(async (project) => {
      const student = await Student.findById(project.student, 'name');  // Fetch the student's name

      return {
        projectTitle: project._id,
        student: student,  // The student's name
        latestMilestone: project.latestMilestone  // Latest milestone number from Milestone schema
      };
    }));

    res.json(projectDetails); // Return the project details with the latest milestone progress
  } catch (error) {
    console.error('Error fetching student projects:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

app.get('/api/student-projects', async (req, res) => {
  try {
    const { unit } = req.query; // Get the unit from query parameters

    // Step 1: Find all unique project titles and the latest milestone number from the Milestone schema where the unit matches
    const projects = await Milestone.aggregate([
      { $match: { unit: unit } },  // Match milestones with the same unit
      { 
        $group: { 
          _id: "$projectTitle",  // Group by project title to ensure uniqueness
          student: { $first: "$student" },  // Get the student for each unique project
          latestMilestone: { $max: "$milestoneNumber" }  // Get the latest milestone number
        }
      }
    ]);

    // Step 2: Populate the student field with the student's name
    const students = await Student.find({ unit: unit });
    const projectDetails = await Promise.all(students.map(async (student) => {
      const project = await Milestone.findOne({ student: student._id })
        .sort({ milestoneNumber: -1 });

      return {
        projectTitle: project ? project.projectTitle : '',
        student: student,  // The student's name
        latestMilestone: project ? project.milestoneNumber : 0  // Latest milestone number from Milestone schema
      };
    }));

    res.json(projectDetails); // Return the project details with the latest milestone progress
  } catch (error) {
    console.error('Error fetching student projects:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

app.get('/api/milestone-deadlines/:id', async (req, res) => {
  try {
      const { id } = req.params;
      
      // Validate the ID format
      if (!id.match(/^[0-9a-fA-F]{24}$/)) {
          return res.status(400).json({ message: 'Invalid milestone ID format' });
      }

      const milestone = await MilestoneDeadline.findById(id);
      
      if (!milestone) {
          console.log('No milestone found with ID:', id);
          return res.status(404).json({ message: 'Milestone not found' });
      }

      // Send the full milestone object
      res.json(milestone);

  } catch (error) {
      console.error('Error fetching milestone:', error);
      res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update the client-side code in supervisor-script.js
function openEditModal(milestoneId) {
  const loadingOverlay = document.getElementById('loading-overlay');
  loadingOverlay.classList.remove('hidden');
  const modal = document.getElementById('edit-milestone-modal');
  
  console.log('Attempting to fetch milestone with ID:', milestoneId); // Debug log

  fetch(`${URL}/api/milestone-deadlines/${milestoneId}`, {
      method: 'GET',
      headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
      }
  })
  .then(async response => {
      if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
      }
      return response.json();
  })
  .then(milestone => {
      console.log('Received milestone data:', milestone); // Debug log

      if (!milestone) {
          throw new Error('No milestone data received');
      }

      // Store the current milestone ID being edited
      currentEditId = milestoneId;

      // Populate the modal form fields
      document.getElementById('modal-milestone-select').value = milestone.milestone || '';
      
      // Format dates properly - handle potential null/undefined values
      if (milestone.startDate) {
          document.getElementById('modal-start-date').value = new Date(milestone.startDate).toISOString().split('T')[0];
      }
      
      if (milestone.deadlineDate) {
          document.getElementById('modal-deadline-date').value = new Date(milestone.deadlineDate).toISOString().split('T')[0];
      }
      
      document.getElementById('modal-office-hours').value = milestone.officeHours || '';

      // Show the modal
      modal.classList.remove('hidden');
  })
  .catch(error => {
      console.error('Error fetching milestone data:', error);
      alert(`Failed to load milestone data: ${error.message}`);
  })
  .finally(() => {
      loadingOverlay.classList.add('hidden');
  });
}

// Update how the edit button is created in fetchMilestoneDeadlines function
function fetchMilestoneDeadlines() {
  const supervisorUnit = localStorage.getItem('supervisorUnit');

  if (!supervisorUnit) {
      console.error('Supervisor unit not found in local storage.');
      return;
  }

  fetch(`${URL}/api/milestone-deadlines?unit=${supervisorUnit}`, {
      headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
  })
  .then(response => response.json())
  .then(milestones => {
      const tableBody = document.getElementById('milestones-table-body');
      tableBody.innerHTML = '';

      milestones.forEach(milestone => {
          const row = document.createElement('tr');
          row.innerHTML = `
              <td class="border px-4 py-2">${milestone.milestone}</td>
              <td class="border px-4 py-2">${new Date(milestone.startDate).toLocaleDateString()}</td>
              <td class="border px-4 py-2">${new Date(milestone.deadlineDate).toLocaleDateString()}</td>
              <td class="border px-4 py-2">${milestone.officeHours}</td>
              <td class="border px-4 py-2">
                  <button class="bg-yellow-500 text-white px-2 py-1 rounded text-sm hover:bg-yellow-600 edit-btn" 
                          data-id="${milestone._id}">
                      Edit
                  </button>
                  <button class="bg-red-500 text-white px-2 py-1 rounded text-sm hover:bg-red-600 delete-btn" 
                          data-id="${milestone._id}">
                      Delete
                  </button>
              </td>
          `;
          tableBody.appendChild(row);
      });

      //  event listeners to new buttons
      document.querySelectorAll('.edit-btn').forEach(button => {
          button.addEventListener('click', function() {
              const milestoneId = this.getAttribute('data-id');
              openEditModal(milestoneId);
          });
      });

      document.querySelectorAll('.delete-btn').forEach(button => {
          button.addEventListener('click', function() {
              const milestoneId = this.getAttribute('data-id');
              deleteMilestone(milestoneId);
          });
      });
  })
  .catch(error => console.error('Error fetching milestone deadlines:', error));
}


///Milestone Management Section

// Get all milestone definitions for a unit
app.get('/api/milestone-management', authenticateToken, async (req, res) => {
  try {
    const { unit } = req.query;
    
    if (!unit) {
      return res.status(400).json({ message: 'Unit parameter is required' });
    }

    const milestones = await MilestoneManagement.find({ unit })
      .sort('milestoneNumber')
      .lean();

    res.json(milestones); // Send the array directly
  } catch (error) {
    console.error('Error fetching milestones:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

app.post('/api/milestone-management', authenticateToken, async (req, res) => {
  try {
    const { milestoneNumber, milestoneName, description, unit } = req.body;

    // Validate required fields
    if (!milestoneNumber || !milestoneName || !description || !unit) {
      return res.status(400).json({ 
        message: 'Missing required fields. Please provide milestoneNumber, milestoneName, description, and unit.' 
      });
    }

    // Validate milestone number range
    if (milestoneNumber < 1 || milestoneNumber > 5) {
      return res.status(400).json({ 
        message: 'Milestone number must be between 1 and 5' 
      });
    }

    // Check for existing milestone with same number in the same unit
    const existingMilestone = await MilestoneManagement.findOne({
      unit,
      milestoneNumber: parseInt(milestoneNumber)
    });

    if (existingMilestone) {
      return res.status(409).json({ 
        message: `Milestone ${milestoneNumber} already exists for this unit` 
      });
    }

    const milestone = new MilestoneManagement({
      milestoneNumber: parseInt(milestoneNumber),
      milestoneName,
      description,
      unit
    });

    const savedMilestone = await milestone.save();
    res.status(201).json(savedMilestone);
  } catch (error) {
    console.error('Error creating milestone:', error);
    res.status(500).json({ 
      message: 'Failed to create milestone',
      error: error.message 
    });
  }
});

// Update existing milestone
app.put('/api/milestone-management/:id', authenticateToken, async (req, res) => {
  try {
    const { milestoneNumber, milestoneName, description } = req.body;
    
    // Check if another milestone with the same number exists (excluding current one)
    const existingMilestone = await MilestoneManagement.findOne({
      unit: req.body.unit,
      milestoneNumber,
      _id: { $ne: req.params.id }  // Exclude the current milestone being edited
    });

    if (existingMilestone) {
      return res.status(400).json({
        message: `Another milestone with number ${milestoneNumber} already exists`
      });
    }

    const updatedMilestone = await MilestoneManagement.findByIdAndUpdate(
      req.params.id,
      {
        milestoneNumber,
        milestoneName,
        description,
        unit: req.body.unit
      },
      { new: true }
    );

    if (!updatedMilestone) {
      return res.status(404).json({ message: 'Milestone not found' });
    }

    res.json({
      message: 'Milestone updated successfully',
      milestone: updatedMilestone
    });
  } catch (error) {
    console.error('Error updating milestone:', error);
    res.status(500).json({ 
      message: 'Failed to update milestone',
      error: error.message 
    });
  }
});

// Delete milestone
app.delete('/api/milestone-management/:id', authenticateToken, async (req, res) => {
  try {
      const deletedMilestone = await MilestoneManagement.findByIdAndDelete(req.params.id);
      
      if (!deletedMilestone) {
          return res.status(404).json({ message: 'Milestone not found' });
      }

      res.json({
          message: 'Milestone deleted successfully',
          milestone: deletedMilestone
      });
  } catch (error) {
      console.error('Error deleting milestone:', error);
      res.status(500).json({ 
          message: 'Failed to delete milestone',
          error: error.message 
      });
  }
});

// Get a specific milestone by ID
app.get('/api/milestone-management/:id', authenticateToken, async (req, res) => {
  try {
      const milestone = await MilestoneManagement.findById(req.params.id);
      
      if (!milestone) {
          return res.status(404).json({ message: 'Milestone not found' });
      }

      res.json(milestone);
  } catch (error) {
      console.error('Error fetching milestone:', error);
      res.status(500).json({ 
          message: 'Failed to fetch milestone',
          error: error.message 
      });
  }
});

//Milestone Deadline
// Route to add a new milestone deadline
app.post('/api/milestone-deadlines', async (req, res) => {
  try {
    const { milestone, startDate, deadlineDate, officeHours, supervisorId, unit } = req.body;

    // Create a new milestone deadline
    const newMilestoneDeadline = new MilestoneDeadline({
      milestone,
      startDate,
      deadlineDate,
      officeHours,
      supervisorId,
      unit
    });

    await newMilestoneDeadline.save();
    res.status(201).json({ message: 'Milestone deadline added successfully', milestoneDeadline: newMilestoneDeadline });
  } catch (error) {
    console.error('Error saving milestone deadline:', error);
    res.status(500).json({ message: 'Server error' });
  }
});


// Route to fetch all milestone deadlines
app.get('/api/milestone-deadlines', async (req, res) => {
  try {
    const unit = req.query.unit; 
    const milestones = await MilestoneDeadline.find({ unit }).sort({ startDate: 1 });
    res.json(milestones);
  } catch (error) {
    console.error('Error fetching milestone deadlines:', error);
    res.status(500).json({ message: 'Server error' });
  }
});




// Route to delete a milestone deadline by ID
app.delete('/api/milestone-deadlines/:id', async (req, res) => {
  try {
    const result = await MilestoneDeadline.findByIdAndDelete(req.params.id);
    if (!result) {
      return res.status(404).json({ message: 'Milestone deadline not found' });
    }
    res.json({ message: 'Milestone deadline deleted successfully', deletedMilestone: result });
  } catch (error) {
    console.error('Error deleting milestone deadline:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Route to update a milestone by ID
app.put('/api/milestone-deadlines/:id', async (req, res) => {
  try {
      const { id } = req.params;
      const { milestone, startDate, deadlineDate, officeHours, supervisorId } = req.body;
      
      // Find the milestone by ID and verify that it belongs to the supervisor
      const milestoneToUpdate = await MilestoneDeadline.findOne({ _id: id, supervisorId });
      if (!milestoneToUpdate) {
          return res.status(404).json({ message: 'Milestone not found or unauthorized' });
      }

      milestoneToUpdate.milestone = milestone;
      milestoneToUpdate.startDate = startDate;
      milestoneToUpdate.deadlineDate = deadlineDate;
      milestoneToUpdate.officeHours = officeHours;

      await milestoneToUpdate.save();
      res.json({ message: 'Milestone updated successfully', milestoneToUpdate });
  } catch (error) {
      console.error('Error updating milestone:', error);
      res.status(500).json({ message: 'Server error' });
  }
});




/// Report section
// Fetch approved students per milestone for a specific supervisor's unit
app.get('/api/milestones-approved-count', authenticateToken, async (req, res) => {
  try {
    const { unit } = req.query; // Get the supervisor's unit from query parameters

    const approvedCounts = await ReviewedProject.aggregate([
      { $match: { status: 'approved', unit: unit } }, // Match approved projects from the supervisor's unit
      { $group: { _id: '$milestoneNumber', count: { $sum: 1 } } } // Group by milestoneNumber and count occurrences
    ]);

    res.json(approvedCounts); // Return the result
  } catch (error) {
    console.error('Error fetching approved counts:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

//Downloading the milestones
// Route to generate and download Excel file for approved students in a specific milestone

app.get('/api/download-approved-students', authenticateToken, async (req, res) => {
  try {
    const { milestoneNumber, unit } = req.query;

    // Fetch approved students for the given milestone and unit
    const approvedStudents = await ReviewedProject.find({ 
      milestoneNumber: parseInt(milestoneNumber), 
      status: 'approved',
      unit: unit 
    }).populate('student', 'name admissionNumber unit')
      .sort({ reviewDate: -1 }); // Sort by most recently approved

    if (!approvedStudents.length) {
      return res.status(404).json({ 
        message: `No approved students found for Milestone ${milestoneNumber}` 
      });
    }

    // Create a new Excel workbook and sheet
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet(`Milestone ${milestoneNumber} Approved Students`);

    // Define columns with specific widths and styling
    worksheet.columns = [
      { header: 'Name', key: 'name', width: 25 },
      { header: 'Admission Number', key: 'admissionNumber', width: 20 },
      { header: 'Project Title', key: 'projectTitle', width: 35 },
      { header: 'Unit', key: 'unit', width: 15 },
      { header: 'Approval Date', key: 'approvalDate', width: 20 }
    ];

    // Style the header row
    const headerRow = worksheet.getRow(1);
    headerRow.font = { 
      bold: true,
      size: 12,
      color: { argb: '000000' }
    };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE0E0E0' }
    };
    headerRow.alignment = {
      vertical: 'middle',
      horizontal: 'center'
    };

    // Add data rows and apply styling
    approvedStudents.forEach((student, index) => {
      const row = worksheet.addRow({
        name: student.student?.name || 'N/A',
        admissionNumber: student.student?.admissionNumber || 'N/A',
        projectTitle: student.projectTitle || 'N/A',
        unit: student.student?.unit || 'N/A',
        approvalDate: new Date(student.reviewDate).toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric'
        })
      });

      // Alternate row colors for better readability
      if (index % 2 === 0) {
        row.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFFFFF' }
        };
      } else {
        row.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FAFAFA' }
        };
      }

      // Center align all cells in the row
      row.alignment = {
        vertical: 'middle',
        horizontal: 'left'
      };
    });

    // Add borders to all cells
    worksheet.eachRow((row, rowNumber) => {
      row.eachCell((cell) => {
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFD3D3D3' } },
          left: { style: 'thin', color: { argb: 'FFD3D3D3' } },
          bottom: { style: 'thin', color: { argb: 'FFD3D3D3' } },
          right: { style: 'thin', color: { argb: 'FFD3D3D3' } }
        };
      });
    });

    // Add thick borders to header row
    headerRow.eachCell((cell) => {
      cell.border = {
        top: { style: 'medium', color: { argb: 'FF808080' } },
        left: { style: 'medium', color: { argb: 'FF808080' } },
        bottom: { style: 'medium', color: { argb: 'FF808080' } },
        right: { style: 'medium', color: { argb: 'FF808080' } }
      };
    });

    // Add auto-filter
    worksheet.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: 1, column: 5 }
    };

    // Add a title above the table
    worksheet.spliceRows(1, 0, []);
    const titleRow = worksheet.getRow(1);
    titleRow.getCell(1).value = `Approved Students - Milestone ${milestoneNumber}`;
    titleRow.getCell(1).font = {
      bold: true,
      size: 14,
      color: { argb: '000000' }
    };
    worksheet.mergeCells('A1:D1');
    titleRow.height = 30;
    titleRow.alignment = {
      vertical: 'middle',
      horizontal: 'center'
    };

    // Add summary at the bottom
    const totalRow = worksheet.addRow(['Total Approved Students:', approvedStudents.length, '', '', '']);
    totalRow.font = { bold: true };
    totalRow.getCell(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE0E0E0' }
    };

    // Write to buffer and send response
    const buffer = await workbook.xlsx.writeBuffer();
    
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=milestone${milestoneNumber}_approved_students.xlsx`);
    res.send(buffer);

  } catch (error) {
    console.error('Error generating Excel file:', error);
    res.status(500).json({ 
      message: 'Error generating report', 
      error: error.message 
    });
  }
});

// Route to generate and download Excel file for not approved students
app.get('/api/download-not-approved-students', authenticateToken, async (req, res) => {
  try {
    const { milestoneNumber, unit } = req.query;

    // First, get all students in the specified unit
    const allStudents = await Student.find({ unit });

    // Get IDs of students who have approved submissions for this milestone
    const approvedSubmissions = await ReviewedProject.find({
      milestoneNumber: parseInt(milestoneNumber),
      status: 'approved',
      unit: unit
    }).select('student');

    const approvedStudentIds = approvedSubmissions.map(submission => submission.student.toString());

    // Filter out students who have approved submissions
    const notApprovedStudents = allStudents.filter(student => 
      !approvedStudentIds.includes(student._id.toString())
    );

    if (!notApprovedStudents.length) {
      return res.status(404).json({ 
        message: `All students have completed Milestone ${milestoneNumber}` 
      });
    }

    // Create a new Excel workbook and sheet
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet(`Milestone ${milestoneNumber} Not Approved Students`);

    // Add headers with specific styling
    worksheet.columns = [
      { header: 'Name', key: 'name', width: 25 },
      { header: 'Admission Number', key: 'admissionNumber', width: 20 },
      { header: 'Unit', key: 'unit', width: 15 },
      { header: 'Current Status', key: 'status', width: 20 }
    ];

     // Add a title above the table
     worksheet.spliceRows(1, 0, []);
     const titleRow = worksheet.getRow(1);
     titleRow.getCell(1).value = `Not Approved Students - Milestone ${milestoneNumber}`;
     titleRow.getCell(1).font = {
       bold: true,
       size: 14,
       color: { argb: '000000' }
     };
     worksheet.mergeCells('A1:D1');
     titleRow.height = 30;
     titleRow.alignment = {
       vertical: 'middle',
       horizontal: 'center'
     };

    // Style the header row
    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE0E0E0' }
    };

    // For each student, check their latest submission status
    for (const student of notApprovedStudents) {
      // Check if student has any submission for this milestone
      const latestSubmission = await Milestone.findOne({
        student: student._id,
        milestoneNumber: parseInt(milestoneNumber)
      }).sort({ submittedAt: -1 });

      // Determine student's status
      let status;
      if (!latestSubmission) {
        status = 'Not Yet Submitted';
      } else if (!latestSubmission.reviewStatus) {
        status = 'Pending Review';
      } else {
        const reviewedSubmission = await ReviewedProject.findOne({
          student: student._id,
          milestoneNumber: parseInt(milestoneNumber)
        }).sort({ reviewDate: -1 });
        status = reviewedSubmission ? reviewedSubmission.status : 'Status Unknown';
      }

      // Add row for student
      worksheet.addRow({
        name: student.name,
        admissionNumber: student.admissionNumber,
        unit: student.unit,
        status: status
      });
    }

    // Style the data rows
    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber > 1) { // Skip header row
        row.eachCell((cell) => {
          cell.border = {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' }
          };
        });
      }
    });

    // Auto-filter for all columns
    worksheet.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: 1, column: 4 }
    };

    // Write to buffer and send response
    const buffer = await workbook.xlsx.writeBuffer();
    
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=milestone${milestoneNumber}_not_approved_students.xlsx`);
    res.send(buffer);

  } catch (error) {
    console.error('Error generating Excel file:', error);
    res.status(500).json({ 
      message: 'Error generating report', 
      error: error.message 
    });
  }
});


// Route to change supervisor password
app.put('/api/supervisors/change-password', authenticateToken, async (req, res) => {
  try {
      const { password } = req.body;
      
      // Hash the new password
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      // Update the supervisor's password in the database
      await Supervisor.findByIdAndUpdate(req.supervisor.id, { password: hashedPassword });

      res.status(200).json({ message: 'Password updated successfully' });
  } catch (error) {
      console.error('Error updating password:', error);
      res.status(500).json({ message: 'Server error' });
  }
});


// Route to generate and download Excel file for not approved students
app.get('/api/download-not-approved-students', authenticateToken, async (req, res) => {
  try {
    const { milestoneNumber, unit } = req.query;

    // Fetch not approved students for the given milestone
    const notApprovedStudents = await Milestone.find({
      milestoneNumber: parseInt(milestoneNumber),
      status: { $ne: 'approved' },
      unit: unit
    }).populate('student', 'name admissionNumber unit projectTitle');

    if (!notApprovedStudents.length) {
      return res.status(404).json({ message: 'No not approved students found for this milestone' });
    }

    // Create a new Excel workbook and sheet
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet(`Milestone ${milestoneNumber} Not Approved Students`);

    // Add headers
    worksheet.columns = [
      { header: 'Name', key: 'name', width: 25 },
      { header: 'Admission Number', key: 'admissionNumber', width: 20 },
      { header: 'Project Title', key: 'projectTitle', width: 30 },
      { header: 'Unit', key: 'unit', width: 15 }
    ];

    // Add rows for each not approved student
    notApprovedStudents.forEach(student => {
      worksheet.addRow({
        name: student.student.name,
        admissionNumber: student.student.admissionNumber,
        projectTitle: student.projectTitle,
        unit: student.unit
      });
    });

    // Send Excel file as a response
    const buffer = await workbook.xlsx.writeBuffer();
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=milestone${milestoneNumber}_not_approved_students.xlsx`);
    res.send(buffer);
  } catch (error) {
    console.error('Error generating Excel file:', error);
    res.status(500).json({ message: 'Server error' });
  }
});










////////////////////////////////////////////////////////////ADMIN SECTION///////////////////////////////////////////////////////

// Route to fetch total students
app.get('/api/total-students', async (req, res) => {
  try {
      const totalStudents = await Student.countDocuments();
      res.json({ totalStudents });
  } catch (error) {
      console.error('Error fetching total students:', error);
      res.status(500).json({ message: 'Server error' });
  }
});


// Route to fetch the count of unique project titles (counting repeated titles only once)
app.get('/api/unique-projects', async (req, res) => {
  try {
      // Use the distinct method to fetch unique project titles
      const uniqueProjectTitles = await Milestone.distinct('projectTitle');
      res.json({ uniqueProjectsCount: uniqueProjectTitles.length });
  } catch (error) {
      console.error('Error fetching unique projects:', error);
      res.status(500).json({ message: 'Server error' });
  }
});



// Route to fetch the number of projects that reached milestone 5
app.get('/api/completed-projects', async (req, res) => {
  try {
      const completedProjectsCount = await Milestone.countDocuments({ milestoneNumber: 5 });
      res.json({ completedProjectsCount });
  } catch (error) {
      console.error('Error fetching completed projects:', error);
      res.status(500).json({ message: 'Server error' });
  }
});

// Route to fetch total supervisors
app.get('/api/total-supervisors', async (req, res) => {
  try {
      const totalSupervisors = await Supervisor.countDocuments();
      res.json({ totalSupervisors });
  } catch (error) {
      console.error('Error fetching total supervisors:', error);
      res.status(500).json({ message: 'Server error' });
  }
});



// Create the transporter object
let transporter;

// Function to create and verify the transporter
async function createTransporter() {
  try {
    transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: process.env.EMAIL_PORT,
      secure: process.env.EMAIL_SECURE === 'true', // true for 465, false for other ports
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });

    // Verify the transporter
    await transporter.verify();
    console.log('SMTP connection established successfully');
  } catch (error) {
    console.error('Error creating email transporter:', error);
  }
}

// Call the function to create the transporter
createTransporter();



//  student registration route
app.post('/api/students', async (req, res) => {
  try {
    let { admissionNumber, name, email, unit } = req.body;
    let password = 'student'; // Default password

    // Check if student already exists
    const existingStudent = await Student.findOne({ admissionNumber });
    if (existingStudent) {
      return res.status(400).json({ message: 'Student with this admission number already exists' });
    }

    // Hash the password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create new student
    const newStudent = new Student({
      admissionNumber,
      password: hashedPassword,
      name,
      email,
      unit
    });

    await newStudent.save();

    // Generate JWT token for the new student
    const token = jwt.sign({ id: newStudent._id, role: 'student' }, process.env.JWT_SECRET);

    // Send email to the new student
    const emailTemplate = loadEmailTemplate('registration', {
      name,
      admissionNumber,
      password
    });

    const mailOptions = {
      from: `"Uniproject-Admin" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: emailTemplate.subject,
      text: emailTemplate.text,
      html: emailTemplate.html
    };

    await transporter.sendMail(mailOptions);

    // Send response with token and student details
    return res.status(201).json({ 
      message: `Student ${name} registered successfully`,
      token,
      name: newStudent.name,
      email: newStudent.email,
      unit: newStudent.unit
    });

    console.log(`Success: Student ${name} with Admission No: ${admissionNumber} has been registered.`);
    return res.status(201).json({ message: `Student ${name} registered successfully. ${transporter ? '' : 'Email notification could not be sent.'}` });
  } catch (error) {
    console.error('Student registration failed:', error.message);
    return res.status(500).json({ error: 'Student registration failed. Please try again.' });
  }
});


// Get all students
app.get('/api/students', async (req, res) => {
  try {
    const students = await Student.find();
    res.json(students);
  } catch (error) {
    console.error('Error fetching students:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete a student
app.delete('/api/students/:id', async (req, res) => {
  try {
    const result = await Student.findByIdAndDelete(req.params.id);
    if (!result) {
      return res.status(404).json({ message: 'Student not found' });
    }
    res.json({ message: 'Student deleted successfully', deletedStudent: result });
  } catch (error) {
    console.error('Error deleting student:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

//Edit student details
app.put('/api/students/:id', async (req, res) => {
  try {
    const { admissionNumber, name, email, password, unit } = req.body;
    const updatedStudent = await Student.findByIdAndUpdate(
      req.params.id, 
      { admissionNumber, name, email, password, unit },
      { new: true, runValidators: true }
    );
    if (!updatedStudent) {
      return res.status(404).json({ message: 'Student not found' });
    }
    res.json({ message: 'Student updated successfully', updatedStudent });
  } catch (error) {
    console.error('Error updating student:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get all supervisors
app.get('/api/supervisors', async (req, res) => {
  try {
    const supervisors = await Supervisor.find({}, '-password');
    res.json(supervisors);
  } catch (error) {
    console.error('Error fetching supervisors:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Add a new supervisor
app.post('/api/supervisors', async (req, res) => {
  try {
    const { name, email, department } = req.body;

    const password = "supervisor";

    // Check if supervisor already exists
    const existingSupervisor = await Supervisor.findOne({ email });
    if (existingSupervisor) {
      return res.status(400).json({ message: 'Supervisor with this email already exists' });
    }

    // Hash the password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create new supervisor
    const newSupervisor = new Supervisor({
      name,
      email,
      password: hashedPassword,
      department
    });

    await newSupervisor.save();

    // Prepare the email
    const emailTemplate = loadEmailTemplate('supervisor-registration', {
      name,
      email,
      password: "supervisor"
    });

    const mailOptions = {
      from: `"Uniproject-Admin" <${process.env.EMAIL_USER}>`, // Admin email
      to: email, // Supervisor's email
      subject: emailTemplate.subject,
      text: emailTemplate.text,
      html: emailTemplate.html
    };

    await transporter.sendMail(mailOptions);

    res.status(201).json({ message: 'Supervisor registered successfully', supervisor: newSupervisor });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update a supervisor
app.put('/api/supervisors/:id', async (req, res) => {
  try {
    const { name, email, unit } = req.body;
    const updatedSupervisor = await Supervisor.findByIdAndUpdate(
      req.params.id, 
      { name, email, unit },
      { new: true, runValidators: true, select: '-password' }
    );
    if (!updatedSupervisor) {
      return res.status(404).json({ message: 'Supervisor not found' });
    }
    res.json({ message: 'Supervisor updated successfully', updatedSupervisor });
  } catch (error) {
    console.error('Error updating supervisor:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Delete a supervisor
app.delete('/api/supervisors/:id', async (req, res) => {
    try {
        const supervisorId = req.params.id;
        
        // First, get the supervisor to get their unit
        const supervisor = await Supervisor.findById(supervisorId);
        if (!supervisor) {
            return res.status(404).json({ message: 'Supervisor not found' });
        }

        // Delete associated milestone deadlines
        await MilestoneDeadline.deleteMany({ supervisorId });

        // Delete associated milestone management entries
        await MilestoneManagement.deleteMany({ unit: supervisor.unit });

        // Finally, delete the supervisor
        const deletedSupervisor = await Supervisor.findByIdAndDelete(supervisorId);

        res.json({
            message: 'Supervisor and associated data deleted successfully',
            supervisor: deletedSupervisor
        });
    } catch (error) {
        console.error('Error deleting supervisor:', error);
        res.status(500).json({ 
            message: 'Failed to delete supervisor',
            error: error.message 
        });
    }
});


// Get all units
app.get('/api/units', async (req, res) => {
  try {
    const units = await Unit.find().sort('unitCode');
    res.json(units);
  } catch (error) {
    console.error('Error fetching units:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Add new unit
app.post('/api/units', async (req, res) => {
  try {
    const { unitCode, unitName } = req.body;
    const newUnit = new Unit({ unitCode, unitName });
    await newUnit.save();
    res.status(201).json({ message: 'Unit added successfully', unit: newUnit });
  } catch (error) {
    console.error('Error adding unit:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete unit
app.delete('/api/units/:id', async (req, res) => {
  try {
    const result = await Unit.findByIdAndDelete(req.params.id);
    if (!result) {
      return res.status(404).json({ message: 'Unit not found' });
    }
    res.json({ message: 'Unit deleted successfully' });
  } catch (error) {
    console.error('Error deleting unit:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Route to fetch milestone completion data based on total number of students
app.get('/api/milestone-completion', async (req, res) => {
  try {
      // Fetch total number of students from the Student schema
      const totalStudents = await Student.countDocuments();

      const milestoneCompletionData = [];

      // Loop through milestones 1 to 5
      for (let milestoneNumber = 1; milestoneNumber <= 5; milestoneNumber++) {
          // Fetch approved projects for this milestone from the ReviewedProject schema
          const approvedProjects = await ReviewedProject.aggregate([
              {
                  $match: {
                      milestoneNumber, // Match the current milestone
                      status: "approved" // Fetch only approved projects
                  }
              },
              {
                  $group: {
                      _id: "$projectTitle"  // Group by project title (count unique titles)
                  }
              }
          ]);

          const totalApproved = approvedProjects.length;

          
          milestoneCompletionData.push({
              milestoneNumber,
              totalStudents,
              totalApproved
          });
      }

      // Return the milestone completion data
      res.json(milestoneCompletionData);
  } catch (error) {
      console.error('Error fetching milestone completion data:', error);
      res.status(500).json({ message: 'Server error' });
  }
});

// Route to fetch the number of milestones submitted each day
app.get('/api/milestone-submissions-per-day', async (req, res) => {
  try {
      const milestoneSubmissions = await ReviewedProject.aggregate([
          {
              $group: {
                  _id: {
                      $dateToString: { format: "%Y-%m-%d", date: "$submissionDate" }  // Group by date (YYYY-MM-DD format)
                  },
                  totalSubmissions: { $sum: 1 }  // Count the number of milestones submitted on each date
              }
          },
          { $sort: { "_id": 1 } }  // Sort by date in ascending order
      ]);

      res.json(milestoneSubmissions);
  } catch (error) {
      console.error('Error fetching milestone submissions data:', error);
      res.status(500).json({ message: 'Server error' });
  }
});



// Fetch all reviewed projects
app.get('/api/reviewed-projects', async (req, res) => {
  try {
      // Fetch all projects from the ReviewedProject schema
      const projects = await ReviewedProject.find()
          .populate('student', 'name')  // Populate student name
          .populate('supervisor', 'name'); // Populate supervisor name

      // Send the fetched projects as a JSON response
      res.json(projects);
  } catch (error) {
      console.error('Error fetching projects:', error);
      res.status(500).json({ error: 'An error occurred while fetching projects' });
  }
});

// Fetch the latest milestone number for a specific project title
app.get('/api/milestones/:projectTitle', async (req, res) => {
  const { projectTitle } = req.params;
  try {
      const milestone = await Milestone.findOne({ projectTitle: projectTitle }).sort({ milestoneNumber: -1 }); // Get the latest milestone

      if (!milestone) {
          return res.status(404).json({ error: 'No milestones found for this project' });
      }

      res.json({ milestoneNumber: milestone.milestoneNumber });
  } catch (error) {
      console.error('Error fetching milestone:', error);
      res.status(500).json({ error: 'An error occurred while fetching milestone' });
  }
});




// Delete reviewed project by ID
app.delete('/api/reviewed-projects/:id', async (req, res) => {
  const { id } = req.params;
  try {
      const project = await ReviewedProject.findByIdAndDelete(id);
      if (!project) {
          return res.status(404).json({ error: 'Project not found' });
      }
      res.json({ message: 'Project deleted successfully', projectTitle: project.projectTitle });
  } catch (error) {
      res.status(500).json({ error: 'An error occurred while deleting the project' });
  }
});

// Delete milestones associated with the project title
app.delete('/api/milestones/:projectTitle', async (req, res) => {
  const { projectTitle } = req.params;
  try {
      await Milestone.deleteMany({ projectTitle: projectTitle });
      res.json({ message: 'Associated milestones deleted successfully' });
  } catch (error) {
      res.status(500).json({ error: 'An error occurred while deleting milestones' });
  }
});


///Assignment Section

// Update a supervisor's unit
app.put('/api/supervisors/:id', async (req, res) => {
  const { id } = req.params;
  const { unit } = req.body;

  try {
      const updatedSupervisor = await Supervisor.findByIdAndUpdate(id, { unit: unit }, { new: true });
      if (!updatedSupervisor) {
          return res.status(404).json({ error: 'Supervisor not found' });
      }
      res.json(updatedSupervisor);
  } catch (error) {
      console.error('Error updating supervisor:', error);
      res.status(500).json({ error: 'An error occurred while updating the supervisor' });
  }
});

// Fetch supervisors by unit
app.get('/api/supervisors', async (req, res) => {
  const { unit } = req.query;

  try {
      const supervisors = await Supervisor.find({ unit: unit }).populate('assignedStudents'); // Assuming you have this field
      res.json(supervisors);
  } catch (error) {
      console.error('Error fetching supervisors:', error);
      res.status(500).json({ error: 'An error occurred while fetching supervisors' });
  }
});



// Route to fetch supervisors with assigned units and their corresponding students
app.get('/api/supervisor-assignments', async (req, res) => {
  try {
    // Step 1: Fetch all supervisors with an assigned unit
    const supervisors = await Supervisor.find({ unit: { $exists: true } });

    const supervisorAssignments = [];

    // Step 2: For each supervisor, fetch students assigned to the same unit
    for (const supervisor of supervisors) {
      const students = await Student.find({ unit: supervisor.unit });  // Find students in the same unit

      // Step 3: Only include supervisors with students assigned
      if (students.length > 0) {
        supervisorAssignments.push({
          supervisorName: supervisor.name,
          supervisor: supervisor._id.toString(),
          supervisorUnit: supervisor.unit,
          students: students.map(student => ({
            name: student.name,
            admissionNumber: student.admissionNumber,
            unit: student.unit
          }))
        });
      }
    }
     
   
    res.json(supervisorAssignments);  // Send the supervisor-student assignments as the response
  } catch (error) {
    console.error('Error fetching supervisor assignments:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

app.put('/api/supervisors/:id', async (req, res) => {
  const { id } = req.params;
  const { unit } = req.body;

  try {
      const updatedSupervisor = await Supervisor.findByIdAndUpdate(
          id,
          { unit: unit || 'Not yet set' }, // Default to 'Not yet set'
          { new: true }
      );

      if (!updatedSupervisor) {
          return res.status(404).json({ error: 'Supervisor not found' });
      }

      res.json(updatedSupervisor);
  } catch (error) {
      console.error('Error updating supervisor:', error);
      res.status(500).json({ error: 'An error occurred while updating the supervisor' });
  }
});

// Route to clear all students and projects for a specific unit
app.delete('/api/clear-unit/:unitCode', async (req, res) => {
  const { unitCode } = req.params;

  try {
      // Find all students in the unit
      const students = await Student.find({ unit: unitCode });
      const studentIds = students.map(student => student._id);

      // Delete all milestones for projects from students in this unit
      await Milestone.deleteMany({ student: { $in: studentIds } });

      // Delete all projects associated with these students
      await ReviewedProject.deleteMany({ 'student': { $in: studentIds } });

      // Delete all milestone management entries for this unit
      await MilestoneManagement.deleteMany({ unit: unitCode });

      // Delete all milestone deadlines for this unit
      await MilestoneDeadline.deleteMany({ unit: unitCode });

      // Delete all students in the unit
      await Student.deleteMany({ unit: unitCode });

      // Clear unit assignment from supervisors
      await Supervisor.updateMany(
          { unit: unitCode },
          { $set: { unit: 'Not yet set' } }
      );

      res.json({ 
          message: `Successfully cleared all data for unit ${unitCode}`,
          deletedStudents: students.length
      });
  } catch (error) {
      console.error('Error clearing unit data:', error);
      res.status(500).json({ 
          error: 'An error occurred while clearing unit data',
          details: error.message 
      });
  }
});





// Protected route example
app.get('/dashboard', authenticateToken, (req, res) => {
  res.json({ message: 'Welcome to your dashboard!', studentId: req.student.id });
});

// Health check endpoint for cron jobs and keep the server alive
app.get('/health', (req, res) => {
  res.status(200).json({ 
    status: 'OK',
    timestamp: new Date().toISOString(),
    message: 'Server is running'
  });
});

app.put('/api/supervisors/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, unit } = req.body;

    // Check if another supervisor with the same email exists (excluding current one)
    const existingSupervisor = await Supervisor.findOne({
      email,
      _id: { $ne: id }  // Exclude the current supervisor being edited
    });

    if (existingSupervisor) {
      return res.status(400).json({
        message: `Another supervisor with email ${email} already exists`
      });
    }

    const updatedSupervisor = await Supervisor.findByIdAndUpdate(
      id,
      {
        name,
        email,
        unit
      },
      { new: true }
    );

    if (!updatedSupervisor) {
      return res.status(404).json({ message: 'Supervisor not found' });
    }

    res.json({
      message: 'Supervisor updated successfully',
      supervisor: updatedSupervisor
    });
  } catch (error) {
    console.error('Error updating supervisor:', error);
    res.status(500).json({ 
      message: 'Failed to update supervisor',
      error: error.message 
    });
  }
});

module.exports = app;
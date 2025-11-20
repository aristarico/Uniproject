// Email template functions
const loadEmailTemplate = (templateName, data) => {
    switch (templateName) {
        case 'registration':
            return {
                subject: 'Welcome to UniProject - Student Registration Successful',
                text: `Welcome to UniProject! Your registration has been successful. Here are your login credentials: Admission Number: ${data.admissionNumber}, Password: ${data.password}. Please change your password after your first login for security purposes.`,
                html: `
                    <h2>Welcome to UniProject!</h2>
                    <p>Dear ${data.name},</p>
                    <p>Your registration has been successful. Here are your login credentials:</p>
                    <p><strong>Admission Number:</strong> ${data.admissionNumber}</p>
                    <p><strong>Password:</strong> ${data.password}</p>
                    <p>Please change your password after your first login for security purposes.</p>
                    <p>Best regards,<br>UniProject Team</p>
                `
            };
        case 'supervisor-registration':
            return {
                subject: 'Welcome to UniProject - Supervisor Registration',
                text: `Welcome to UniProject! You have been registered as a supervisor. Here are your login credentials: Email: ${data.email}, Password: ${data.password}. Please change your password after your first login for security purposes.`,
                html: `
                    <h2>Welcome to UniProject!</h2>
                    <p>Dear ${data.name},</p>
                    <p>You have been registered as a supervisor. Here are your login credentials:</p>
                    <p><strong>Email:</strong> ${data.email}</p>
                    <p><strong>Password:</strong> ${data.password}</p>
                    <p>Please change your password after your first login for security purposes.</p>
                    <p>Best regards,<br>UniProject Team</p>
                `
            };
        case 'password-reset':
            return {
                subject: 'UniProject - Password Reset Request',
                text: `You have requested to reset your password. Here is your temporary password: ${data.temporaryPassword}. Please change this password immediately after logging in. If you did not request this password reset, please contact support immediately.`,
                html: `
                    <h2>Password Reset Request</h2>
                    <p>Dear User,</p>
                    <p>You have requested to reset your password. Here is your temporary password:</p>
                    <p><strong>Temporary Password:</strong> ${data.temporaryPassword}</p>
                    <p>Please change this password immediately after logging in.</p>
                    <p>If you did not request this password reset, please contact support immediately.</p>
                    <p>Best regards,<br>UniProject Team</p>
                `
            };
        case 'project-submission':
            return {
                subject: 'New Project Submission',
                text: `You have successfully submitted your project. Student:  Milestone: ${data.milestone}, Submission Date: ${data.submissionDate}. Please wait for your supervisor to review your submission.`,
                html: `
                    <h2>New Project Submission</h2>
                    <p>Dear ${data.studentName},</p>
                    <p>A new project has been submitted for review.</p>
                    <p><strong>Milestone:</strong> ${data.milestone}</p>
                    <p><strong>Submission Date:</strong> ${data.submissionDate}</p>
                    <p>Best regards,<br>UniProject Team</p>
                `
            };
        case 'project-feedback':
            return {
                subject: 'Project Feedback Received',
                text: `Your supervisor has provided feedback on your project submission. Milestone: ${data.milestone}, Status: ${data.status}, Feedback: ${data.feedback}. Please login to the system to view the complete feedback.`,
                html: `
                    <h2>Project Feedback</h2>
                    <p>Dear ${data.studentName},</p>
                    <p>Your supervisor has provided feedback on your project submission.</p>
                    <p><strong>Milestone:</strong> ${data.milestone}</p>
                    <p><strong>Status:</strong> ${data.status}</p>
                    <p><strong>Feedback:</strong> ${data.feedback}</p>
                    <p>Please login to the system to view the complete feedback.</p>
                    <p>Best regards,<br>UniProject Team</p>
                `
            };
        default:
            throw new Error(`Email template '${templateName}' not found`);
    }
};

module.exports = {
    loadEmailTemplate
};

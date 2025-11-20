const URL = 'https://uniproject-backend-ga0b.onrender.com'; //Base URL

document.addEventListener('DOMContentLoaded', () => {
    // Login/Signup Form Handling
    const loginForm = document.getElementById('login-form');
    const signupForm = document.getElementById('signup-form');
    const showSignupLink = document.getElementById('show-signup');
    const showLoginLink = document.getElementById('show-login');
    const loadingOverlay = document.getElementById('loading-overlay');

    loadUnits();

    

    // (login page)
    if (showSignupLink && showLoginLink) {
        // Toggle between login and signup forms
        showSignupLink.addEventListener('click', (e) => {
            e.preventDefault();
            loginForm.classList.add('hidden');
            signupForm.classList.remove('hidden');
        });

        showLoginLink.addEventListener('click', (e) => {
            e.preventDefault();
            signupForm.classList.add('hidden');
            loginForm.classList.remove('hidden');
        });
    }

    // Handle Login
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const admissionNumber = document.getElementById('admission-number').value;
            const password = document.getElementById('password').value;
            const errorMessage = document.getElementById('login-error-message');

            loadingOverlay.classList.remove('hidden');

            try {
                const response = await fetch(`${URL}/api/students/login`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ admissionNumber, password }),
                });

                const data = await response.json();

                if (response.ok) {
                    localStorage.setItem('token', data.token);
                    localStorage.setItem('studentName', data.studentName);
                    localStorage.setItem('studentEmail', data.studentEmail);
                    localStorage.setItem('Unit', data.Unit);

                   
                        window.location.href = 'student-dashboard.html';
                   
                } else {
                    errorMessage.textContent = data.message;
                    errorMessage.style.display = 'block';
                    loadingOverlay.classList.add('hidden');
                }
            } catch (error) {
                errorMessage.textContent = 'An error occurred. Please try again.';
                errorMessage.style.display = 'block';
                loadingOverlay.classList.add('hidden');
            }
        });
    }

    
// Forgot password functionality
const forgotPasswordLink = document.getElementById('forgot-password');
const forgotPasswordModal = document.getElementById('forgot-password-modal');
const forgotPasswordForm = document.getElementById('forgot-password-form');
const closeForgotModal = document.getElementById('close-forgot-modal');
const resetMessage = document.getElementById('reset-message');

// Only initialize forgot password functionality if elements exist
if (forgotPasswordLink && forgotPasswordModal && forgotPasswordForm && closeForgotModal && resetMessage) {
    forgotPasswordLink.addEventListener('click', (e) => {
        e.preventDefault();
        loginForm.style.display = 'none'; // Hide login form
        forgotPasswordModal.style.display = 'flex';
        forgotPasswordModal.classList.remove('hidden');
        forgotPasswordModal.classList.add('login-container');
    });

    closeForgotModal.addEventListener('click', () => {
        loginForm.removeAttribute('style'); // Remove inline style
        forgotPasswordModal.style.display = 'none';
        forgotPasswordModal.classList.add('hidden');
        forgotPasswordModal.classList.remove('login-container');
        resetMessage.classList.add('hidden');
        forgotPasswordForm.reset();
    });

    forgotPasswordForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const admissionNumber = document.getElementById('reset-admission').value;
        
        // Show loading overlay
        loadingOverlay.classList.remove('hidden');
        
        try {
            const response = await fetch(`${URL}/api/students/forgot-password`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ admissionNumber }),
            });

            const data = await response.json();
            resetMessage.classList.remove('hidden');

            if (response.ok) {
                resetMessage.textContent = 'A temporary password has been sent to your email.';
                resetMessage.className = 'success';
                
                // Hide the modal and reset form after success
                setTimeout(() => {
                    forgotPasswordModal.style.display = 'none';
                    forgotPasswordModal.classList.add('hidden');
                    forgotPasswordModal.classList.remove('login-container');
                    forgotPasswordForm.reset();
                    resetMessage.classList.add('hidden');
                    loginForm.style.display = 'block';
                    window.location.reload();
                }, 3000);
            } else {
                resetMessage.textContent = data.message;
                resetMessage.className = 'error';
            }
        } catch (error) {
            resetMessage.textContent = 'An error occurred. Please try again.';
            resetMessage.className = 'error';
        } finally {
            loadingOverlay.classList.add('hidden');
        }
    });
}


    // Handle Signup
    // Handle Signup
if (signupForm) {
  const signupAdmissionInput = document.getElementById('signup-admission');
  const signupEmailInput = document.getElementById('signup-email');
  const signupErrorMessage = document.getElementById('signup-error-message');

  //  input event listeners for real-time validation
  signupAdmissionInput.addEventListener('input', validateAdmissionNumber);
  signupEmailInput.addEventListener('input', validateEmail);

  function validateAdmissionNumber() {
      const admissionNumber = signupAdmissionInput.value;
      
      // Reset error styling
      signupAdmissionInput.classList.remove('border-red-500');
      signupErrorMessage.style.display = 'none';
      
      if (admissionNumber.length < 10) {
          showError('Admission number should follow the format: INTE/MG/1234/12/21', signupAdmissionInput);
          return false;
      }

      const hasLetters = /[a-zA-Z]/.test(admissionNumber);
      const hasNumbers = /[0-15]/.test(admissionNumber);
      
      if (!hasLetters || !hasNumbers) {
          showError('Admission number should follow the format: INTE/MG/1234/12/21', signupAdmissionInput);
          return false;
      }

      return true;
  }

  function validateEmail() {
      const email = signupEmailInput.value;
      
      // Reset error styling
      signupEmailInput.classList.remove('border-red-500');
      signupErrorMessage.style.display = 'none';

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
          showError('Please enter a valid email address', signupEmailInput);
          return false;
      }

      return true;
  }

  function showError(message, inputElement) {
      signupErrorMessage.textContent = message;
      signupErrorMessage.style.display = 'block';
      inputElement.classList.add('border-red-500');
  }

  signupForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      // Get form values
      const admissionNumber = signupAdmissionInput.value;
      const name = document.getElementById('signup-name').value;
      const email = signupEmailInput.value;
      const unit = document.getElementById('signup-unit').value;

      // Validate before submission
      if (!validateAdmissionNumber() || !validateEmail()) {
          return; // Stop form submission if validation fails
      }

      // Clear any previous error messages
      signupErrorMessage.style.display = 'none';
      loadingOverlay.classList.remove('hidden');

      try {
          const response = await fetch(`${URL}/api/students`, {
              method: 'POST',
              headers: {
                  'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                  admissionNumber,
                  name,
                  email,
                  unit
              }),
          });

          const data = await response.json();

          if (response.ok) {
              // Store the response data in localStorage
              localStorage.setItem('token', data.token);
              localStorage.setItem('studentName', data.name);
              localStorage.setItem('studentEmail', data.email);
              localStorage.setItem('Unit', data.unit);

              alert('Registration successful! Please check your email for login credentials.');
              signupForm.reset();
              
              // Hide signup form and show login form
              signupForm.classList.add('hidden');
              loginForm.classList.remove('hidden');
          } else {
              showError(data.message || 'Registration failed', signupAdmissionInput);
          }
      } catch (error) {
          showError('An error occurred. Please try again.', signupAdmissionInput);
      } finally {
          loadingOverlay.classList.add('hidden');
      }
  });
}






//  styles for error state
document.head.insertAdjacentHTML('beforeend', `
  <style>
      .border-red-500 {
          border: 2px solid #ef4444 !important;
      }
      #signup-error-message {
          color: #ef4444;
          font-size: 0.875rem;
          margin-top: 0.5rem;
          display: none;
      }
  </style>
`);

   // Function to check if the token is expired
function isTokenExpired() {
  const token = localStorage.getItem('token');
  if (token) {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const expiry = payload.exp;
      const now = Math.floor(Date.now() / 1000);
      return expiry < now;
  }
  return true;
}

// Check authentication, token presence, and token expiration
function checkAuth() {
  const token = localStorage.getItem('token');
  if (!token || isTokenExpired()) {
      localStorage.removeItem('token');
      alert('Your session has expired or you are not logged in. Please login again.');
      window.location.href = 'index.html';
  }
}

// Call this function on page load for authenticated pages
if (window.location.pathname.includes('student-dashboard.html')) {
  checkAuth();
  
}


    // Check authentication on dashboard page load
    if (window.location.pathname.includes('student-dashboard.html')) {
        checkAuth();
    }


   // Function to update user profile
   function updateUserProfile() {
    const studentName = localStorage.getItem('studentName');
    if (studentName) {
        document.querySelector('.student-name').textContent = studentName;
    }
}
// Call updateUserProfile when dashboard loads
if (window.location.pathname.includes('student-dashboard.html')) {
    updateUserProfile();
}
    // Call updateUserProfile when dashboard loads
    if (window.location.pathname.includes('student-dashboard.html')) {
        updateUserProfile();
    }



  document.addEventListener('DOMContentLoaded', () => {
  const savedMilestone = localStorage.getItem('enabledMilestone');
  
  if (savedMilestone) {
    const options = milestoneSelect.options;
    for (let i = 0; i < options.length; i++) {
      if (i <= savedMilestone) {
        options[i].disabled = false;  // Enable up to the saved milestone
      }
    }
    milestoneSelect.value = savedMilestone;  // Pre-select the saved milestone
  }

  updateMilestoneOptionsAndFields();  // Ensure fields are updated based on project status
});

    
     
        /*** User Profile Dropdown Functionality ***/

        const userProfile = document.querySelector('.user-profile');
        let dropdown = null;
    
        userProfile.addEventListener('click', function(e) {
            e.stopPropagation();
            if (dropdown) {
                dropdown.classList.toggle('hidden');
            } else {
                dropdown = document.createElement('div');
                dropdown.className = 'user-dropdown';
                dropdown.innerHTML = `
                    <ul>
                        <li><a href="#" id="profile-link"><i class="fas fa-user"></i> Profile</a></li>
                        <li><a href="#" id="settings-link"><i class="fas fa-cog"></i> Settings</a></li>
                        <li><a href="#" id="logout-link"><i class="fas fa-sign-out-alt"></i> Logout</a></li>
                    </ul>
                `;
                this.appendChild(dropdown);
    
                // Profile, Settings, and Logout functionalities
                document.getElementById('profile-link').addEventListener('click', (e) => {
                    e.preventDefault();
                    
                    dropdown.classList.add('hidden');
                });
    
                document.getElementById('settings-link').addEventListener('click', (e) => {
                    e.preventDefault();
                    dropdown.classList.add('hidden');
                });
    
                document.getElementById('logout-link').addEventListener('click', (e) => {
                    e.preventDefault();
                    if (confirm('Are you sure you want to log out?')) {
                        alert('You have been logged out');
                        localStorage.removeItem('token');
                        localStorage.removeItem('Unit');
                        localStorage.removeItem('studentName');
                        localStorage.removeItem('studentEmail');
                        window.location.href = 'index.html';
                    }
                    dropdown.classList.add('hidden');
                });
            }
        });
    
        // Close dropdown when clicking outside
        document.addEventListener('click', function(e) {
            if (dropdown && !userProfile.contains(e.target)) {
                dropdown.classList.add('hidden');
            }
        });

        const sections = {
          'dashboard': document.getElementById('dashboard-section'),
          'submit-milestone': document.getElementById('submit-milestone-section'),
          'feedback': document.getElementById('feedback-section'),
          'schedule': document.getElementById('schedule-section'),
          'settings': document.getElementById('settings-section')
      };
  
      console.log('Sections found:', sections);
  
      const sidebarLinks = document.querySelectorAll('.sidebar-link');
      sidebarLinks.forEach(link => {
          link.addEventListener('click', function(e) {
              e.preventDefault();
              const targetId = this.getAttribute('section');
              console.log('Clicked section:', targetId);
  
              if (sections[targetId]) {
                  Object.values(sections).forEach(section => {
                      if (section) section.classList.add('hidden');
                  });
                  sections[targetId].classList.remove('hidden');
                  sidebarLinks.forEach(l => l.classList.remove('active'));
                  this.classList.add('active');
              } else {
                  console.warn(`Section "${targetId}" not found. Make sure the section attribute matches a key in the sections object and the corresponding HTML element exists.`);
                  console.log('Available sections:', Object.keys(sections));
                  console.log('HTML element found:', document.getElementById(`${targetId}-section`));
              }
          });
      });

      /////////////////////////////////Dashboard section/////////////////////////////////


       // New function to fetch dashboard data
async function fetchDashboardData() {
  try {
      const response = await fetch(`${URL}/api/milestone-status`, {
          method: 'GET',
          headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`,
          },
      });

      if (response.ok) {
          const data = await response.json();
          return data;
      } else {
          console.error('Failed to fetch dashboard data');
          return null;
      }
  } catch (error) {
      console.error('Error fetching dashboard data:', error);
      return null;
  }
}

// New function to update dashboard content
async function updateDashboardContent() {
  const dashboardData = await fetchDashboardData();
  if (!dashboardData) return;

  // Update current project
  document.getElementById('current-project').textContent = dashboardData.projectTitle || 'Not set';

  // Calculate the actual milestone number based on status
  let displayMilestoneNumber = dashboardData.milestoneNumber;
  if (dashboardData.status === 'approved') {
    // If current milestone is approved, show the next milestone
    displayMilestoneNumber = Math.min(dashboardData.milestoneNumber + 1, 5);
  }

  // Update current milestone
  document.getElementById('current-milestone').textContent = `${displayMilestoneNumber} of 5`;

  // Calculate and update overall progress
  const overallProgress = Math.min((displayMilestoneNumber / 5) * 100, 100);
  document.getElementById('overall-progress').textContent = `${Math.round(overallProgress)}%`;

  // Update progress bar
  document.getElementById('progress-bar-fill').style.width = `${overallProgress}%`;

  // Update milestone list
  const milestoneList = document.getElementById('milestone-list');
  milestoneList.innerHTML = ''; // Clear existing content

  try {
    const unit = localStorage.getItem('Unit');
    const response = await fetch(`${URL}/api/milestone-titles?unit=${unit}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });
    
    if (!response.ok) throw new Error('Failed to fetch milestone titles');
    
    const availableMilestones = await response.json();
    
    // Calculate the effective milestone number for UI
    const effectiveMilestoneNumber = dashboardData.status === 'approved' 
      ? Math.min(dashboardData.milestoneNumber + 1, 5)
      : dashboardData.milestoneNumber;
    
    for (const milestone of availableMilestones) {
      const milestoneCard = document.createElement('div');
      milestoneCard.className = 'milestone-card';
      
      const statusClass = milestone.milestoneNumber < effectiveMilestoneNumber ? 'completed' : 
                         milestone.milestoneNumber === effectiveMilestoneNumber ? 'current' : 'upcoming';
      
      milestoneCard.innerHTML = `
        <div class="milestone-header ${statusClass}">
          <span class="milestone-number">${milestone.milestoneNumber}</span>
          <span class="milestone-title">${milestone.milestoneName}</span>
        </div>
        
      `;
      
      milestoneList.appendChild(milestoneCard);
    }
  } catch (error) {
    console.error('Error fetching milestone titles:', error);
    milestoneList.innerHTML = `
      <div class="text-center text-gray-500 py-4">
        Unable to load milestone information
      </div>
    `;
  }

  // Update next deadline
  const milestoneDeadlines = await fetchMilestoneDeadlines();
  if (milestoneDeadlines && milestoneDeadlines.length > 0) {
    const currentMilestone = parseInt(displayMilestoneNumber, 10);
    let nextDeadline = milestoneDeadlines.find(m => 
      m.milestone === `Milestone ${currentMilestone}`
    );

    if (nextDeadline) {
      const deadlineDate = new Date(nextDeadline.deadlineDate).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
      document.getElementById('next-deadline').textContent = deadlineDate;
    } else {
      document.getElementById('next-deadline').textContent = 'No upcoming deadline';
    }
  }
}



// Function to fetch and display recent feedback in dashboard
async function displayRecentFeedbackInDashboard() {
  try {
      const response = await fetch(`${URL}/api/student-feedback`, {
          method: 'GET',
          headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
      });

      if (response.ok) {
          const feedbacks = await response.json();
          const recentFeedbackContainer = document.querySelector('.recent-feedback');
          
          if (!feedbacks || feedbacks.length === 0) {
              recentFeedbackContainer.innerHTML = '<p >No feedback available.</p>';
              return;
          }

          // Sort feedbacks by date and get only the 2 most recent
          const sortedFeedbacks = feedbacks
              .sort((a, b) => new Date(b.reviewDate) - new Date(a.reviewDate))
              .slice(0, 2);

              recentFeedbackContainer.innerHTML = `
              <h2>Recent Feedback</h2>
              ${sortedFeedbacks.map(feedback => `
                  <div class="feedback-item">
                      <div class="feedback-header">
                          <span class="milestone-number">Milestone ${feedback.milestoneNumber}</span>
                          <span class="feedback-date">${new Date(feedback.reviewDate).toLocaleDateString()}</span>
                      </div>
                      <p class="feedback-content">${feedback.feedback}</p>
                      <div class="text-sm font-medium ${
                          feedback.status === 'approved' ? 'text-green-600' : 
                          feedback.status === 'do correction' ? 'text-red-600' : 
                          'text-yellow-600'
                      }">
                          Status: ${feedback.status.charAt(0).toUpperCase() + feedback.status.slice(1)}
                      </div>
                  </div>
              `).join('')}
              ${feedbacks.length > 2 ? `
                  <button class="view-all-button">
                      View all feedback (${feedbacks.length})
                  </button>
              ` : ''}
          `;

          //  click handler for "View all feedback" button
          const viewAllBtn = document.getElementById('view-all-feedback-btn');
          if (viewAllBtn) {
              viewAllBtn.addEventListener('click', () => {
                  document.getElementById('feedback-link').click();
              });
          }
      } else {
          console.error('Failed to fetch feedback');
      }
  } catch (error) {
      console.error('Error fetching feedback:', error);
  }
}

// Wrap the await call in an async function
async function updateDashboardWithFeedback() {
  await displayRecentFeedbackInDashboard();
}

// Call the async function
updateDashboardWithFeedback().catch(console.error);

// Cache for milestone titles
let milestoneTitlesCache = null;

// Helper function to get milestone titles
async function getMilestoneTitle(milestoneNumber) {
  // Use cache if available
  if (milestoneTitlesCache) {
    const milestone = milestoneTitlesCache.find(m => m.milestoneNumber === milestoneNumber);
    return milestone ? milestone.milestoneName : `Milestone ${milestoneNumber}`;
  }

  try {
    const unit = localStorage.getItem('Unit');
    const response = await fetch(`${URL}/api/milestone-titles?unit=${unit}`);
    if (response.ok) {
      const milestones = await response.json();
      // Store in cache
      milestoneTitlesCache = milestones;
      const milestone = milestones.find(m => m.milestoneNumber === milestoneNumber);
      return milestone ? milestone.milestoneName : `Milestone ${milestoneNumber}`;
    }
  } catch (error) {
    console.error('Error fetching milestone titles:', error);
  }

  // Fallback to default format
  return `Milestone ${milestoneNumber}`;
}

document.addEventListener('DOMContentLoaded', async () => {
  // Fetch and display feedback with logging for debugging
  async function fetchFeedback() {
      try {
          const response = await fetch(`${URL}/api/student-feedback`, {
              method: 'GET',
              headers: {
                  'Authorization': `Bearer ${localStorage.getItem('token')}`
              }
          });

          if (response.ok) {
              const feedbacks = await response.json();
              console.log("Feedback data fetched: ", feedbacks); // Log the fetched feedback data
              return feedbacks.sort((a, b) => new Date(b.reviewDate) - new Date(a.reviewDate)); // Sort by latest first
          } else {
              console.error('Failed to fetch feedback');
              return [];
          }
      } catch (error) {
          console.error('Error fetching feedback:', error);
          return [];
      }
  }

  async function displayFeedback() {
    const feedbackContainer = document.getElementById('recent-feedback-container');
    const feedbacks = await fetchFeedback();

    if (feedbacks.length === 0) {
        feedbackContainer.innerHTML = `
            <div class="flex flex-col items-center justify-center p-6">
                <div class="text-4xl mb-4">📝</div>
                <p class="text-gray-500 text-center">No feedback available yet.</p>
            </div>`;
        return;
    }

    feedbackContainer.innerHTML = '';

    // Only display the 2 most recent feedbacks
    const recentFeedbacks = feedbacks.slice(0, 2);

    recentFeedbacks.forEach(feedback => {
        const feedbackItem = document.createElement('div');
        feedbackItem.className = 'feedback-item';
        
        const statusClass = 
            feedback.status === 'approved' ? 'bg-green-100 text-green-800' :
            feedback.status === 'Do Correction' ? 'bg-red-100 text-red-800' :
            'bg-yellow-100 text-yellow-800';

        feedbackItem.innerHTML = `
            <div class="feedback-header">
                <div class="feedback-milestone">
                    Milestone ${feedback.milestoneNumber}
                </div>
                <div class="feedback-date">
                    ${new Date(feedback.reviewDate).toLocaleDateString()}
                </div>
            </div>
            <div class="feedback-content">
                ${feedback.feedback}
            </div>
            <div class="feedback-status" data-status="${feedback.status}">
                ${feedback.status.charAt(0).toUpperCase() + feedback.status.slice(1)}
            </div>
        `;
        
        feedbackContainer.appendChild(feedbackItem);
    });

    
}

 
});




// Call updateDashboardContent when the dashboard loads
if (window.location.pathname.includes('dashboard.html')) {
  updateDashboardContent();
}




  
      // Initialize all sections
      Object.keys(sections).forEach(key => {
          if (!sections[key]) {
              console.warn(`Section "${key}" not found in the DOM. Make sure an element with id "${key}-section" exists in your HTML.`);
          }
      });
  
      // Show dashboard by default
      if (sections['dashboard']) {
          sections['dashboard'].classList.remove('hidden');
      }
    
   
  // Milestone submission form handling
const milestoneForm = document.getElementById('milestone-submission-form');
const milestoneSelect = document.getElementById('milestone-select');
const submissionTypeSelect = document.getElementById('submission-type');
const projectTitleInput = document.getElementById('project-title');
const documentUpload = document.getElementById('document-upload');

// Verify elements are found
console.log('Form Elements:', {
    milestoneSelect: !!milestoneSelect,
    submissionTypeSelect: !!submissionTypeSelect,
    projectTitleInput: !!projectTitleInput,
    documentUpload: !!documentUpload
});

// Function to fetch project status and submission history
async function fetchProjectStatus() {
  try {
    const response = await fetch(`${URL}/api/milestone-status`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
      },
    });

    if (response.ok) {
      const data = await response.json();
      const { milestoneNumber, status } = data;

      // Automatically enable the next milestone when the current one is approved
      if (status === 'approved') {
        enableNextMilestone(milestoneNumber);
      }

      return data;
    } else {
      console.error('Failed to fetch project status');
      return null;
    }
  } catch (error) {
    console.error('Error fetching project status:', error);
    return null;
  }
}

function enableNextMilestone(currentMilestone) {
  const nextMilestone = currentMilestone + 1;
  const options = milestoneSelect.options;

  if (options[nextMilestone]) {
    options[nextMilestone].disabled = false;  // Enable the next milestone
    localStorage.setItem('enabledMilestone', nextMilestone);  // Save to localStorage
  }
}



// Function to fetch previous submission details
async function fetchPreviousSubmission() {
  try {
    const response = await fetch(`${URL}/api/previous-submission`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });
    const data = await response.json();

    if (!data.hasSubmission) {
      console.log('No previous submissions found, proceeding with new submission.');
    
      return;
    }

    // Populate fields with the latest submission data
    document.getElementById('project-title').value = data.projectTitle || '';
    

  } catch (error) {
    console.error('Error fetching previous submission:', error);
  }
}
// Function to fetch the student's current project title
async function fetchCurrentProjectTitle() {
  try {
    const response = await fetch(`${URL}/api/milestone-status`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
      },
    });

    if (response.ok) {
      const data = await response.json();
      
      // Automatically populate the project title in all milestones
      document.getElementById('project-title').value = data.projectTitle || 'Enter Project Title';
    // If there's a project title, set it and disable the input
    if (data.projectTitle) {
      projectTitleInput.value = data.projectTitle;
      projectTitleInput.disabled = true;
      projectTitleInput.classList.add('bg-gray-100'); // Add gray background
    } else {
      projectTitleInput.disabled = false;
      projectTitleInput.classList.remove('bg-gray-100');
    }
  } else {
    console.error('Failed to fetch the current project title');
  }
} catch (error) {
  console.error('Error fetching project title:', error);
}
}


// Call fetchCurrentProjectTitle when the milestone section is loaded
document.getElementById('submit-milestone-link').addEventListener('click', async (e) => {
  e.preventDefault();
  document.querySelectorAll('.section').forEach(section => section.classList.add('hidden'));
  document.getElementById('submit-milestone-section').classList.remove('hidden');
  
  // Clear existing options first
  const milestoneSelect = document.getElementById('milestone-select');
  
  
  const unit = localStorage.getItem('Unit');

  try {
    const response = await fetch(`${URL}/api/milestone-titles?unit=${unit}`, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });

    if (!response.ok) throw new Error('Failed to fetch milestones');
    
    const milestones = await response.json();
    
    // Clear existing options and error message
    milestoneSelect.innerHTML = '';
    const existingError = document.querySelector('.milestone-error-message');
    if (existingError) existingError.remove();
    
    if (!milestones || milestones.length === 0) {
      // Create and show error message
      const errorDiv = document.createElement('div');
      errorDiv.className = 'milestone-error-message text-red-500 text-sm mt-1';
      errorDiv.textContent = 'The supervisor has not yet added milestones';
      milestoneSelect.parentNode.appendChild(errorDiv);
      return;
    }
    
    //  milestone options 
    milestones.forEach(milestone => {
      const option = document.createElement('option');
      option.value = milestone.milestoneNumber;
      option.textContent = `Milestone ${milestone.milestoneNumber}: ${milestone.milestoneName}`;
      milestoneSelect.appendChild(option);
    });

  } catch (error) {
    console.error('Error fetching milestones:', error);
    milestoneSelect.innerHTML = '<option value="" disabled>Error loading milestones</option>';
  }

  await fetchCurrentProjectTitle();
  updateMilestoneOptionsAndFields();
});


 fetchCurrentProjectTitle(); 

 document.addEventListener('DOMContentLoaded', () => {
  const milestoneForm = document.getElementById('milestone-submission-form');
  const milestoneSelect = document.getElementById('milestone-select');
  const submissionTypeSelect = document.getElementById('submission-type');

  // Fetch the current project and milestone status
  async function fetchCurrentProjectStatus() {
    try {
      const response = await fetch(`${URL}/api/milestone-status`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        // Automatically populate project title and handle correction
        document.getElementById('project-title').value = data.projectTitle || 'Not available';
        
        // Handle correction case
        if (data.status === 'correction') {
          submissionTypeSelect.value = 'correction'; // Automatically set submission type to correction
          enableCorrectionMode(data.milestoneNumber); // Allow submission of the correction
        }
      } else {
        console.error('Failed to fetch project status');
      }
    } catch (error) {
      console.error('Error fetching project status:', error);
    }
  }

  // Function to enable correction mode
  function enableCorrectionMode(milestoneNumber) {
    // Enable the specific milestone for correction
    const options = milestoneSelect.options;
    for (let i = 0; i < options.length; i++) {
      if (parseInt(options[i].value) === milestoneNumber) {
        options[i].disabled = false; // Enable the milestone with correction status
        milestoneSelect.value = milestoneNumber; // Pre-select the milestone
        break;
      }
    }
  }

  // Form submission event listener
  milestoneForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    
    // Collect form data and make the submission
    const formData = new FormData(this);

    try {
      const response = await fetch(`${URL}/api/submit-milestone`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
        body: formData,
      });
      if (response.ok) {
        alert('Milestone submitted successfully!');
        this.reset(); // Reset the form after submission
        await updateMilestoneOptionsAndFields(); // Refresh milestone options
      } else {
        const errorData = await response.json();
        alert(`Submission failed: ${errorData.message}`);
      }
    } catch (error) {
      console.error('Error submitting milestone:', error);
      alert('Submission failed due to an error.');
    }
  });

  // Call fetchCurrentProjectStatus on page load
  document.getElementById('submit-milestone-link').addEventListener('click', async (e) => {
    e.preventDefault();
    document.querySelectorAll('.section').forEach(section => section.classList.add('hidden'));
    document.getElementById('submit-milestone-section').classList.remove('hidden');
    
    // Fetch current project status (including correction status)
    await fetchCurrentProjectStatus();
    updateMilestoneOptionsAndFields();
  });
});



// Global variable to track submission state
let isSubmitting = false;

// Function to update milestone options and pre-fill fields
async function updateMilestoneOptionsAndFields() {
  const projectStatus = await fetchProjectStatus();
  if (!projectStatus) return;

  const options = milestoneSelect.options;
  const { milestoneNumber, status, hasSubmission, reviewStatus } = projectStatus;

  // Remove existing messages
  document.querySelectorAll('.submission-message').forEach(message => message.remove());

  // Disable all milestone options initially
  Array.from(options).forEach(option => option.disabled = true);

  // Handle pending review case
  if (hasSubmission && !reviewStatus) {
    displaySubmissionMessage('Please wait for supervisor review before submitting another milestone.', 'red');
    disableFormSubmission();
    return;
  }

  // Enable appropriate milestones
  for (let i = 0; i < options.length; i++) {
    const optionValue = parseInt(options[i].value);
    // Enable current milestone and all previous milestones
    if (optionValue <= milestoneNumber) {
      options[i].disabled = false;
    }
    // Also enable next milestone if current one is approved
    if (optionValue === milestoneNumber + 1 && status === 'approved') {
      options[i].disabled = false;
    }
  }

  // Set current milestone and update UI
  if (milestoneNumber) {
    // If status is approved, select the next milestone
    if (status === 'approved') {
      milestoneSelect.value = (milestoneNumber + 1).toString();
    } else {
      milestoneSelect.value = milestoneNumber.toString();
    }
  }
  
  // Update submission type options based on current milestone
  await updateSubmissionTypeOptions(milestoneSelect.value);
  handleMilestoneOneFields(milestoneNumber);
  enableFormSubmission();
}

// Helper function to display submission messages
function displaySubmissionMessage(message, color = 'red') {
  const submissionMessage = document.createElement('div');
  submissionMessage.className = `submission-message text-${color}-500 mt-2`;
  submissionMessage.textContent = message;
  
  if (!document.querySelector('.submission-message')) {
    milestoneSelect.parentNode.appendChild(submissionMessage);
  }
}

// Helper function to update submission type options
async function updateSubmissionTypeOptions(selectedMilestone) {
  const submissionTypeSelect = document.getElementById('submission-type');
  const newOption = submissionTypeSelect.querySelector('option[value="new"]');
  const correctionOption = submissionTypeSelect.querySelector('option[value="correction"]');

  // Always enable both options
  newOption.disabled = false;
  correctionOption.disabled = false;
}

// Simplified milestone selection event listener
milestoneSelect.addEventListener('change', async function() {
  const selectedMilestone = parseInt(this.value);
  
  // Always enable form submission
  enableFormSubmission();
  
  // Update submission type options to always be clickable
  await updateSubmissionTypeOptions(selectedMilestone);
  
  // Handle milestone 1 specific fields
  if (selectedMilestone === 1) {
    document.getElementById('milestone-1-fields')?.classList.remove('hidden');
  } else {
    document.getElementById('milestone-1-fields')?.classList.add('hidden');
  }
});

// Helper function to handle milestone one specific fields
async function handleMilestoneOneFields(milestoneNumber) {
  const milestone1Fields = document.getElementById('milestone-1-fields');
  if (milestoneNumber === 1) {
    milestone1Fields.classList.remove('hidden');
  } else {
    milestone1Fields.classList.add('hidden');
  }
}

// Enhanced milestone deadline check
async function checkMilestoneDeadline(milestoneNumber) {
  try {
    const unit = localStorage.getItem('Unit');
    const response = await fetch(`${URL}/api/milestone-deadlines?unit=${unit}`, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
      },
    });

    if (!response.ok) throw new Error('Failed to fetch deadline');
    
    const milestones = await response.json();
    const selectedMilestone = milestones.find(m => m.milestone === `Milestone ${milestoneNumber}`);
    
    if (selectedMilestone) {
      const now = new Date();
      const deadlineDate = new Date(selectedMilestone.deadlineDate);
      
      return {
        hasExpired: now > deadlineDate,
        deadline: deadlineDate.toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          hour12: true
        })
      };
    }
    return { hasExpired: false, deadline: null };
  } catch (error) {
    console.error('Error checking milestone deadline:', error);
    throw new Error('Failed to check milestone deadline');
  }
}

// Modified milestone form submission handler with duplicate submission prevention
milestoneForm.addEventListener('submit', async function(e) {
  e.preventDefault();

  // Get the submit button
  const submitButton = this.querySelector('button[type="submit"]');
  
  // Prevent duplicate submissions
  if (isSubmitting || submitButton.disabled) {
    console.log('Submission already in progress');
    return;
  }

  // Disable the submit button immediately
  submitButton.disabled = true;
  submitButton.classList.add('opacity-50', 'cursor-not-allowed');

  // Check deadline before proceeding
  const selectedMilestone = parseInt(milestoneSelect.value);
  const deadlineStatus = await checkMilestoneDeadline(selectedMilestone);
  
  if (deadlineStatus.hasExpired) {
    alert(`Cannot submit: The deadline (${deadlineStatus.deadline}) for this milestone has passed.`);
    // Re-enable the button if submission is not allowed
    submitButton.disabled = false;
    submitButton.classList.remove('opacity-50', 'cursor-not-allowed');
    return;
  }

  const loadingOverlay = document.getElementById('loading-overlay');

  try {
    isSubmitting = true;
    loadingOverlay.classList.remove('hidden');

    // Get form elements
    const milestoneSelect = document.getElementById('milestone-select');
    const submissionTypeSelect = document.getElementById('submission-type');
    const projectTitleInput = document.getElementById('project-title');
    const documentInput = document.getElementById('document-upload');

    // Validate required fields
    if (!milestoneSelect.value || !submissionTypeSelect.value || 
        !projectTitleInput.value.trim() || !documentInput.files[0]) {
      throw new Error('Please fill in all required fields');
    }

    // Validate file type
    const file = documentInput.files[0];
    if (file.type !== 'application/pdf') {
      throw new Error('Please upload a PDF document (.pdf)');
    }

    // Create FormData
    const formData = new FormData();
    formData.append('milestone', milestoneSelect.value);
    formData.append('submissionType', submissionTypeSelect.value);
    formData.append('projectTitle', projectTitleInput.value.trim());
    formData.append('document', file);
    formData.append('submissionDate', new Date().toISOString());

    // Make API request
    const response = await fetch(`${URL}/api/submit-milestone`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      },
      body: formData
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Submission failed');
    }

    // Handle successful submission
    alert('Milestone submitted successfully!');
    this.reset();
    
    // Update UI
    document.getElementById('submit-milestone-section').classList.add('hidden');
    const dashboardSection = document.getElementById('dashboard-section');
    dashboardSection.classList.remove('hidden');
    
    // Update sidebar and dashboard
    updateSidebarActiveState('dashboard');
    await updateDashboardContent();

  } catch (error) {
    console.error('Submission error:', error);
    alert(error.message || 'An error occurred during submission. Please try again.');
    // Re-enable the button on error
    submitButton.disabled = false;
    submitButton.classList.remove('opacity-50', 'cursor-not-allowed');
  } finally {
    isSubmitting = false;
    loadingOverlay.classList.add('hidden');
  }
});

// Helper function to update sidebar active state
function updateSidebarActiveState(activeSection) {
  document.querySelectorAll('.sidebar-link').forEach(link => {
    link.classList.toggle('active', link.getAttribute('section') === activeSection);
  });
}

// Event Listeners
milestoneSelect.addEventListener('change', async function() {
  try {
    const selectedMilestone = parseInt(this.value);
    const deadlineStatus = await checkMilestoneDeadline(selectedMilestone);
    
    if (deadlineStatus.hasExpired) {
      displaySubmissionMessage(`The deadline (${deadlineStatus.deadline}) for this milestone has passed. No submissions are allowed.`, 'red');
      disableFormSubmission();
    } else {
      enableFormSubmission();
    }
    
    // Update submission type options based on selected milestone
    await updateSubmissionTypeOptions(selectedMilestone);
    
    if (selectedMilestone === 1) {
      document.getElementById('milestone-1-fields')?.classList.remove('hidden');
    } else {
      document.getElementById('milestone-1-fields')?.classList.add('hidden');
    }
  } catch (error) {
    console.error('Error in milestone selection:', error);
    alert('Error checking milestone status. Please try again.');
  }
});

// Initialize form
document.getElementById('submit-milestone-link').addEventListener('click', (e) => {
  e.preventDefault();
  document.querySelectorAll('.section').forEach(section => section.classList.add('hidden'));
  document.getElementById('submit-milestone-section').classList.remove('hidden');
  updateMilestoneOptionsAndFields();
});

// Form controls
function disableFormSubmission() {
  const submitButton = document.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  submitButton.classList.add('opacity-50', 'cursor-not-allowed');
  
  // Disable the file input and other relevant form fields
  const documentUpload = document.getElementById('document-upload');
  if (documentUpload) {
    documentUpload.disabled = true;
  }
}

function enableFormSubmission() {
  const submitButton = document.querySelector('button[type="submit"]');
  submitButton.disabled = false;
  submitButton.classList.remove('opacity-50', 'cursor-not-allowed');
  
  // Enable the file input and other relevant form fields
  const documentUpload = document.getElementById('document-upload');
  if (documentUpload) {
    documentUpload.disabled = false;
  }
}



    



    // feedback section
    let currentPage = 1;
    const itemsPerPage = 5;
    let totalPages = 1;
    
    const feedbackContainer = document.getElementById('recent-feedback-container');
    const feedbackList = document.querySelector('.feedback-list');
    const prevFeedbackBtn = document.getElementById('prev-feedback');
    const nextFeedbackBtn = document.getElementById('next-feedback');
    const feedbackPageInfo = document.getElementById('feedback-page-info');

    async function fetchStudentFeedback() {
      try {
        const response = await fetch(`${URL}/api/student-feedback`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        });
        
        if (!response.ok) {
          throw new Error('Failed to fetch feedback');
        }
        
        return await response.json();
      } catch (error) {
        console.error('Error fetching feedback:', error);
        return [];
      }
    }
    
    
    
    async function loadFeedback(page) {
      const feedbackData = await fetchStudentFeedback();
      
      // The feedbackData is already sorted by the latest review date from the backend
      const filteredFeedbackData = feedbackData.filter(feedback => feedback.reviewStatus === true);
      
      if (filteredFeedbackData.length === 0) {
        feedbackList.innerHTML = `<p>No feedback available.</p>`;
        return;
      }

      if (filteredFeedbackData.length === 0) {
        feedbackContainer.innerHTML = `<p>No feedback available.</p>`;
        return;
      }
      
      totalPages = Math.ceil(filteredFeedbackData.length / itemsPerPage);
      const start = (page - 1) * itemsPerPage;
      const paginatedFeedback = filteredFeedbackData.slice(start, start + itemsPerPage);
    
      feedbackList.innerHTML = paginatedFeedback.map(feedback => `
          <div class="feedback-item">
              <div class="feedback-header">
                  <span class="feedback-milestone">Milestone Number: ${feedback.milestoneNumber}</span>
                  <span class="feedback-date">Review Date: ${new Date(feedback.reviewDate).toLocaleDateString()}</span>
              </div>
              <p class="feedback-content"><strong>Feedback:</strong> ${feedback.feedback}</p>
              <p class="feedback-status"><strong>Status:</strong> ${feedback.status}</p>
          </div>
      `).join('');

      feedbackContainer.innerHTML = paginatedFeedback.map(feedback => `
        <div class="feedback-item">
            <div class="feedback-header">
                <span class="feedback-milestone">Milestone Number: ${feedback.milestoneNumber}</span>
                <span class="feedback-date">Review Date: ${new Date(feedback.reviewDate).toLocaleDateString()}</span>
            </div>
            <p class="feedback-content"><strong>Feedback:</strong> ${feedback.feedback}</p>
            <p class="feedback-status"><strong>Status:</strong> ${feedback.status}</p>
        </div>
    `).join('');
    
      feedbackPageInfo.textContent = `Page ${page} of ${totalPages}`;
      prevFeedbackBtn.disabled = page === 1;
      nextFeedbackBtn.disabled = page === totalPages;
    }
    
    // Update the updateFeedbackBadge function
    async function updateFeedbackBadge() {
      try {
        const feedbackData = await fetchStudentFeedback();
        
        // The feedbackData is already sorted by the latest review date from the backend
        const feedbackWithReviewStatusTrue = feedbackData.filter(feedback => feedback.reviewStatus === true);
        
        const feedbackBadge = document.querySelector('.feedback-badge');
        
        if (feedbackWithReviewStatusTrue.length > 0) {
          feedbackBadge.style.display = 'inline-block';
          feedbackBadge.textContent = feedbackWithReviewStatusTrue.length;
        } else {
          feedbackBadge.style.display = 'none';
        }
      } catch (error) {
        console.error('Error updating feedback badge:', error);
      }
    }
    
    
    // Call this function when the page loads or feedback data changes
    updateFeedbackBadge();
    
    





    
/*** Schedule Section Functionality ***/
async function fetchMilestoneDeadlines() {
  const unit = localStorage.getItem('Unit'); 
  try {
      const response = await fetch(`${URL}/api/milestone-deadlines?unit=${unit}`, {
          method: 'GET',
          headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`,
          },
      });
      if (response.ok) {
          const milestones = await response.json();
          return milestones;
      } else {
          console.error('Failed to fetch milestone deadlines');
          return [];
      }
  } catch (error) {
      console.error('Error fetching milestone deadlines:', error);
      return [];
  }
}

async function updateScheduleSection() {
  const milestones = await fetchMilestoneDeadlines();
  const timelineContainer = document.querySelector('.timeline');
  timelineContainer.innerHTML = '';

  milestones.forEach(milestone => {
    const startDate = new Date(milestone.startDate);
    const deadlineDate = new Date(milestone.deadlineDate);
    
    const timelineItem = document.createElement('div');
    timelineItem.className = 'timeline-item';
    
    timelineItem.innerHTML = `
      <div class="timeline-marker"></div>
      <div class="timeline-content">
        <h3>${milestone.milestone}</h3>
        <div class="timeline-details">
          <ul>
            <li>Office Hours: ${milestone.officeHours}</li>
            <li class="timeline-start-date" data-date="${startDate.toISOString()}">
              Start Date: ${startDate.toLocaleDateString('en-GB', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
                hour12: true
              })}
            </li>
          </ul>
        </div>
        <p class="timeline-deadline-date" data-date="${deadlineDate.toISOString()}">
          Deadline: ${deadlineDate.toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
          })}
        </p>
        <span class="status-badge">Status</span>
      </div>
    `;
    timelineContainer.appendChild(timelineItem);
  });
  updateScheduleStatus();
}

function updateScheduleStatus() {
  const currentDate = new Date();
  const timelineItems = document.querySelectorAll('.timeline-item');

  if (timelineItems.length === 0) {
      console.warn('No timeline items found.');
      return;
  }

  timelineItems.forEach((item) => {
      // Use the ISO string stored in data-date attribute for reliable parsing
      const startDateISO = item.querySelector('.timeline-start-date').dataset.date;
      const deadlineDateISO = item.querySelector('.timeline-deadline-date').dataset.date;

      const startDate = new Date(startDateISO);
      const deadlineDate = new Date(deadlineDateISO);
      const statusBadge = item.querySelector('.status-badge');

      // Reset classes before adding new ones
      statusBadge.classList.remove('completed', 'in-progress', 'upcoming');

      if (currentDate > deadlineDate) {
          item.setAttribute('data-status', 'completed');
          statusBadge.textContent = 'Completed';
          statusBadge.classList.add('completed');
      } else if (currentDate >= startDate && currentDate <= deadlineDate) {
          item.setAttribute('data-status', 'in-progress');
          statusBadge.textContent = 'In Progress';
          statusBadge.classList.add('in-progress');
      } else {
          item.setAttribute('data-status', 'upcoming');
          statusBadge.textContent = 'Upcoming';
          statusBadge.classList.add('upcoming');
      }
  });
}

// Initialize
updateScheduleSection();



    loadFeedback(currentPage);
});







////////////////settings section
document.addEventListener('DOMContentLoaded', function () {
  const nameField = document.getElementById('profile-name');
  const emailField = document.getElementById('profile-email');

  // Retrieve student name and email from localStorage (if they were stored after login)
  const studentName = localStorage.getItem('studentName');
  const studentEmail = localStorage.getItem('studentEmail'); // Assuming you saved the email during login

  // Populate the fields with student data
  if (studentName) {
      nameField.value = studentName;
  }
  
  if (studentEmail) {
      emailField.value = studentEmail;
  }
});

document.getElementById('change-password-btn').addEventListener('click', async function () {
  const newPassword = document.getElementById('new-password').value;
  
  if (newPassword === "") {
      alert("Please enter a new password.");
      return;
  }

  try {
      const token = localStorage.getItem('token');
      
      // Make the API request to change the password
      const response = await fetch(`${URL}/api/students/change-password`, {
          method: 'PUT',
          headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ password: newPassword })
      });

      if (response.ok) {
          alert('Password changed successfully!');
      } else {
          const data = await response.json();
          alert(`Error: ${data.message}`);
      }
  } catch (error) {
      console.error('Error changing password:', error);
      alert('An error occurred. Please try again.');
  }
});

// Function to load units into signup form
function loadUnits() {
    const unitSelect = document.getElementById('signup-unit');
    if (!unitSelect) return; // Guard clause in case element doesn't exist
    
    fetch(`${URL}/api/units`)
        .then(response => {
            if (!response.ok) throw new Error('Failed to fetch units');
            return response.json();
        })
        .then(units => {
            unitSelect.innerHTML = '<option value="">Select Unit</option>';
            units.forEach(unit => {
                const option = document.createElement('option');
                option.value = unit.unitCode;
                option.textContent = `${unit.unitCode} - ${unit.unitName}`;
                unitSelect.appendChild(option);
            });
        })
        .catch(error => {
            console.error('Error loading units:', error);
            unitSelect.innerHTML = '<option value="">Error loading units</option>';
        });
}

// Call loadUnits when the page loads

    loadUnits();








const URL = 'https://uniproject-backend-ga0b.onrender.com'; //Base Backend URL


let isAlertShowing = false;

// Function to clear supervisor localStorage items
function clearSupervisorStorage() {
    localStorage.removeItem('token');
    localStorage.removeItem('supervisorName');
    localStorage.removeItem('supervisorId');
    localStorage.removeItem('supervisorUnit');
    localStorage.removeItem('supervisorEmail');
}

// Clear supervisor storage when login page is loaded
if (window.location.pathname.includes('index.html') || window.location.pathname.endsWith('/')) {
    clearSupervisorStorage();
}

document.addEventListener('DOMContentLoaded', function() {
    const navLinks = document.querySelectorAll('.sidebar-link');
    const sections = document.querySelectorAll('.section');
    updateUserProfile();
   
  

 

    const currentUnit = localStorage.getItem('supervisorUnit');
    if (currentUnit) {
        document.getElementById('current-unit').textContent = currentUnit;
    }
    const milestoneManagementLink = document.getElementById('milestone-management-link');
    if (milestoneManagementLink) {
        milestoneManagementLink.addEventListener('click', () => {
            // Hide all sections first
            document.querySelectorAll('.section').forEach(section => {
                section.classList.add('hidden');
            });
            // Show milestone management section
            const managementSection = document.getElementById('milestone-management');
            if (managementSection) {
                managementSection.classList.remove('hidden');
                fetchMilestoneManagement(); // Fetch and display milestones
            }
        });
    }
    

    // Login form handling
    const loginForm = document.getElementById('login-form');
    const loginErrorMessage = document.getElementById('login-error-message');
    const loadingOverlay = document.getElementById('loading-overlay');

    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;

            // Show loading overlay
            loadingOverlay.classList.add('active');

            try {
                const response = await fetch(`${URL}/api/supervisors/login`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ email, password }),
                });

                const data = await response.json();

                if (response.ok) {
                    // Login successful
                    localStorage.setItem('token', data.token);
                    localStorage.setItem('supervisorName', data.supervisorName);
                    localStorage.setItem('supervisorId', data.supervisorId);
                    localStorage.setItem('supervisorUnit', data.supervisorUnit);
                    localStorage.setItem('supervisorEmail', data.supervisorEmail);
                    
                    
                   
                        window.location.href = '../supervisor-dashboard.html';
                  
                } else {
                    // Login failed
                    loadingOverlay.classList.remove('active');
                    loginErrorMessage.textContent = data.message;
                    loginErrorMessage.style.display = 'block';
                }
            } catch (error) {
                console.error('Login error:', error);
                loadingOverlay.classList.remove('active');
                loginErrorMessage.textContent = 'An error occurred. Please try again.';
                loginErrorMessage.style.display = 'block';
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
            loginForm.style.display = 'block'; // Show login form
            forgotPasswordModal.style.display = 'none';
            forgotPasswordModal.classList.add('hidden');
            forgotPasswordModal.classList.remove('login-container');
            resetMessage.classList.add('hidden');
            forgotPasswordForm.reset();
        });

        forgotPasswordForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('reset-email').value;
            
            // Show loading overlay
            loadingOverlay.classList.add('active');
            
            try {
                const response = await fetch(`${URL}/api/supervisors/forgot-password`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ email }),
                });

                const data = await response.json();
                resetMessage.classList.remove('hidden');

                if (response.ok) {
                    resetMessage.textContent = 'A temporary password has been sent to your email.';
                    resetMessage.className = 'mt-3 text-sm text-green-600';
                    setTimeout(() => {
                        forgotPasswordModal.classList.add('hidden');
                        forgotPasswordForm.reset();
                        resetMessage.classList.add('hidden');
                    }, 3000);
                } else {
                    resetMessage.textContent = data.message;
                    resetMessage.className = 'mt-3 text-sm text-red-600';
                }
            } catch (error) {
                resetMessage.textContent = 'An error occurred. Please try again.';
                resetMessage.className = 'mt-3 text-sm text-red-600';
            } finally {
                loadingOverlay.classList.remove('active');
            }
        });
    }

   
    let dashboardPollingIntervals = [];

    // Function to start all dashboard polling
    function startDashboardPolling() {
      // Clear any existing intervals
      stopDashboardPolling();
      
      // Poll active projects count
      const activeProjectsInterval = setInterval(fetchActiveProjectsCount, 10000);
      dashboardPollingIntervals.push(activeProjectsInterval);
      
      // Poll pending reviews count
      const pendingReviewsInterval = setInterval(fetchPendingProjectsCount, 10000);
      dashboardPollingIntervals.push(pendingReviewsInterval);
      
      // Poll recent submissions
      const recentSubmissionsInterval = setInterval(fetchRecentSubmissions, 10000);
      dashboardPollingIntervals.push(recentSubmissionsInterval);
      
      // Poll upcoming deadlines
      const upcomingDeadlinesInterval = setInterval(fetchAndDisplayUpcomingDeadlines, 10000);
      dashboardPollingIntervals.push(upcomingDeadlinesInterval);
    }

    // Function to stop all dashboard polling
    function stopDashboardPolling() {
      dashboardPollingIntervals.forEach(interval => clearInterval(interval));
      dashboardPollingIntervals = [];
    }

    // Modify the existing event listeners for navigation
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const targetSectionId = this.getAttribute('section');
            
            // Remove active class from all links
            navLinks.forEach(navLink => {
                navLink.classList.remove('active');
            });
            
            // Add active class to clicked link
            this.classList.add('active');
            
            // If dashboard is clicked, reload the entire page
            if (targetSectionId === 'dashboard') {
                window.location.reload();
                return; // Exit the function early
            }
            
            // For other sections, continue with normal section switching
            sections.forEach(section => {
                if (section.id === targetSectionId) {
                    section.classList.remove('hidden');
                } else {
                    section.classList.add('hidden');
                }
            });
        });
    });

    // Set initial active state based on current section
    document.addEventListener('DOMContentLoaded', function() {
        const currentPath = window.location.pathname;
        
        // If we're on the dashboard page
        if (currentPath.includes('supervisor-dashboard.html')) {
            // Find the dashboard link and add active class
            const dashboardLink = document.querySelector('[section="dashboard"]');
            if (dashboardLink) {
                navLinks.forEach(link => link.classList.remove('active'));
                dashboardLink.classList.add('active');
            }
        }
    });

    // Add cleanup on page unload
    window.addEventListener('beforeunload', () => {
      stopDashboardPolling();
    });

     // Update user profile in dashboard
     function updateUserProfile() {
        const userProfileElement = document.getElementById('supervisor-profile');
        if (userProfileElement) {
            const supervisorName = localStorage.getItem('supervisorName');
            if (supervisorName) {
                userProfileElement.textContent = supervisorName;
            }
        }
    }

    // Call updateUserProfile when dashboard loads
    if (window.location.pathname.includes('../supervisor-dashboard.html')) {
        updateUserProfile();
        
        
    }


      /*** Authentication Check ***/
    function checkAuth() {
        const token = localStorage.getItem('token');
        if (!token) {
            // Redirect to login page if no token is found
            window.location.href = '../index.html';
        }
    }
  
         // Check authentication on dashboard page load
    if (window.location.pathname.includes('../supervisor-dashboard.html')) {
        checkAuth();
    }

    /*** Logout Functionality ***/
    const logoutLink = document.getElementById('logout-link');
    if (logoutLink) {
        logoutLink.addEventListener('click', (e) => {
            e.preventDefault();
            if (confirm('Are you sure you want to log out?')) {
                localStorage.removeItem('token');
                localStorage.removeItem('supervisorName');
                localStorage.removeItem('supervisorUnit');
                localStorage.removeItem('supervisorId');
                localStorage.removeItem('supervisorEmail');
                window.location.href = '../index.html';
            }
        });
    }

    // Handle sidebar navigation
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const targetSectionId = this.getAttribute('section');
            
            

            // Show/hide sections
            sections.forEach(section => {
                if (section.id === targetSectionId) {
                    section.classList.remove('hidden');
                } else {
                    section.classList.add('hidden');
                }
            });
        });
    });

  /// dashboard section

  //fetch active projects
  function fetchActiveProjectsCount() {
    const supervisorUnit = localStorage.getItem('supervisorUnit'); // Get supervisor's unit from local storage

    if (!supervisorUnit) {
        console.error('Supervisor unit not found in local storage.');
        return;
    }

    fetch(`${URL}/api/active-projects-count?unit=${supervisorUnit}`, {
        headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
    })
    .then(response => response.json())
    .then(data => {
        const activeProjectsCountElement = document.getElementById('active-projects-count');
        activeProjectsCountElement.textContent = data.activeProjectsCount;  // Update the count in the HTML
    })
    .catch(error => console.error('Error fetching active projects count:', error));
}

// Fetch active projects count
fetchActiveProjectsCount();


  //fetch pending projects
  function fetchPendingProjectsCount() {
    const supervisorUnit = localStorage.getItem('supervisorUnit'); // Get supervisor's unit from local storage

    if (!supervisorUnit) {
        console.error('Supervisor unit not found in local storage.');
        return;
    }

    fetch(`${URL}/api/pending-projects-count?unit=${supervisorUnit}`, {
        headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
    })
    .then(response => response.json())
    .then(data => {
        const pendingReviewsCountElement = document.getElementById('pending-reviews-count');
        pendingReviewsCountElement.textContent = data.pendingProjectsCount;  // Update the count in the HTML
    })
    .catch(error => console.error('Error fetching pending projects count:', error));
}

 // Fetch pending projects count
 fetchPendingProjectsCount();


  // fetch recent submissions

  function fetchRecentSubmissions() {
    const supervisorUnit = localStorage.getItem('supervisorUnit'); // Get supervisor's unit from local storage

    if (!supervisorUnit) {
        console.error('Supervisor unit not found in local storage.');
        return;
    }

    fetch(`${URL}/api/recent-submissions?unit=${supervisorUnit}`, {
        headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
    })
    .then(response => response.json())
    .then(submissions => {
        const recentSubmissionsTable = document.querySelector('#recent-submissions-table tbody');
        recentSubmissionsTable.innerHTML = ''; // Clear previous entries

        submissions.forEach(submission => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td class="py-2">${submission.student.name}</td>
                <td>${submission.projectTitle}</td>
                <td>Milestone ${submission.milestoneNumber}</td>
                <td>${new Date(submission.submittedAt).toLocaleDateString()}</td>
               
            `;
            recentSubmissionsTable.appendChild(row);
        });
    })
    .catch(error => console.error('Error fetching recent submissions:', error));
}

// Fetch recent submissions when the page loads
fetchRecentSubmissions();
  
// upcoming deadline dashboard part
function fetchAndDisplayUpcomingDeadlines() {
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
    const currentDate = new Date();
    const upcomingDeadlines = milestones
      .filter(milestone => new Date(milestone.deadlineDate) > currentDate)
      .sort((a, b) => new Date(a.deadlineDate) - new Date(b.deadlineDate))
      .slice(0, 3); // Show top 3 upcoming deadlines

    const deadlinesList = document.getElementById('upcoming-deadlines-list');
    deadlinesList.innerHTML = ''; // Clear existing deadlines

    if (upcomingDeadlines.length === 0) {
      deadlinesList.innerHTML = `
        <div class="text-center py-6 bg-gray-50 rounded-lg">
          <p class="text-gray-500">No upcoming deadlines</p>
        </div>`;
      return;
    }

    upcomingDeadlines.forEach(deadline => {
      const deadlineDate = new Date(deadline.deadlineDate);
      const daysUntil = Math.ceil((deadlineDate - currentDate) / (1000 * 60 * 60 * 24));
      
      // Format the date and time
      const formattedDate = deadlineDate.toLocaleDateString('en-GB', {
        weekday: 'long',
        day: '2-digit',
        month: 'long',
        year: 'numeric'
      });
      
      const formattedTime = deadlineDate.toLocaleTimeString('en-GB', {
        hour: '2-digit',
        minute: '2-digit'
      });

      // Determine urgency class based on days remaining
      let urgencyClass = '';
      let timeLeftClass = '';
      if (daysUntil <= 3) {
        urgencyClass = 'bg-red-50 border-red-200';
        timeLeftClass = 'text-red-600';
      } else if (daysUntil <= 7) {
        urgencyClass = 'bg-yellow-50 border-yellow-200';
        timeLeftClass = 'text-yellow-600';
      } else {
        urgencyClass = 'bg-green-50 border-green-200';
        timeLeftClass = 'text-green-600';
      }

      const deadlineCard = document.createElement('div');
      deadlineCard.className = `${urgencyClass} p-4 rounded-lg border transition-all duration-300 hover:shadow-md`;
      deadlineCard.innerHTML = `
        <div class="flex justify-between items-start">
          <div class="flex-1">
            <h3 class="font-semibold text-gray-900 mb-1">
              ${deadline.milestone}
            </h3>
            <div class="space-y-1">
              <p class="text-sm text-gray-600">
                <span class="font-medium">Due:</span> ${formattedDate} at ${formattedTime}
              </p>
              <p class="text-sm text-gray-600">
                <span class="font-medium">Office Hours:</span> ${deadline.officeHours}
              </p>
            </div>
          </div>
          <div class="ml-4 text-right">
            <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-medium ${timeLeftClass} bg-opacity-10">
              ${daysUntil === 1 ? '1 day left' : `${daysUntil} days left`}
            </span>
          </div>
        </div>
      `;

      deadlinesList.appendChild(deadlineCard);
    });
  })
  .catch(error => {
    console.error('Error fetching milestone deadlines:', error);
    const deadlinesList = document.getElementById('upcoming-deadlines-list');
    deadlinesList.innerHTML = `
      <div class="text-center py-6 bg-red-50 rounded-lg">
        <p class="text-red-500">Error loading deadlines</p>
      </div>`;
  });
}



// Call this function when the dashboard loads

    fetchAndDisplayUpcomingDeadlines();


// Fetch all milestone submissions for the supervisor's unit
// Update the fetchAllSubmissions function in supervisor-script.js
function fetchAllSubmissions() {
  const supervisorUnit = localStorage.getItem('supervisorUnit');

  if (!supervisorUnit) {
    console.error('Supervisor unit not found in local storage.');
    return;
  }

  fetch(`${URL}/api/all-submissions?unit=${supervisorUnit}`, {
    headers: {
      'Authorization': `Bearer ${localStorage.getItem('token')}`
    }
  })
  .then(response => response.json())
  .then(submissions => {
    const submissionsList = document.getElementById('submissions-list');
    
    // Remove the "no submissions" message if it exists
    const noSubmissionsRow = submissionsList.querySelector('tr:only-child td[colspan="7"]');
    if (noSubmissionsRow && submissions.length > 0) {
      noSubmissionsRow.parentElement.remove();
    }

    const existingRows = Array.from(submissionsList.children);
    const existingIds = new Set(existingRows.map(row => row.dataset.submissionId));

    // Filter out new submissions
    const newSubmissions = submissions.filter(submission => !existingIds.has(submission._id));

    // Sort submissions by submission date in ascending order (oldest first)
    newSubmissions.sort((a, b) => new Date(a.submittedAt) - new Date(b.submittedAt));

    // Append only new submissions at the bottom
    newSubmissions.forEach(submission => {
      const row = document.createElement('tr');
      row.dataset.submissionId = submission._id;
      
      const submissionDate = new Date(submission.submittedAt).toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });

      row.innerHTML = `
        <td class="p-2 border">${submission.student.name}</td>
        <td class="p-2 border">${submission.student.admissionNumber}</td>
        <td class="p-2 border">${submission.projectTitle}</td>
        <td class="p-2 border">Milestone ${submission.milestoneNumber}</td>
        <td class="p-2 border">${submission.submissionType}</td>
        <td class="p-2 border">${submissionDate}</td>
        <td class="p-2 border">
          <button class="review-submission bg-blue-500 hover:bg-blue-600 text-white font-bold py-1 px-2 rounded text-sm" 
                  data-id="${submission._id}">
            Review
          </button>
        </td>
      `;
      
      submissionsList.appendChild(row);

      //  event listener to the new review button
      const reviewButton = row.querySelector('.review-submission');
      reviewButton.addEventListener('click', function() {
        const submissionId = this.getAttribute('data-id');
        openReviewSection(submissionId);
      });
    });

    // Only show "no submissions" message if there are no submissions at all
    if (submissionsList.children.length === 0) {
      const emptyRow = document.createElement('tr');
      emptyRow.innerHTML = `
        <td colspan="7" class="p-4 text-center text-gray-500">
          No submissions available for review
        </td>
      `;
      submissionsList.appendChild(emptyRow);
    }

    // Apply current search and filter
    filterAndSearchSubmissions();
  })
  .catch(error => console.error('Error fetching unreviewed submissions:', error));
}

function filterAndSearchSubmissions() {
  const searchTerm = document.getElementById('search-submissions').value.toLowerCase();
  const filterValue = document.getElementById('filter-submissions').value;
  const submissionsList = document.getElementById('submissions-list');
  const rows = submissionsList.getElementsByTagName('tr');

  for (const row of rows) {
    let showRow = true;
    const studentName = row.cells[0]?.textContent.toLowerCase() || '';
    const admissionNumber = row.cells[1]?.textContent.toLowerCase() || '';
    const projectTitle = row.cells[2]?.textContent.toLowerCase() || '';
    const submissionType = row.cells[4]?.textContent.toLowerCase() || '';

    // Apply search filter
    const matchesSearch = studentName.includes(searchTerm) ||
                         admissionNumber.includes(searchTerm) ||
                         projectTitle.includes(searchTerm);

    // Apply dropdown filter
    const matchesFilter = filterValue === 'all' ||
                         (filterValue === 'new' && submissionType.includes('new')) ||
                         (filterValue === 'correction' && submissionType.includes('correction'));

    showRow = matchesSearch && matchesFilter;
    row.style.display = showRow ? '' : 'none';
  }

  // Show "no results" message if no matches
  const visibleRows = Array.from(rows).some(row => row.style.display !== 'none');
  const noResultsRow = submissionsList.querySelector('.no-results');
  
  if (!visibleRows) {
    if (!noResultsRow) {
      const newRow = document.createElement('tr');
      newRow.className = 'no-results';
      newRow.innerHTML = `
        <td colspan="7" class="text-center py-4 text-gray-500">
          No submissions match your search criteria
        </td>
      `;
      submissionsList.appendChild(newRow);
    }
  } else if (noResultsRow) {
    noResultsRow.remove();
  }
}


// Update how often you want to check for new submissions (e.g., every 30 seconds)
let submissionsInterval;

function startSubmissionsPolling() {
  // Initial fetch
  fetchAllSubmissions();
  
  // Set up interval for subsequent fetches
  submissionsInterval = setInterval(fetchAllSubmissions, 5000); // 10 seconds
}

function stopSubmissionsPolling() {
  if (submissionsInterval) {
    clearInterval(submissionsInterval);
  }
}

// Update the review submissions link click handler
const reviewSubmissionsLink = document.getElementById('review-submissions-link');
if (reviewSubmissionsLink) {
    reviewSubmissionsLink.addEventListener('click', function() {
        startSubmissionsPolling();
        
        //  event listeners for search and filter
        const searchInput = document.getElementById('search-submissions');
        const filterSelect = document.getElementById('filter-submissions');
        
        // Debounce the search to improve performance
        let searchTimeout;
        searchInput.addEventListener('input', () => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(filterAndSearchSubmissions, 300);
        });
        
        filterSelect.addEventListener('change', filterAndSearchSubmissions);
    });
}

//  cleanup when leaving the review submissions section
document.querySelectorAll('.sidebar-link').forEach(link => {
    if (link.id !== 'review-submissions-link') {
        link.addEventListener('click', stopSubmissionsPolling);
    }
});


    
    
    



// Function to open and populate the review section

function openReviewSection(submissionId) {
  // Show loading overlay
  loadingOverlay.classList.remove('hidden');
   
  // Save the current submission ID to local storage
  localStorage.setItem('currentReviewSubmissionId', submissionId);

  document.getElementById('review-submissions').classList.add('hidden');
  document.getElementById('review-section').classList.remove('hidden');

  fetch(`${URL}/api/all-submissions/${submissionId}`, {
      headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
  })
  .then(response => response.json())
  .then(submission => {
      // Update student information
      const studentInfo = document.getElementById('student-details');
      studentInfo.innerHTML = `
          <p><strong>Name:</strong> ${submission.student.name}</p>
          <p><strong>Admission Number:</strong> ${submission.student.admissionNumber}</p>
          <p><strong>Project Title:</strong> ${submission.projectTitle}</p>
          <p><strong>Milestone:</strong> ${submission.milestoneNumber}</p>
          <p><strong>Submission Type:</strong> ${submission.submissionType}</p>
          <p><strong>Unit:</strong> ${submission.unit}</p>
      `;

    // Store the current submission for use in other functions
    currentSubmission = submission;

    // Hide the "Find New Topic" button if the milestone number is 2 or above
    if (currentSubmission.milestoneNumber >= 2) {
        document.getElementById('find-new-topic').style.display = 'none';
    } else {
        document.getElementById('find-new-topic').style.display = 'block';
    }


        // Store the current submission for use in other functions
        currentSubmission = submission;


        // Clear the feedback textarea
        document.getElementById('feedback-input').value = '';

          

        // Load and display the PDF document
         
// Fetch document URL
fetch(`${URL}/api/get-document/${submissionId}`, {
  headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
})
.then(response => response.json())
.then(data => {
  const iframe = document.getElementById('document-preview');
  iframe.src = data.documentUrl;
  // Hide loading overlay
  loadingOverlay.classList.add('hidden');
})
.catch(error => console.error('Error fetching document URL:', error));






  
        //  event listeners to buttons
      document.getElementById('find-new-topic').addEventListener('click', () => {
    // Show loading overlay
    loadingOverlay.classList.remove('hidden');
    handleFindNewTopic(submissionId);
});

document.getElementById('approve-submission').addEventListener('click', () => {
    // Show loading overlay
    loadingOverlay.classList.remove('hidden');
    handleApproveSubmission(submissionId);
});

document.getElementById('see-me').addEventListener('click', () => {
    // Show loading overlay
    loadingOverlay.classList.remove('hidden');
    handleSeeMe(submissionId);
});

document.getElementById('send-feedback').addEventListener('click', () => {
    // Show loading overlay
    loadingOverlay.classList.remove('hidden');
    handleSendFeedback(submissionId);
});

document.getElementById('close-review').addEventListener('click', () => {
    
    closeReviewSection();
});


        // Fetch and display the previous feedback
        fetchPreviousFeedback(submission.student._id)
    })
    .catch(error => console.error('Error fetching submission details:', error));
}

// Fetch the latest feedback for a student
function fetchPreviousFeedback(studentId) {
  fetch(`${URL}/api/previous-feedback/${studentId}`, {
      headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
  })
  .then(response => response.json())
  .then(feedback => {
      if (feedback) {
          document.getElementById('previous-comments').textContent = feedback.feedback;
      } else {
          document.getElementById('previous-comments').textContent = 'No previous feedback available.';
      }
  })
  .catch(error => console.error('Error fetching previous feedback:', error));
}

function handleFindNewTopic(submissionId) {
  const feedbackInput = document.getElementById('feedback-input');
  feedbackInput.value = "Your current project is not viable. Please find a new topic and resubmit your proposal.";
  saveReviewedProject(submissionId, 'find-new-topic');
}

function handleApproveSubmission(submissionId) {
  const feedbackInput = document.getElementById('feedback-input');
  feedbackInput.value = "Your submission has been approved. You may proceed to the next milestone.";
  saveReviewedProject(submissionId, 'approved');
}

function handleSendFeedback(submissionId) {
  const feedback = document.getElementById('feedback-input').value;
  if (!feedback.trim()) {
      alert('Please enter feedback before sending.');
      return;
  }
  saveReviewedProject(submissionId, 'Do correction');
}

function handleSeeMe(submissionId) {
  const feedbackInput = document.getElementById('feedback-input');
  feedbackInput.value = "Please see me in my office to discuss your project.";
  saveReviewedProject(submissionId, 'see-me');
}

// Update the closeReviewSection function to ensure proper cleanup
function closeReviewSection() {
  document.getElementById('review-section').classList.add('hidden');
  document.getElementById('review-submissions').classList.remove('hidden');
  document.getElementById('feedback-input').value = ''; // Clear the feedback input
  document.getElementById('previous-comments').textContent = ''; // Clear previous comments
  document.getElementById('document-preview').src = ''; // Clear the document preview
  
  // Remove the submission ID from local storage
  localStorage.removeItem('currentReviewSubmissionId');
}

function saveReviewedProject(submissionId, status) {
  const feedback = document.getElementById('feedback-input').value;
  const supervisorId = localStorage.getItem('supervisorId');
  const currentSubmissionId = localStorage.getItem('currentReviewSubmissionId');

  // Verify we're saving to the correct submission
  if (submissionId !== currentSubmissionId) {
    return;
  }

  if (!feedback.trim()) {
      if (!isAlertShowing) {
          isAlertShowing = true;
          alert('Please enter feedback before saving the review.');
          setTimeout(() => { isAlertShowing = false; }, 100);
      }
      return;
  }

  // Show loading overlay
  const loadingOverlay = document.getElementById('loading-overlay');
  loadingOverlay.classList.remove('hidden');

  // First, fetch the current submission details
  fetch(`${URL}/api/all-submissions/${submissionId}`, {
      headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
  })
  .then(response => response.json())
  .then(submission => {
      // Create the review data with specific submission details
      const reviewData = {
          submissionId,
          supervisorId,
          feedback,
          status,
          milestoneNumber: submission.milestoneNumber,
          projectTitle: submission.projectTitle,
          studentId: submission.student._id,
          unit: submission.unit,
          submissionType: submission.submissionType
      };

      // Send the review
      return fetch(`${URL}/api/save-reviewed-project`, {
          method: 'POST',
          headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${localStorage.getItem('token')}`
          },
          body: JSON.stringify(reviewData)
      });
  })
  .then(response => response.json())
  .then(data => {
      // Hide loading overlay
      loadingOverlay.classList.add('hidden');
      if (!isAlertShowing) {
          isAlertShowing = true;
          alert(data.message);
          setTimeout(() => { isAlertShowing = false; }, 100);
      }
      
      // Remove the submission ID from local storage
      localStorage.removeItem('currentReviewSubmissionId');
      
      // Close the review section and update UI
      closeReviewSection();
      removeSubmissionFromList(submissionId);
      updateDashboardStats();
  })
  .catch(error => {
      // Hide loading overlay
      loadingOverlay.classList.add('hidden');
      console.error('Error saving review:', error);
      if (!isAlertShowing) {
          isAlertShowing = true;
          alert('An error occurred while saving the review. Please try again.');
          setTimeout(() => { isAlertShowing = false; }, 100);
      }
  });
}

// Function to remove the submission row from the list
function removeSubmissionFromList(submissionId) {
  const submissionsList = document.getElementById('submissions-list');
  const submissionRow = submissionsList.querySelector(`tr[data-submission-id="${submissionId}"]`);
  
  if (submissionRow) {
      submissionRow.remove();
      
      // Check if the list is empty after removal
      if (submissionsList.children.length === 0) {
          const emptyRow = document.createElement('tr');
          emptyRow.innerHTML = `
              <td colspan="7" class="p-4 text-center text-gray-500">
                  No submissions available for review
              </td>
          `;
          submissionsList.appendChild(emptyRow);
      }
  }
}

// Function to update dashboard statistics after review
function updateDashboardStats() {
  // Update pending reviews count
  fetchPendingProjectsCount();
  
  // Update recent submissions
  fetchRecentSubmissions();
  
  // Update any other dashboard elements that show submission counts
}













///Students projects section

// Fetch and display student projects with unique milestones
function fetchStudentProjects() {
  const supervisorUnit = localStorage.getItem('supervisorUnit'); // Get supervisor's unit from local storage

  if (!supervisorUnit) {
      console.error('Supervisor unit not found in local storage.');
      return;
  }

  fetch(`${URL}/api/student-projects?unit=${supervisorUnit}`, {
      headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
  })
  .then(response => response.json())
  .then(projects => {
      const projectList = document.getElementById('project-list');
      projectList.innerHTML = '';  // Clear any existing project rows

      projects.forEach(project => {
          const row = document.createElement('tr');
          row.innerHTML = `
              <td class="p-2">${project.student.name}</td> <!-- Student name -->
              <td class="p-2">${project.projectTitle}</td> <!-- Project title -->
              <td class="p-2">Milestone ${project.latestMilestone}</td> <!-- Latest milestone progress -->
          `;
          projectList.appendChild(row);
      });
  })
  .catch(error => console.error('Error fetching student projects:', error));
}

// Fetch student projects when the page loads
fetchStudentProjects();
  

///Milestone Management Section

/// Function to fetch and display milestone management data
function fetchMilestoneManagement() {
  const supervisorUnit = localStorage.getItem('supervisorUnit');
  const loadingOverlay = document.getElementById('loading-overlay');

  if (!supervisorUnit) {
    console.error('Supervisor unit not found in local storage.');
    return;
  }

  // Show loading overlay
  if (loadingOverlay) loadingOverlay.classList.remove('hidden');

  fetch(`${URL}/api/milestone-management?unit=${encodeURIComponent(supervisorUnit)}`, {
    headers: {
      'Authorization': `Bearer ${localStorage.getItem('token')}`,
      'Accept': 'application/json'
    }
  })
  .then(response => {
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    return response.json();
  })
  .then(milestones => {
    console.log('Received milestones:', milestones); // Debug log
    const tableBody = document.getElementById('milestone-management-table-body');
    
    if (!tableBody) {
      console.error('Table body element not found');
      return;
    }

    // Clear existing table content
    tableBody.innerHTML = '';

    // Handle case when milestones is empty
    if (!milestones || milestones.length === 0) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="4" class="px-6 py-4 text-center text-gray-500">
            No milestones defined yet. Use the form above to add milestones.
          </td>
        </tr>`;
      return;
    }

    // Sort milestones by milestone number
    milestones.sort((a, b) => a.milestoneNumber - b.milestoneNumber);

    // Create and append each row
    milestones.forEach(milestone => {
      const row = document.createElement('tr');
      row.className = 'hover:bg-gray-50';
      row.innerHTML = `
        <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
          ${milestone.milestoneNumber}
        </td>
        <td class="px-6 py-4 whitespace-wrap text-sm text-gray-900">
          ${milestone.milestoneName}
        </td>
        <td class="px-6 py-4 whitespace-wrap text-sm text-gray-500">
          ${milestone.description}
        </td>
        <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
          <button class="edit-milestone text-blue-600 hover:text-blue-900 mr-3" 
                  data-id="${milestone._id}">
            Edit
          </button>
          <button class="delete-milestone text-red-600 hover:text-red-900" 
                  data-id="${milestone._id}">
            Delete
          </button>
        </td>
      `;
      tableBody.appendChild(row);
    });

    //  event listeners to new buttons
    addMilestoneManagementListeners();
  })
  .catch(error => {
    console.error('Error fetching milestones:', error);
    const tableBody = document.getElementById('milestone-management-table-body');
    if (tableBody) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="4" class="px-6 py-4 text-center text-red-500">
            Error loading milestones: ${error.message}
          </td>
        </tr>`;
    }
  })
  .finally(() => {
    if (loadingOverlay) {
      loadingOverlay.classList.add('hidden');
    }
  });
}

// Function to refresh the table after successful form submission
function refreshMilestonesTable() {
  // Clear form
  const form = document.getElementById('milestone-management-form');
  if (form) {
      form.reset();
      // Reset any form state
      form.removeAttribute('data-editing-id');
      const submitButton = form.querySelector('button[type="submit"]');
      if (submitButton) {
          submitButton.textContent = 'Save Milestone';
      }
  }
  
  // Fetch updated data
  fetchMilestoneManagement();
}

// Update the form submission handler to call refresh
const milestoneManagementForm = document.getElementById('milestone-management-form');
if (milestoneManagementForm) {
  milestoneManagementForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const loadingOverlay = document.getElementById('loading-overlay');
    loadingOverlay.classList.remove('hidden');

    const formData = {
      milestoneNumber: parseInt(document.getElementById('milestone-number').value),
      milestoneName: document.getElementById('milestone-name').value,
      description: document.getElementById('milestone-description').value,
      unit: localStorage.getItem('supervisorUnit')
    };

    try {
      // Check if we're editing an existing milestone
      const editingId = milestoneManagementForm.getAttribute('data-editing-id');
      const url = editingId 
        ? `${URL}/api/milestone-management/${editingId}`
        : `${URL}/api/milestone-management`;
      const method = editingId ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method: method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(formData)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to save milestone');
      }

      // Show success message
      alert(data.message || 'Milestone saved successfully');
      
      // Clear form and reset editing state
      milestoneManagementForm.reset();
      milestoneManagementForm.removeAttribute('data-editing-id');
      
      // Reset submit button text
      const submitButton = milestoneManagementForm.querySelector('button[type="submit"]');
      if (submitButton) {
        submitButton.textContent = 'Save Milestone';
      }
      
      // Refresh the table
      fetchMilestoneManagement();
    } catch (error) {
      console.error('Error saving milestone:', error);
      alert(error.message);
    } finally {
      loadingOverlay.classList.add('hidden');
    }
  });
}

// Update the editMilestone function
function editMilestone(milestoneId) {
  const loadingOverlay = document.getElementById('loading-overlay');
  loadingOverlay.classList.remove('hidden');

  fetch(`${URL}/api/milestone-management/${milestoneId}`, {
    headers: {
      'Authorization': `Bearer ${localStorage.getItem('token')}`
    }
  })
  .then(response => response.json())
  .then(milestone => {
    const form = document.getElementById('milestone-management-form');
    
    // Set form values
    document.getElementById('milestone-number').value = milestone.milestoneNumber;
    document.getElementById('milestone-name').value = milestone.milestoneName;
    document.getElementById('milestone-description').value = milestone.description;
    
    // Set editing state
    form.setAttribute('data-editing-id', milestoneId);
    
    // Change submit button text
    const submitButton = form.querySelector('button[type="submit"]');
    if (submitButton) {
      submitButton.textContent = 'Update Milestone';
    }

    // Scroll to form
    form.scrollIntoView({ behavior: 'smooth' });
  })
  .catch(error => {
    console.error('Error fetching milestone details:', error);
    alert('Failed to load milestone details');
  })
  .finally(() => {
    loadingOverlay.classList.add('hidden');
  });
}

// Make sure the addMilestoneManagementListeners function is updated
function addMilestoneManagementListeners() {
  // Edit button listeners
  document.querySelectorAll('.edit-milestone').forEach(button => {
    button.addEventListener('click', function() {
      const milestoneId = this.getAttribute('data-id');
      editMilestone(milestoneId);
    });
  });

  // Delete button listeners
  document.querySelectorAll('.delete-milestone').forEach(button => {
    button.addEventListener('click', function() {
      const milestoneId = this.getAttribute('data-id');
      if (confirm('Are you sure you want to delete this milestone?')) {
        deleteMilestone(milestoneId);
      }
    });
  });
}

// clear form function
function clearMilestoneForm() {
  const form = document.getElementById('milestone-management-form');
  if (form) {
    form.reset();
    form.removeAttribute('data-editing-id');
    const submitButton = form.querySelector('button[type="submit"]');
    if (submitButton) {
      submitButton.textContent = 'Save Milestone';
    }
  }
}

//  event listener for clear form button if it exists
const clearFormButton = document.getElementById('clear-milestone-form');
if (clearFormButton) {
  clearFormButton.addEventListener('click', (e) => {
    e.preventDefault();
    clearMilestoneForm();
  });
}
// Function to add event listeners to milestone management buttons
function addMilestoneManagementListeners() {
  // Edit button listeners
  document.querySelectorAll('.edit-milestone').forEach(button => {
      button.addEventListener('click', function() {
          const milestoneId = this.getAttribute('data-id');
          editMilestoneManagement(milestoneId);
      });
  });

  // Delete button listeners
  document.querySelectorAll('.delete-milestone').forEach(button => {
      button.addEventListener('click', function() {
          const milestoneId = this.getAttribute('data-id');
          deleteMilestoneManagement(milestoneId);
      });
  });
}

// Function to edit milestone
async function editMilestoneManagement(milestoneId) {
  const loadingOverlay = document.getElementById('loading-overlay');
  loadingOverlay.classList.remove('hidden');

  try {
      const response = await fetch(`${URL}/api/milestone-management/${milestoneId}`, {
          headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
      });

      if (!response.ok) {
          throw new Error('Failed to fetch milestone details');
      }

      const milestone = await response.json();
      document.getElementById('milestone-number').value = milestone.milestoneNumber;
      document.getElementById('milestone-name').value = milestone.milestoneName;
      document.getElementById('milestone-description').value = milestone.description;
      
      milestoneManagementForm.setAttribute('data-editing-id', milestoneId);
      const submitButton = milestoneManagementForm.querySelector('button[type="submit"]');
      submitButton.textContent = 'Update Milestone';

      // Scroll to form
      milestoneManagementForm.scrollIntoView({ behavior: 'smooth' });
  } catch (error) {
      console.error('Error fetching milestone details:', error);
      alert('Failed to load milestone details');
  } finally {
      loadingOverlay.classList.add('hidden');
  }
}

// Function to delete milestone
async function deleteMilestoneManagement(milestoneId) {
  if (!confirm('Are you sure you want to delete this milestone? This action cannot be undone.')) {
      return;
  }

  const loadingOverlay = document.getElementById('loading-overlay');
  loadingOverlay.classList.remove('hidden');

  try {
      const response = await fetch(`${URL}/api/milestone-management/${milestoneId}`, {
          method: 'DELETE',
          headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
      });

      if (!response.ok) {
          throw new Error('Failed to delete milestone');
      }

      const data = await response.json();
      alert(data.message);
      fetchMilestoneManagement();
  } catch (error) {
      console.error('Error deleting milestone:', error);
      alert('Failed to delete milestone');
  } finally {
      loadingOverlay.classList.add('hidden');
  }
}

//  event listener for the milestone management link
document.getElementById('milestone-management-link').addEventListener('click', () => {
  // Hide all sections
  document.querySelectorAll('.section').forEach(section => {
      section.classList.add('hidden');
  });
  
  // Show milestone management section
  document.getElementById('milestone-management').classList.remove('hidden');
  
  // Fetch milestone data
  fetchMilestoneManagement();
});

// Form validation
document.getElementById('milestone-number').addEventListener('input', function() {
  const value = parseInt(this.value);
  if (value < 1 || value > 5) {
      this.setCustomValidity('Milestone number must be between 1 and 5');
  } else {
      this.setCustomValidity('');
  }
});

// Initialize tooltips or any other UI enhancements
function initializeMilestoneManagementUI() {
  const numberInput = document.getElementById('milestone-number');
  const nameInput = document.getElementById('milestone-name');
  const descriptionInput = document.getElementById('milestone-description');

  //  UI enhancements, tooltips, or validation 
  numberInput.title = 'Enter a number between 1 and 5';
  nameInput.title = 'Enter the milestone name';
  descriptionInput.title = 'Enter a detailed description of the milestone';
}

// Call this when the page loads
document.addEventListener('DOMContentLoaded', initializeMilestoneManagementUI);



  ///Milestone Deadline section

   // Fetch and display milestone deadlines based on supervisor ID
function fetchMilestoneDeadlines() {
  const supervisorUnit = localStorage.getItem('supervisorUnit');
 

  fetch(`${URL}/api/milestone-deadlines?unit=${supervisorUnit}`, {
    headers: {
      'Authorization': `Bearer ${localStorage.getItem('token')}`
    }
  })
  .then(response => {
    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`);
    }
    return response.json();
  })
  .then(milestones => {
    console.log('Milestones fetched:', milestones);
    const tableBody = document.getElementById('milestones-table-body');
    tableBody.innerHTML = '';  // Clear the table before adding new rows

    if (!Array.isArray(milestones) || milestones.length === 0) {
      tableBody.innerHTML = '<tr><td colspan="5" class="text-center p-4">No milestones available</td></tr>';
      return;
    }

    milestones.forEach(milestone => {
      const row = document.createElement('tr');
      row.innerHTML = `
        <td class="border px-4 py-2">${milestone.milestone}</td>
        <td class="border px-4 py-2">${new Date(milestone.startDate).toLocaleDateString('en-GB', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric'
        })}</td>
        <td class="border px-4 py-2">${new Date(milestone.deadlineDate).toLocaleDateString('en-GB', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric'
        })}</td>
        <td class="border px-4 py-2">${milestone.officeHours}</td>
        <td class="border px-4 py-2">
          <button  class="bg-yellow-500 text-white px-2 py-1 rounded text-sm hover:bg-yellow-600" data-id="${milestone._id}" data-action="edit">Edit</button>
          <button class="bg-red-500 text-white px-2 py-1 rounded text-sm hover:bg-red-600" data-id="${milestone._id}" data-action="delete">Delete</button>
        </td>
      `;
      tableBody.appendChild(row);
    });

    //  functionality for Edit and Delete buttons
    document.querySelectorAll('button[data-id]').forEach(button => {
      const action = button.getAttribute('data-action');
      const milestoneId = button.getAttribute('data-id');
      button.addEventListener('click', () => {
        if (action === 'edit') {
          openEditForm(milestoneId);
        } else if (action === 'delete') {
          deleteMilestone(milestoneId);
        }
      });
    });
    
  })
  .catch(error => console.error('Error fetching milestone deadlines:', error));
}

// Delete milestone deadline
function deleteMilestone(milestoneId) {
  fetch(`${URL}/api/milestone-deadlines/${milestoneId}`, {
    method: 'DELETE',
    headers: {
      'Authorization': `Bearer ${localStorage.getItem('token')}`
    }
  })
  .then(response => response.json())
  .then(data => {
    alert(data.message);
    fetchMilestoneDeadlines();  // Refresh the list after deletion
  })
  .catch(error => console.error('Error deleting milestone:', error));
}

// Open the edit form with the selected milestone data
function openEditForm(milestoneId) {
  fetch(`${URL}/api/milestone-deadlines/${milestoneId}`, {
    headers: {
      'Authorization': `Bearer ${localStorage.getItem('token')}`
    }
  })
  .then(response => {
    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`);
    }
    return response.json();
  })
  .then(milestone => {
    // Populate the form fields with the milestone data
    document.getElementById('milestone-select').value = milestone.milestone;
    document.getElementById('start-date').value = new Date(milestone.startDate).toISOString().split('T')[0];
    document.getElementById('deadline-date').value = new Date(milestone.deadlineDate).toISOString().split('T')[0];
    document.getElementById('office-hours').value = milestone.officeHours;
    document.getElementById('milestone-form').setAttribute('data-edit-id', milestoneId);

    // Scroll to the form for editing
    document.getElementById('milestone-form').scrollIntoView({ behavior: 'smooth' });
  })
  .catch(error => {
    console.error('Error fetching milestone for editing:', error);
    alert('Failed to load milestone data. Please try again.');
  });
}

// Add or update a milestone deadline
const milestoneForm = document.getElementById('milestone-form');
if (milestoneForm) {
  milestoneForm.addEventListener('submit', function(e) {
    e.preventDefault();

    const milestone = document.getElementById('milestone-select').value;
    const startDate = document.getElementById('start-date').value;
    const deadlineDate = document.getElementById('deadline-date').value;
    const officeHours = document.getElementById('office-hours').value;
    const supervisorId = localStorage.getItem('supervisorId');  
    const unit = localStorage.getItem('supervisorUnit'); 
    const editId = milestoneForm.getAttribute('data-edit-id');

    const url = editId ? `${URL}/api/milestone-deadlines/${editId}` : `${URL}/api/milestone-deadlines`;
    const method = editId ? 'PUT' : 'POST';

    fetch(url, {
      method: method,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify({
        milestone,
        startDate,
        deadlineDate,
        officeHours,
        supervisorId,
        unit
      })
    })
    .then(response => response.json())
    .then(data => {
      alert(data.message);
      milestoneForm.reset();
      milestoneForm.removeAttribute('data-edit-id');  // Remove the edit attribute after submission
      fetchMilestoneDeadlines();  // Refresh the list after adding or editing a milestone
    })
    .catch(error => console.error(`Error ${editId ? 'updating' : 'adding'} milestone:`, error));
  });
}

fetchMilestoneDeadlines();




    ///Report Section
   // Fetch approved milestones count for supervisor's unit
function fetchApprovedMilestoneCounts() {
  const supervisorUnit = localStorage.getItem('supervisorUnit'); // Get supervisor's unit from localStorage

  if (!supervisorUnit) {
    console.error('Supervisor unit not found in local storage.');
    return;
  }

  fetch(`${URL}/api/milestones-approved-count?unit=${supervisorUnit}`, {
    headers: {
      'Authorization': `Bearer ${localStorage.getItem('token')}`
    }
  })
  .then(response => response.json())
  .then(approvedCounts => {
    // Iterate through each milestone and update the corresponding HTML element
    approvedCounts.forEach(item => {
      const milestoneElement = document.getElementById(`milestone${item._id}-approved`);
      if (milestoneElement) {
        milestoneElement.textContent = item.count;
      }
    });
  })
  .catch(error => console.error('Error fetching approved milestone counts:', error));
}

// Call this function on page load
fetchApprovedMilestoneCounts();

    
 //downloading the milestones
 function setupReportDownloads() {
  for (let i = 1; i <= 5; i++) {
    const downloadBtn = document.getElementById(`download-report-btn-${i}`);
    const reportTypeSelect = document.getElementById(`report-type-${i}`);

    if (downloadBtn && reportTypeSelect) {
      downloadBtn.addEventListener('click', function() {
        const milestoneNumber = this.getAttribute('data-milestone-number');
        const reportType = reportTypeSelect.value;
        downloadReport(milestoneNumber, reportType);
      });
    }
  }
}


///Downloading the report
function downloadReport(milestoneNumber, reportType) {
  const supervisorUnit = localStorage.getItem('supervisorUnit');
  const token = localStorage.getItem('token');
  const downloadBtn = document.getElementById(`download-report-btn-${milestoneNumber}`);
  
  if (!supervisorUnit || !token) {
    console.error('Supervisor unit or token not found in local storage.');
    alert('Authentication error. Please log in again.');
    return;
  }

  // Show loading state
  if (downloadBtn) {
    downloadBtn.disabled = true;
    const originalText = downloadBtn.textContent;
    downloadBtn.textContent = 'Generating Report...';
  }

  const url = reportType === 'approved' 
    ? `${URL}/api/download-approved-students?milestoneNumber=${milestoneNumber}&unit=${supervisorUnit}`
    : `${URL}/api/download-not-approved-students?milestoneNumber=${milestoneNumber}&unit=${supervisorUnit}`;

  fetch(url, {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  })
  .then(async response => {
    if (response.status === 404) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'NO_STUDENTS');
    }
    if (!response.ok) {
      throw new Error('Network response was not ok');
    }
    
    const contentType = response.headers.get('Content-Type');
    if (contentType && contentType.includes('application/json')) {
      // If we received JSON instead of a file, it's probably an error
      const jsonResponse = await response.json();
      throw new Error(jsonResponse.message || 'Error generating report');
    }
    
    return response.blob();
  })
  .then(blob => {
    if (blob.size === 0) {
      throw new Error('NO_STUDENTS');
    }

    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    a.download = `milestone${milestoneNumber}_${reportType}_students.xlsx`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);

    // Show success message
    const reportName = reportType === 'approved' ? 'approved students' : 'students yet to complete';
    alert(`Successfully downloaded list of ${reportName} for Milestone ${milestoneNumber}`);
  })
  .catch(error => {
    console.error('Error downloading report:', error);
    if (error.message === 'NO_STUDENTS') {
      if (reportType === 'approved') {
        alert(`No approved students found for Milestone ${milestoneNumber}`);
      } else {
        alert(`All students have completed Milestone ${milestoneNumber}`);
      }
    } else if (error.message.includes('Milestone')) {
      alert(error.message);
    } else {
      alert('Error downloading report. Please try again later.');
    }
  })
  .finally(() => {
    // Reset button state
    if (downloadBtn) {
      downloadBtn.disabled = false;
      downloadBtn.textContent = 'Download Report';
    }
  });
}

// Initialize the report downloads when the page loads

  setupReportDownloads();


  


// Function to open the edit modal with proper error handling
function openEditModal(milestoneId) {
  const loadingOverlay = document.getElementById('loading-overlay');
  loadingOverlay.classList.remove('hidden');
  const modal = document.getElementById('edit-milestone-modal');
  
  console.log('Fetching milestone data for ID:', milestoneId); // Debug log

  // First verify we have the required auth token
  const token = localStorage.getItem('token');
  if (!token) {
      console.error('No auth token found');
      loadingOverlay.classList.add('hidden');
      alert('Authentication error. Please log in again.');
      return;
  }

  // Get supervisor's unit
  const supervisorUnit = localStorage.getItem('supervisorUnit');
  if (!supervisorUnit) {
      console.error('No supervisor unit found');
      loadingOverlay.classList.add('hidden');
      alert('Supervisor unit not found. Please log in again.');
      return;
  }

  // Fetch the milestone data from the server
  fetch(`${URL}/api/milestone-deadlines/${milestoneId}`, {
      method: 'GET',
      headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
      }
  })
  .then(response => {
      if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
      }
      return response.json();
  })
  .then(milestone => {
      console.log('Received milestone data:', milestone); // Debug log

      // Store the current milestone ID being edited
      currentEditId = milestoneId;

      // Populate the modal form fields
      document.getElementById('modal-milestone-select').value = milestone.milestone;
      
      // Format dates properly
      const startDate = milestone.startDate ? new Date(milestone.startDate).toISOString().split('T')[0] : '';
      const deadlineDate = milestone.deadlineDate ? new Date(milestone.deadlineDate).toISOString().split('T')[0] : '';
      
      document.getElementById('modal-start-date').value = startDate;
      document.getElementById('modal-deadline-date').value = deadlineDate;
      document.getElementById('modal-office-hours').value = milestone.officeHours || '';

      // Show the modal
      modal.classList.remove('hidden');
      
      // Hide loading overlay
      loadingOverlay.classList.add('hidden');
  })
  .catch(error => {
      console.error('Error fetching milestone data:', error);
      loadingOverlay.classList.add('hidden');
      alert('Failed to load milestone data. Please try again.');
      modal.classList.add('hidden');
  });
}




// Update the save functionality
function handleEditFormSubmit(e) {
  e.preventDefault();
  
  const loadingOverlay = document.getElementById('loading-overlay');
  loadingOverlay.classList.remove('hidden');

  const formData = {
      milestone: document.getElementById('modal-milestone-select').value,
      startDate: document.getElementById('modal-start-date').value,
      deadlineDate: document.getElementById('modal-deadline-date').value,
      officeHours: document.getElementById('modal-office-hours').value,
      supervisorId: localStorage.getItem('supervisorId'),
      unit: localStorage.getItem('supervisorUnit')
  };

  // Validate the form data
  if (!formData.milestone || !formData.startDate || !formData.deadlineDate || !formData.officeHours) {
      loadingOverlay.classList.add('hidden');
      alert('Please fill in all fields');
      return;
  }

  fetch(`${URL}/api/milestone-deadlines/${currentEditId}`, {
      method: 'PUT',
      headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify(formData)
  })
  .then(response => {
      if (!response.ok) {
          throw new Error('Network response was not ok');
      }
      return response.json();
  })
  .then(data => {
      document.getElementById('edit-milestone-modal').classList.add('hidden');
      alert('Milestone updated successfully');
      fetchMilestoneDeadlines(); // Refresh the list
  })
  .catch(error => {
      console.error('Error updating milestone:', error);
      alert('Failed to update milestone. Please try again.');
  })
  .finally(() => {
      loadingOverlay.classList.add('hidden');
      currentEditId = null;
  });
}


document.addEventListener('DOMContentLoaded', function() {
  const modal = document.getElementById('edit-milestone-modal');
  const modalForm = document.getElementById('edit-milestone-modal-form');
  const closeButton = document.getElementById('modal-close-button');

  if (modalForm) {
      modalForm.addEventListener('submit', handleEditFormSubmit);
  }

  if (closeButton) {
      closeButton.addEventListener('click', function() {
          modal.classList.add('hidden');
          currentEditId = null;
      });
  }

  // Close modal when clicking outside
  if (modal) {
      modal.addEventListener('click', function(e) {
          if (e.target === modal) {
              modal.classList.add('hidden');
              currentEditId = null;
          }
      });
  }
});
    

});

///Function for the supervisor to change password

document.addEventListener('DOMContentLoaded', function () {
  const nameField = document.getElementById('supervisor-name');
  const emailField = document.getElementById('supervisor-email');
  const unitField = document.getElementById('supervisor-unit');

  // Retrieve student name and email from localStorage (if they were stored after login)
  const supervisorName = localStorage.getItem('supervisorName');
  const supervisorEmail = localStorage.getItem('supervisorEmail');
  const supervisorUnit = localStorage.getItem('supervisorUnit');

  // Populate the fields with student data
  if (supervisorName) {
      nameField.value = supervisorName;
  }
  
  if (supervisorEmail) {
      emailField.value = supervisorEmail;
  }

  if (supervisorUnit) {
    unitField.value = supervisorUnit;
}
});


document.getElementById('save-settings-btn').addEventListener('click', async function () {
  const newPassword = document.getElementById('new-password').value;
  const confirmPassword = document.getElementById('confirm-password').value;
  
  if (newPassword === "") {
      alert("Please enter a new password.");
      return;
  }
  if (confirmPassword === "") {
    alert("Please fill he confirm  password.");
    return;
}

  try {
      const token = localStorage.getItem('token');
      
      // Make the API request to change the password
      const response = await fetch(`${URL}/api/supervisors/change-password`, {
          method: 'PUT',
          headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ password: newPassword })
      });

      if (response.ok) {
          alert('Settings saved successfully!');
      } else {
          const data = await response.json();
          alert(`Error: ${data.message}`);
      }
  } catch (error) {
      console.error('Error changing password:', error);
      alert('An error occurred. Please try again.');
  }
});








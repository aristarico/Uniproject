const URL = 'https://uniproject-backend-ga0b.onrender.com'; //(backend base URL)

// Replace the existing API_BASE_URL with the new URL constant
const API_BASE_URL = URL;

document.addEventListener('DOMContentLoaded', function() {
    // Sidebar functionality
    const sidebar = document.getElementById('sidebar');
    const openSidebarBtn = document.getElementById('openSidebar');
    const closeSidebarBtn = document.getElementById('closeSidebar');
    loadProjectsData();
   
    if (openSidebarBtn) {
        openSidebarBtn.addEventListener('click', () => {
            sidebar.classList.remove('-translate-x-full');
        });
    }

    if (closeSidebarBtn) {
        closeSidebarBtn.addEventListener('click', () => {
            sidebar.classList.add('-translate-x-full');
        });
    }

     /*** Admin Login Functionality ***/
     const loginForm = document.getElementById('admin-login-form');
     if (loginForm) {
         loginForm.addEventListener('submit', function(e) {
             e.preventDefault();
 
             const username = document.getElementById('admin-username').value;
             const password = document.getElementById('admin-password').value;
 
             // Validate username and password
             if (username === 'admin' && password === 'admin') {
                 // Save a token in localStorage to simulate a login session
                 localStorage.setItem('token', 'adminToken');
 
                 // Redirect to the admin dashboard
                 window.location.href = '../admin-dashboard.html';
             } else {
                 alert('Invalid username or password');
             }
         });
     } 

   
     /*** Logout Functionality ***/
     const logoutLink = document.getElementById('logout-link');
     if (logoutLink) {
         logoutLink.addEventListener('click', (e) => {
             e.preventDefault();
             if (confirm('Are you sure you want to log out?')) {
                 localStorage.removeItem('token');                 window.location.href = '../index.html';
             }
         });
     }

    /*** Authentication Check ***/
    function checkAuth() {
        const token = localStorage.getItem('token');
        if (!token) {
            // Redirect to login page if no token is found
            window.location.href = 'index.html';
        }
    }

        // Check authentication on dashboard page load
        if (window.location.pathname.includes('../admin-dashboard.html')) {
            checkAuth();
        }

    // Sidebar navigation links
    const navLinks = document.querySelectorAll('.sidebar-link');
    const sections = document.querySelectorAll('.section');
    const sectionTitle = document.getElementById('section-title');

    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const targetSectionId = this.getAttribute('section');
            
            // Update active link and show the target section
            navLinks.forEach(l => l.classList.remove('active'));
            this.classList.add('active');
            sections.forEach(section => {
                section.id === targetSectionId ? section.classList.remove('hidden') : section.classList.add('hidden');
            });
        });
    });
    

   // Fetch the number of milestone submissions per day and display in the chart
function loadMilestoneSubmissionsPerDay() {
    fetch(`${URL}/api/milestone-submissions-per-day`)
        .then(response => response.json())
        .then(data => {
            // Prepare the labels (dates) and data (submissions count)
            const labels = [];
            const submissionsPerDay = [];

            data.forEach(submission => {
                labels.push(submission._id);  // Date (formatted as YYYY-MM-DD)
                submissionsPerDay.push(submission.totalSubmissions);  // Number of submissions on that date
            });

            // Update the chart with the number of milestone submissions per day
            const ctx = document.getElementById('projectChart').getContext('2d');
            new Chart(ctx, {
                type: 'line',
                data: {
                    labels: labels,  // Dates (YYYY-MM-DD)
                    datasets: [{
                        label: 'Milestone Submissions per Day',
                        data: submissionsPerDay,  // Number of submissions per day
                        borderColor: 'rgba(37, 99, 235, 0.8)',
                        backgroundColor: 'rgba(37, 99, 235, 0.2)',
                        tension: 0.1
                    }]
                },
                options: {
                    responsive: true,
                    scales: {
                        y: {
                            beginAtZero: true,
                            ticks: { color: 'rgba(55, 65, 81, 0.8)' }
                        },
                        x: {
                            ticks: { color: 'rgba(55, 65, 81, 0.8)' }
                        }
                    },
                    plugins: {
                        legend: {
                            labels: { color: 'rgba(55, 65, 81, 0.8)' }
                        }
                    }
                }
            });
        })
        .catch(error => console.error('Error fetching milestone submissions data:', error));
}

// Call this function when the page loads to initialize the chart
    loadMilestoneSubmissionsPerDay();




   
    ///Milestone completion card
    function loadMilestoneCompletionData() {
        fetch(`${URL}/api/milestone-completion`)
            .then(response => response.json())
            .then(data => {
                const milestoneCompletionContainer = document.getElementById('milestone-completion');
    
                // Check if the container exists
                if (!milestoneCompletionContainer) {
                    console.error('Milestone completion container not found!');
                    return;
                }
    
                // Ensure data exists
                if (!data || data.length === 0) {
                    milestoneCompletionContainer.innerHTML = '<p>No milestones found.</p>';
                    return;
                }
    
                // Map the fetched data into the required format for display
                milestoneCompletionContainer.innerHTML = data.map(milestone => `
                    <div class="bg-white rounded-lg shadow p-4">
                        <h4 class="font-semibold text-gray-700">Milestone ${milestone.milestoneNumber}</h4>
                        <div class="flex items-center h-1 mt-2">
                            <div class="w-full bg-gray-200 rounded-full h-2.5 mr-2">
                                <div class="bg-blue-600 h-2 rounded-full" style="width: ${(milestone.totalApproved / milestone.totalStudents) * 100}%"></div>
                            </div>
                            <span class="text-sm font-medium text-gray-700">
                                ${milestone.totalApproved}/${milestone.totalStudents} Approved
                            </span>
                        </div>
                    </div>
                `).join('');
            })
            .catch(error => console.error('Error fetching milestone completion data:', error));
    }
    
    // Call the function to load milestone completion data when the dashboard is loaded
  
        loadMilestoneCompletionData();
 
    
   
    
    
    

    // Section handling
    function showSection(sectionId) {
        sections.forEach(section => section.classList.add('hidden'));
        const activeSection = document.getElementById(sectionId);
        if (activeSection) {
            activeSection.classList.remove('hidden');
            sectionTitle.textContent = sectionId.charAt(0).toUpperCase() + sectionId.slice(1);
        }

        // Update active sidebar link
        navLinks.forEach(link => link.classList.remove('active'));
        const activeLink = document.querySelector(`.sidebar-link[section="${sectionId}"]`);
        if (activeLink) {
            activeLink.classList.add('active');
        }

        // Load section-specific data
        loadSectionData(sectionId);
    }

    function loadSectionData(sectionId) {
        switch(sectionId) {
            case 'dashboard': loadDashboardData(); break;
            case 'students': loadStudentsData(); break;
            case 'supervisors': loadSupervisorsData(); break;
            case 'projects': loadProjectsData(); break;
            case 'milestones': loadMilestonesData(); break;
            case 'assignments': loadAssignedStudents(); break;
        }
    }

    // Dashboard statistics
  // Fetch and display dashboard stats
  document.addEventListener('DOMContentLoaded', function () {
    // Load Dashboard Data
    loadDashboardData();
});

function loadDashboardData() {
    // Fetch total students
    fetch(`${URL}/api/total-students`)
        .then(response => response.json())
        .then(data => {
            document.querySelector('#dashboard .total-students p').textContent = data.totalStudents;
        })
        .catch(error => console.error('Error fetching total students:', error));

    // Fetch unique active projects
    fetch(`${URL}/api/unique-projects`)
        .then(response => response.json())
        .then(data => {
            document.querySelector('#dashboard .active-projects p').textContent = data.uniqueProjectsCount;
        })
        .catch(error => console.error('Error fetching active projects:', error));

    // Fetch completed projects (milestone 5)
    fetch(`${URL}/api/completed-projects`)
        .then(response => response.json())
        .then(data => {
            document.querySelector('#dashboard .completed-projects p').textContent = data.completedProjectsCount;
        })
        .catch(error => console.error('Error fetching completed projects:', error));

   // Fetch total supervisors
    fetch(`${URL}/api/total-supervisors`)
    .then(response => response.json())
    .then(data => {
        document.querySelector('#dashboard .total-supervisors p').textContent = data.totalSupervisors;
    })
    .catch(error => console.error('Error fetching total supervisors:', error));
}


    // Students table and functionality
    let studentsData = [];

    function loadStudentsData() {
        fetch(`${URL}/api/students`)
            .then(response => response.json())
            .then(data => {
                studentsData = data;
                populateStudentsTable();
            })
            .catch(error => console.error('Error fetching students:', error));
    }
    
    
    function populateStudentsTable() {
        const tableBody = document.querySelector('#students-table tbody');
        tableBody.innerHTML = ''; // Clear existing rows

        studentsData.forEach(student => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td class="py-2 px-4">${student.admissionNumber}</td>
                <td class="py-2 px-4">${student.name}</td>
                <td class="py-2 px-4">${student.email}</td>
                <td class="py-2 px-4">${student.unit}</td>
                <td class="py-2 px-4">
                    <button class="edit-student bg-blue-500 hover:bg-blue-600 text-white font-bold py-1 px-2 rounded mr-2" data-id="${student._id}">Edit</button>
                    <button class="delete-student bg-red-500 hover:bg-red-600 text-white font-bold py-1 px-2 rounded" data-id="${student._id}">Delete</button>
                </td>
            `;
            tableBody.appendChild(row);
        });

        // Update student count
        document.getElementById('student-count').textContent = studentsData.length;
    }
    
    //Edit student details
const editStudentModal = document.getElementById('edit-student-modal');
const editStudentForm = document.getElementById('edit-student-form');
const closeEditModalBtn = document.getElementById('close-edit-modal');


// Update the editStudent function
function editStudent(studentId) {
    const student = studentsData.find(s => s._id === studentId);
    if (student) {
        document.getElementById('edit-student-id').value = student._id;
        document.getElementById('edit-admission-number').value = student.admissionNumber;
        document.getElementById('edit-name').value = student.name;
        document.getElementById('edit-email').value = student.email;
        const unitSelect = document.getElementById('edit-unit');
        loadUnitsIntoSelect(unitSelect);
        // Set the current unit after options are loaded
        setTimeout(() => {
            unitSelect.value = student.unit;
        }, 100);
        editStudentModal.classList.remove('hidden');
    }
}

//  event listener for the edit form submission
editStudentForm.addEventListener('submit', function(e) {
    e.preventDefault();
    const studentId = document.getElementById('edit-student-id').value;
    const formData = new FormData(editStudentForm);
    const updatedStudentData = Object.fromEntries(formData.entries());

    fetch(`${URL}/api/students/${studentId}`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(updatedStudentData),
    })
    .then(response => {
        if (!response.ok) {
            throw new Error('Network response was not ok');
        }
        return response.json();
    })
    .then(data => {
        console.log('Student updated:', data);
        editStudentModal.classList.add('hidden');
        loadStudentsData(); // Refresh the students table
    })
    .catch((error) => {
        console.error('Error:', error);
        alert('An error occurred while updating the student.');
    });
});

//  event listener to close the edit modal
closeEditModalBtn.addEventListener('click', function() {
    editStudentModal.classList.add('hidden');
});

// Update the populateStudentsTable function to use the new edit functionality
function populateStudentsTable() {
    const tableBody = document.querySelector('#students-table tbody');
    tableBody.innerHTML = ''; // Clear existing rows

    studentsData.forEach(student => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td class="py-2 px-4">${student.admissionNumber}</td>
            <td class="py-2 px-4">${student.name}</td>
            <td class="py-2 px-4">${student.email}</td>
            <td class="py-2 px-4">${student.unit}</td>
            <td class="py-2 px-4">
                <button class="edit-student bg-blue-500 hover:bg-blue-600 text-white font-bold py-1 px-2 rounded mr-2" data-id="${student._id}">Edit</button>
                <button class="delete-student bg-red-500 hover:bg-red-600 text-white font-bold py-1 px-2 rounded" data-id="${student._id}">Delete</button>
            </td>
        `;
        tableBody.appendChild(row);
    });

    // Update student count
    document.getElementById('student-count').textContent = studentsData.length;
}
    
    //Delete student functionality
    function deleteStudent(studentId) {
        if (confirm('Are you sure you want to delete this student?')) {
            fetch(`${URL}/api/students/${studentId}`, { 
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                }
            })
            .then(response => {
                if (!response.ok) {
                    throw new Error('Network response was not ok');
                }
                return response.json();
            })
            .then(data => {
                console.log('Student deleted:', data);
                loadStudentsData(); // Refresh the table
            })
            .catch(error => {
                console.error('Error deleting student:', error);
                alert('An error occurred while deleting the student.');
            });
        }
    }
    
    // Event listeners for the table (Edit/Delete)
    document.getElementById('students-table').addEventListener('click', function(e) {
        if (e.target.classList.contains('edit-student')) {
            const studentId = e.target.getAttribute('data-id');
            editStudent(studentId);
        } else if (e.target.classList.contains('delete-student')) {
            const studentId = e.target.getAttribute('data-id');
            deleteStudent(studentId);
        }
    });

    // Search student functionality
    document.getElementById('student-search').addEventListener('input', function(e) {
        const searchTerm = e.target.value.toLowerCase();
        const filteredStudents = studentsData.filter(student => 
            student.name.toLowerCase().includes(searchTerm) ||
            student.email.toLowerCase().includes(searchTerm) ||
            student.unit.toLowerCase().includes(searchTerm)
        );
        
        populateFilteredStudents(filteredStudents);
    });
    
    function populateFilteredStudents(filteredStudents) {
        const tableBody = document.querySelector('#students-table tbody');
        tableBody.innerHTML = ''; // Clear existing rows
    
        filteredStudents.forEach(student => {
            const row = document.createElement('tr');
            row.innerHTML = `
                 <td class="py-2 px-4">${student.admissionNumber}</td>
            <td class="py-2 px-4">${student.name}</td>
            <td class="py-2 px-4">${student.email}</td>
            <td class="py-2 px-4">${student.unit}</td>
            <td class="py-2 px-4">
                <button class="edit-student bg-blue-500 hover:bg-blue-600 text-white font-bold py-1 px-2 rounded mr-2" data-id="${student._id}">Edit</button>
                <button class="delete-student bg-red-500 hover:bg-red-600 text-white font-bold py-1 px-2 rounded" data-id="${student._id}">Delete</button>
            </td>
            `;
            tableBody.appendChild(row);
        });
    
        document.getElementById('student-count').textContent = filteredStudents.length;
    }
    
    // Initial loading of students data
    loadStudentsData();
    
    // Add new student form submission
    const addStudentForm = document.getElementById('add-student-form');
    const addStudentModal = document.getElementById('add-student-modal');
    const closeModalButton = document.getElementById('close-modal');

    addStudentForm.addEventListener('submit', function(e) {
        e.preventDefault();
        const formData = new FormData(addStudentForm);
        const studentData = Object.fromEntries(formData.entries());

        fetch(`${URL}/api/students`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(studentData),
        })
        .then(response => response.json())
        .then(data => {
            console.log('Success:', data);
            alert(data.message);
            addStudentModal.classList.add('hidden');
            addStudentForm.reset();
            loadStudentsData(); // Assuming you have a function to reload the students table
        })
        .catch((error) => {
            console.error('Error:', error);
            alert('An error occurred while adding the student.');
        });
    });

    closeModalButton.addEventListener('click', function() {
        addStudentModal.classList.add('hidden');
        addStudentForm.reset();
    });

    // Function to load students data (you should implement this)
    function loadStudentsData() {
        fetch(`${URL}/api/students`)
            .then(response => response.json())
            .then(data => {
                const studentsTable = document.getElementById('students-table');
                studentsTable.innerHTML = ''; // Clear existing rows
                data.forEach(student => {
                    const row = document.createElement('tr');
                    row.innerHTML = `
                         <td class="py-2 px-4">${student.admissionNumber}</td>
            <td class="py-2 px-4">${student.name}</td>
            <td class="py-2 px-4">${student.email}</td>
            <td class="py-2 px-4">${student.unit}</td>
            <td class="py-2 px-4">
                <button class="edit-student bg-blue-500 hover:bg-blue-600 text-white font-bold py-1 px-2 rounded mr-2" data-id="${student._id}">Edit</button>
                <button class="delete-student bg-red-500 hover:bg-red-600 text-white font-bold py-1 px-2 rounded" data-id="${student._id}">Delete</button>
            </td>
                    `;
                    studentsTable.appendChild(row);
                });
                document.getElementById('student-count').textContent = data.length;
            })
            .catch(error => {
                console.error('Error fetching students:', error);
                alert('An error occurred while fetching students.');
            });
    }
    


         // Modal functionality
    
    const addStudentBtn = document.getElementById('add-student');
    const closeModalBtn = document.getElementById('close-modal');

    addStudentBtn.addEventListener('click', function() {
        addStudentModal.classList.remove('hidden');
    });

    closeModalBtn.addEventListener('click', function() {
        addStudentModal.classList.add('hidden');
    });



   

    // SUPERVISOR SECTION

let supervisorsData = [];

// Fetch supervisors from the server
function loadSupervisorsData() {
    fetch(`${URL}/api/supervisors`)
        .then(response => {
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            return response.json();
        })
        .then(data => {
          
            supervisorsData = Array.isArray(data) ? data : [];
            populateSupervisorsTable();
        })
        .catch(error => {
            console.error('Error fetching supervisors:', error);
            supervisorsData = [];
            populateSupervisorsTable();
        });
}

function populateSupervisorsTable() {
    const tableBody = document.querySelector('#supervisors-table tbody');
    tableBody.innerHTML = ''; // Clear existing rows

    if (supervisorsData.length === 0) {
        const row = document.createElement('tr');
        row.innerHTML = '<td colspan="5" class="text-center py-4">No supervisors found</td>';
        tableBody.appendChild(row);
    } else {
        supervisorsData.forEach(supervisor => {
            const row = document.createElement('tr');
            row.innerHTML = `
                
                <td class="py-2 px-4">${supervisor.name}</td>
                <td class="py-2 px-4">${supervisor.email}</td>
                <td class="py-2 px-4">${supervisor.unit}</td>
                <td class="py-2 px-4">
                    <button class="edit-supervisor bg-blue-500 hover:bg-blue-600 text-white font-bold py-1 px-2 rounded mr-2" data-id="${supervisor._id}">Edit</button>
                    <button class="delete-supervisor bg-red-500 hover:bg-red-600 text-white font-bold py-1 px-2 rounded" data-id="${supervisor._id}">Delete</button>
                </td>
            `;
            tableBody.appendChild(row);
        });
    }
    // Update supervisor count
    document.getElementById('supervisor-count').textContent = supervisorsData.length;
}

// Add new supervisor
const addSupervisorModal = document.getElementById('add-supervisor-modal');
const addSupervisorForm = document.getElementById('add-supervisor-form');
const closeAddSupervisorModalBtn = document.getElementById('close-add-supervisor-modal');

document.getElementById('add-supervisor').addEventListener('click', () => {
    addSupervisorModal.classList.remove('hidden');
});

closeAddSupervisorModalBtn.addEventListener('click', () => {
    addSupervisorModal.classList.add('hidden');
});

addSupervisorForm.addEventListener('submit', function(e) {
    e.preventDefault();
    const formData = new FormData(addSupervisorForm);
    const supervisorData = Object.fromEntries(formData.entries());

    fetch(`${URL}/api/supervisors`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(supervisorData),
    })
    .then(response => response.json())
    .then(data => {
        console.log('Success:', data);
        addSupervisorModal.classList.add('hidden');
        addSupervisorForm.reset();
        loadSupervisorsData(); // Refresh the supervisors table
    })
    .catch((error) => {
        console.error('Error:', error);
        alert('An error occurred while adding the supervisor.');
    });
});

// Edit supervisor
const editSupervisorModal = document.getElementById('edit-supervisor-modal');
const editSupervisorForm = document.getElementById('edit-supervisor-form');
const closeEditSupervisorModalBtn = document.getElementById('close-edit-supervisor-modal');

function editSupervisor(supervisorId) {
    const supervisor = supervisorsData.find(s => s._id === supervisorId);
    if (supervisor) {
        document.getElementById('edit-supervisor-id').value = supervisor._id;
        document.getElementById('edit-supervisor-name').value = supervisor.name;
        document.getElementById('edit-supervisor-email').value = supervisor.email;
        document.getElementById('edit-supervisor-unit').value = supervisor.unit;
        editSupervisorModal.classList.remove('hidden');
    }
}

closeEditSupervisorModalBtn.addEventListener('click', () => {
    editSupervisorModal.classList.add('hidden');
});

editSupervisorForm.addEventListener('submit', function(e) {
    e.preventDefault();
    const supervisorId = document.getElementById('edit-supervisor-id').value;
    const formData = new FormData(editSupervisorForm);
    const updatedSupervisorData = Object.fromEntries(formData.entries());

    fetch(`${URL}/api/supervisors/${supervisorId}`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(updatedSupervisorData),
    })
    .then(response => response.json())
    .then(data => {
        console.log('Supervisor updated:', data);
        editSupervisorModal.classList.add('hidden');
        loadSupervisorsData(); // Refresh the supervisors table
    })
    .catch((error) => {
        console.error('Error:', error);
        alert('An error occurred while updating the supervisor.');
    });
});

// Delete supervisor
function deleteSupervisor(supervisorId) {
    if (confirm('Are you sure you want to delete this supervisor? This will also delete all associated milestone deadlines and milestone management entries.')) {
        fetch(`${URL}/api/supervisors/${supervisorId}`, { 
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json',
            }
        })
        .then(response => {
            if (!response.ok) {
                throw new Error('Network response was not ok');
            }
            return response.json();
        })
        .then(data => {
            console.log('Supervisor and associated data deleted:', data);
            alert('Supervisor and associated data deleted successfully');
            loadSupervisorsData(); // Refresh the table
        })
        .catch(error => {
            console.error('Error deleting supervisor:', error);
            alert('An error occurred while deleting the supervisor and associated data.');
        });
    }
}

// Event listeners for the table (Edit/Delete)
document.getElementById('supervisors-table').addEventListener('click', function(e) {
    if (e.target.classList.contains('edit-supervisor')) {
        editSupervisor(e.target.getAttribute('data-id'));
    } else if (e.target.classList.contains('delete-supervisor')) {
        deleteSupervisor(e.target.getAttribute('data-id'));
    }
});

// Search functionality
document.getElementById('supervisor-search').addEventListener('input', function(e) {
    const searchTerm = e.target.value.toLowerCase();
    const filteredSupervisors = supervisorsData.filter(supervisor => 
        supervisor.name.toLowerCase().includes(searchTerm) ||
        supervisor.email.toLowerCase().includes(searchTerm) ||
        supervisor.unit.toLowerCase().includes(searchTerm)
    );
    
    populateFilteredSupervisors(filteredSupervisors);
});

function populateFilteredSupervisors(filteredSupervisors) {
    const tableBody = document.querySelector('#supervisors-table tbody');
    tableBody.innerHTML = ''; // Clear existing rows

    filteredSupervisors.forEach(supervisor => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td class="py-2 px-4">${supervisor._id}</td>
            <td class="py-2 px-4">${supervisor.name}</td>
            <td class="py-2 px-4">${supervisor.email}</td>
            <td class="py-2 px-4">${supervisor.unit}</td>
            <td class="py-2 px-4">
                <button class="edit-supervisor bg-blue-500 hover:bg-blue-600 text-white font-bold py-1 px-2 rounded mr-2" data-id="${supervisor._id}">Edit</button>
                <button class="delete-supervisor bg-red-500 hover:bg-red-600 text-white font-bold py-1 px-2 rounded" data-id="${supervisor._id}">Delete</button>
            </td>
        `;
        tableBody.appendChild(row);
    });

    document.getElementById('supervisor-count').textContent = filteredSupervisors.length;
}

// Load supervisors data when the section is shown
document.getElementById('supervisors-link').addEventListener('click', loadSupervisorsData);
    showSection('dashboard');
});

// Students projects section 
function loadProjectsData() {
    const projectsTableBody = document.querySelector('#projects-table tbody');
    const displayedProjects = new Set();
    let projectNumber = 1; // Initialize project counter

    fetch(`${URL}/api/reviewed-projects`, {
        headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
    })
    .then(response => response.json())
    .then(data => {
        projectsTableBody.innerHTML = ''; // Clear existing content
        
        if (data.length === 0) {
            const emptyRow = document.createElement('tr');
            emptyRow.innerHTML = '<td colspan="6" class="text-center py-4">No projects found</td>';
            projectsTableBody.appendChild(emptyRow);
            return;
        }

        data.forEach(project => {
            // Only proceed if the project title hasn't been displayed yet
            if (!displayedProjects.has(project.projectTitle)) {
                displayedProjects.add(project.projectTitle); // Add the project title to the set

                // Fetch the latest milestone for the project
                fetch(`${URL}/api/milestones/${project.projectTitle}`)
                    .then(response => response.json())
                    .then(milestoneData => {
                        const milestoneNumber = milestoneData.milestoneNumber || 'N/A';

                        const row = document.createElement('tr');
                        row.innerHTML = `
                            <td class="py-2 px-4">${projectNumber}</td>
                            <td class="py-2 px-4">${project.student.name}</td>
                            <td class="py-2 px-4">${project.projectTitle}</td>
                            <td class="py-2 px-4">${project.supervisor ? project.supervisor.name : 'N/A'}</td>
                            <td class="py-2 px-4">Milestone ${milestoneNumber}</td>
                            <td class="py-2 px-4">
                                <button class="delete-project bg-red-500 hover:bg-red-600 text-white font-bold py-1 px-2 rounded" data-id="${project._id}">Delete</button>
                            </td>
                        `;
                        projectsTableBody.appendChild(row);
                        projectNumber++; // Increment project counter
                    })
                    .catch(error => console.error('Error fetching milestone:', error));
            }
        });
    })
    .catch(error => {
        console.error('Error loading projects:', error);
        projectsTableBody.innerHTML = '<tr><td colspan="6" class="text-center py-4">Error loading projects</td></tr>';
    });
}

loadProjectsData();




//deleting students projects
document.getElementById('projects-table').addEventListener('click', function(e) {
    if (e.target.classList.contains('delete-project')) {
        const projectId = e.target.getAttribute('data-id');

        // Confirm deletion
        if (confirm('Are you sure you want to delete this project?')) {
            deleteProject(projectId);
        }
    }
});

function deleteProject(projectId) {
    fetch(`${URL}/api/reviewed-projects/${projectId}`, {
        method: 'DELETE',
        headers: {
            'Content-Type': 'application/json',
        },
    })
    .then(response => {
        if (!response.ok) {
            throw new Error('Network response was not ok');
        }
        return response.json();
    })
    .then(data => {
        alert(`Success: ${data.message}`); // Show success message
        loadProjectsData(); // Refresh the projects table
        deleteMilestonesAssociatedWithProject(data.projectTitle); // Delete associated milestones
    })
    .catch(error => {
        console.error('Error deleting project:', error);
        alert('An error occurred while deleting the project.');
    });
}

function deleteMilestonesAssociatedWithProject(projectTitle) {
    fetch(`${URL}/api/milestones/${projectTitle}`, {
        method: 'DELETE',
        headers: {
            'Content-Type': 'application/json',
        },
    })
    .then(response => {
        if (!response.ok) {
            throw new Error('Network response was not ok');
        }
        return response.json();
    })
    .then(data => {
        console.log(`Milestones associated with ${projectTitle} deleted.`);
    })
    .catch(error => {
        console.error('Error deleting milestones:', error);
    });
}



///////Assignment Section
//fetching supervisors
function loadSupervisors() {
    fetch(`${URL}/api/supervisors`)
        .then(response => response.json())
        .then(data => {
            const supervisorSelect = document.getElementById('supervisor-select');
            data.forEach(supervisor => {
                const option = document.createElement('option');
                option.value = supervisor._id; // Supervisor ID
                option.textContent = supervisor.name; // Supervisor name
                supervisorSelect.appendChild(option);
            });
        })
        .catch(error => console.error('Error fetching supervisors:', error));
}

// Call this function when the page loads
loadSupervisors();

///Assigning unit to supervisor
document.getElementById('assign-student-btn').addEventListener('click', function(e) {
    e.preventDefault(); // Prevent form submission
    const supervisorId = document.getElementById('supervisor-select').value;
    const unit = document.getElementById('unit-select').value;

    if (!supervisorId || !unit) {
        alert('Please select both a supervisor and a unit.');
        return;
    }

    // Update the supervisor's unit
    fetch(`${URL}/api/supervisors/${supervisorId}`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ unit: unit }) // Set the new unit
    })
    .then(response => {
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        return response.json();
    })
    .then(data => {
        alert('Success: Supervisor assigned to unit successfully!');
        loadSupervisors(); // Refresh the supervisors dropdown if needed
        loadAssignedStudents(); // Load the assigned students table
    })
    .catch(error => {
        console.error('Error assigning supervisor:', error);
        alert('An error occurred while assigning the supervisor. Please try again.');
    });
});


//// Displaying Assigned students
function loadAssignedStudents() {
    fetch(`${URL}/api/supervisor-assignments`)
      .then(response => response.json())
      .then(data => {
        console.log('Assignments data:', data);  // Log the data for debugging
        populateAssignmentsTable(data);
      })
      .catch(error => console.error('Error fetching supervisor assignments:', error));
  }
  
  
  function populateAssignmentsTable(assignments) {
    const tableBody = document.querySelector('#assignments-table tbody');
    tableBody.innerHTML = '';  // Clear existing rows
  
    if (!Array.isArray(assignments) || assignments.length === 0) {
      tableBody.innerHTML = '<tr><td colspan="3" class="text-center py-4">No assignments found</td></tr>';
      return;
    }
  
    assignments.forEach(assignment => {
      const supervisorName = assignment.supervisorName;
      const supervisorId = assignment.supervisor;
      console.log('Supervisor ID:', supervisorId);
      const studentsList = assignment.students.map(student => `${student.name} (${student.unit})`).join('<br>');
  
      const row = document.createElement('tr');
      row.innerHTML = `
        <td class="py-2 px-4">${supervisorName}</td>
        <td class="py-2 px-4">${studentsList}</td>
        <td class="py-2 px-4">
          <button class="delete-assignment bg-red-500 hover:bg-red-600 text-white font-bold py-1 px-2 rounded" data-id="${supervisorId}">Delete</button>
        </td>
      `;
      tableBody.appendChild(row);
    });
 
  
   //  event listeners for delete buttons
document.querySelectorAll('.delete-assignment').forEach(button => {
    button.addEventListener('click', function() {
        const supervisorId = this.getAttribute('data-id');
        console.log('Clearing unit for supervisor:', supervisorId);  // Debugging

        if (supervisorId) {
            clearSupervisorUnit(supervisorId); // Use a new function to clear the unit
        } else {
            console.error('Supervisor ID is undefined');
        }
    });
});

  }
  
  function clearSupervisorUnit(supervisorId) {
    if (confirm('Are you sure you want to clear the unit for this supervisor?')) {
        fetch(`${URL}/api/supervisors/${supervisorId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ unit: 'Not yet set' }) // Clear the unit
        })
        .then(response => {
            if (!response.ok) {
                throw new Error('Failed to clear unit');
            }
            return response.json();
        })
        .then(data => {
            console.log('Assignment deleted', data);
            loadAssignedStudents(); // Refresh the assignments table
        })
        .catch(error => {
            console.error('Error clearing unit:', error);
            alert('An error occurred while clearing the unit.');
        });
    }
    
}
loadAssignedStudents()
  
 

// Function to load units into any select element
function loadUnitsIntoSelect(selectElement) {
    fetch(`${URL}/api/units`)
        .then(response => response.json())
        .then(units => {
            selectElement.innerHTML = '<option value="">Select Unit</option>';
            units.forEach(unit => {
                const option = document.createElement('option');
                option.value = unit.unitCode;
                option.textContent = `${unit.unitCode} - ${unit.unitName}`;
                selectElement.appendChild(option);
            });
        })
        .catch(error => console.error('Error loading units:', error));
}

// Function to load and display units table
function loadUnitsTable() {
    fetch(`${URL}/api/units`)
        .then(response => response.json())
        .then(units => {
            const tableBody = document.querySelector('#units-table tbody');
            tableBody.innerHTML = '';
            units.forEach(unit => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td class="py-2 px-4">${unit.unitCode}</td>
                    <td class="py-2 px-4">${unit.unitName}</td>
                    <td class="py-2 px-4">
                        <button class="delete-unit bg-red-500 hover:bg-red-600 text-white font-bold py-1 px-2 rounded" 
                                data-id="${unit._id}">Delete</button>
                    </td>
                `;
                tableBody.appendChild(row);
            });
        })
        .catch(error => console.error('Error loading units:', error));
}

// Add Unit Modal Functionality
const addUnitModal = document.getElementById('add-unit-modal');
const addUnitForm = document.getElementById('add-unit-form');
const closeUnitModal = document.getElementById('close-unit-modal');

document.getElementById('add-unit').addEventListener('click', () => {
    addUnitModal.classList.remove('hidden');
});

closeUnitModal.addEventListener('click', () => {
    addUnitModal.classList.add('hidden');
});

addUnitForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(addUnitForm);
    const unitData = Object.fromEntries(formData.entries());

    try {
        const response = await fetch(`${URL}/api/units`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(unitData),
        });

        if (response.ok) {
            addUnitModal.classList.add('hidden');
            addUnitForm.reset();
            loadUnitsTable();
            // Reload units in all select elements
            document.querySelectorAll('select[name="unit"]').forEach(select => {
                loadUnitsIntoSelect(select);
            });
        } else {
            alert('Error adding unit');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error adding unit');
    }
});

// Delete unit functionality
document.querySelector('#units-table').addEventListener('click', async (e) => {
    if (e.target.classList.contains('delete-unit')) {
        if (confirm('Are you sure you want to delete this unit?')) {
            const unitId = e.target.dataset.id;
            try {
                const response = await fetch(`${URL}/api/units/${unitId}`, {
                    method: 'DELETE',
                });
                if (response.ok) {
                    loadUnitsTable();
                    // Reload units in all select elements
                    document.querySelectorAll('select[name="unit"]').forEach(select => {
                        loadUnitsIntoSelect(select);
                    });
                } else {
                    alert('Error deleting unit');
                }
            } catch (error) {
                console.error('Error:', error);
                alert('Error deleting unit');
            }
        }
    }
});

// Initial load
document.addEventListener('DOMContentLoaded', () => {
    loadUnitsTable();
    // Load units into all unit select elements
    document.querySelectorAll('select[name="unit"]').forEach(select => {
        loadUnitsIntoSelect(select);
    });
});

// Function to populate the clear unit select dropdown
function loadClearUnitSelect() {
    const clearUnitSelect = document.getElementById('clear-unit-select');
    
    fetch(`${URL}/api/units`)
        .then(response => response.json())
        .then(units => {
            clearUnitSelect.innerHTML = '<option value="">Select Unit</option>';
            units.forEach(unit => {
                const option = document.createElement('option');
                option.value = unit.unitCode;
                option.textContent = `${unit.unitCode} - ${unit.unitName}`;
                clearUnitSelect.appendChild(option);
            });
        })
        .catch(error => console.error('Error loading units:', error));
}

//  event listener for the clear unit button
document.getElementById('clear-unit-btn').addEventListener('click', async function() {
    const unitSelect = document.getElementById('clear-unit-select');
    const selectedUnit = unitSelect.value;
    const loadingOverlay = document.getElementById('loading-overlay');

    if (!selectedUnit) {
        alert('Please select a unit to clear');
        return;
    }

    // Double confirmation due to destructive nature of action
    const confirmation = confirm(`Are you absolutely sure you want to clear all data for unit ${selectedUnit}? This action cannot be undone.`);
    
    if (confirmation) {
        const secondConfirmation = confirm(`Final warning: This will permanently delete all students and their projects from ${selectedUnit}. Continue?`);
        
        if (secondConfirmation) {
            try {
                 // Show loading overlay
                 loadingOverlay.classList.remove('hidden');
                 loadingOverlay.style.display = 'flex';

                const response = await fetch(`${URL}/api/clear-unit/${selectedUnit}`, {
                    method: 'DELETE',
                    headers: {
                        'Content-Type': 'application/json'
                    }
                });

                 // Hide loading overlay
                 loadingOverlay.classList.add('hidden');
                 loadingOverlay.style.display = 'none';

                if (response.ok) {
                    alert(`Successfully cleared all data for unit ${selectedUnit}`);
                    unitSelect.value = ''; // Reset select
                  
                } else {
                    const data = await response.json();
                    alert(`Error: ${data.message}`);
                }
            } catch (error) {

                 // Hide loading overlay in case of error
                 loadingOverlay.classList.add('hidden');
                 loadingOverlay.style.display = 'none';
                 
                console.error('Error clearing unit:', error);
                alert('An error occurred while clearing the unit data');
            }
        }
    }
});

// Load units when clear unit section is shown
document.getElementById('clear-unit-link').addEventListener('click', function() {
    loadClearUnitSelect();
});

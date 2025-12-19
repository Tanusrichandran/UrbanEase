async function searchComplaint(event) {
    if (event) event.preventDefault();
    
    const input = document.querySelector('input[placeholder*="Complaint ID"]');
    const complaintId = input ? input.value.trim() : '';
    
    if (!complaintId) {
        showToast('Please enter a complaint ID', 'warning');
        return;
    }

    try {
        const complaint = await trackComplaint(complaintId);
        displayComplaintDetails(complaint);
    } catch (error) {
        console.error('Error searching complaint:', error);
       
    }
}

function displayComplaintDetails(complaint) {
   
    let resultContainer = document.getElementById('complaintResult');
    
    if (!resultContainer) {
        
        const parentContainer = document.querySelector('.container .row .col-lg-8');
        if (parentContainer) {
            resultContainer = document.createElement('div');
            resultContainer.id = 'complaintResult';
            resultContainer.className = 'mt-4';
            parentContainer.appendChild(resultContainer);
        }
    }

    if (!resultContainer) return;

    resultContainer.innerHTML = `
        <div class="card shadow-sm border-0">
            <div class="card-header bg-primary text-white">
                <h5 class="mb-0">
                    <i class="fas fa-file-alt me-2"></i>
                    Complaint Details - ${complaint.complaint_id}
                </h5>
            </div>
            <div class="card-body">
                <div class="row">
                    <div class="col-md-6">
                        <p><strong>Title:</strong> ${complaint.title}</p>
                        <p><strong>Issue Type:</strong> ${formatIssueType(complaint.issue_type)}</p>
                        <p><strong>Priority:</strong> 
                            <span class="badge ${getPriorityBadgeClass(complaint.priority)}">
                                ${capitalize(complaint.priority)}
                            </span>
                        </p>
                        <p><strong>Status:</strong> 
                            <span class="badge ${getStatusBadgeClass(complaint.status)}">
                                ${complaint.status}
                            </span>
                        </p>
                    </div>
                    <div class="col-md-6">
                        <p><strong>Location:</strong> ${complaint.location}</p>
                        ${complaint.ward ? `<p><strong>Ward:</strong> ${complaint.ward}</p>` : ''}
                        ${complaint.landmark ? `<p><strong>Landmark:</strong> ${complaint.landmark}</p>` : ''}
                        <p><strong>Contact:</strong> ${complaint.contact_phone}</p>
                        <p><strong>Submitted:</strong> ${formatDate(complaint.created_at)}</p>
                        ${complaint.updated_at && complaint.updated_at !== complaint.created_at ? 
                            `<p><strong>Last Updated:</strong> ${formatDate(complaint.updated_at)}</p>` : ''}
                    </div>
                </div>
                <hr>
                <div>
                    <strong>Description:</strong>
                    <p class="mt-2">${complaint.description}</p>
                </div>
                ${complaint.image_urls && complaint.image_urls.length > 0 ? `
                    <hr>
                    <div>
                        <strong>Attached Images:</strong>
                        <div class="mt-3 row g-3">
                            ${complaint.image_urls.map(url => `
                                <div class="col-md-4">
                                    <a href="${url}" target="_blank" class="d-block">
                                        <img src="${url}" 
                                             alt="Complaint Image" 
                                             class="img-thumbnail w-100" 
                                             style="height: 200px; object-fit: cover; cursor: pointer;"
                                             onerror="this.onerror=null; this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22200%22 height=%22200%22%3E%3Crect fill=%22%23ddd%22 width=%22200%22 height=%22200%22/%3E%3Ctext fill=%22%23999%22 font-family=%22sans-serif%22 font-size=%2214%22 x=%2250%25%22 y=%2250%25%22 text-anchor=%22middle%22 dy=%22.3em%22%3EImage not found%3C/text%3E%3C/svg%3E';">
                                    </a>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                ` : ''}
                
                <!-- Progress Tracker -->
                <hr>
                <div class="mt-4">
                    <strong>Progress Tracker:</strong>
                    <div class="mt-3">
                        ${getProgressTracker(complaint.status)}
                    </div>
                </div>
            </div>
        </div>
    `;

   
    resultContainer.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function getProgressTracker(status) {
    const steps = ['Pending', 'In Progress', 'Resolved'];
    const currentIndex = steps.findIndex(s => s.toLowerCase() === status.toLowerCase());
    
    let html = '<div class="d-flex justify-content-between align-items-center position-relative">';
    html += '<div class="position-absolute top-50 start-0 end-0" style="height: 2px; background-color: #dee2e6; z-index: 0;"></div>';
    
    steps.forEach((step, index) => {
        const isActive = index <= currentIndex;
        const isCurrent = index === currentIndex;
        
        html += `
            <div class="text-center position-relative" style="z-index: 1; flex: 1;">
                <div class="mb-2">
                    <div class="rounded-circle d-inline-flex align-items-center justify-content-center ${isActive ? 'bg-primary text-white' : 'bg-light border'}" 
                         style="width: 40px; height: 40px;">
                        ${isActive ? '<i class="fas fa-check"></i>' : (index + 1)}
                    </div>
                </div>
                <small class="${isCurrent ? 'fw-bold text-primary' : ''}">${step}</small>
            </div>
        `;
    });
    
    html += '</div>';
    return html;
}


async function loadUserComplaints() {
    const user = getCurrentUser();
    
    if (!user) {
       
        const tableBody = document.querySelector('tbody');
        if (tableBody) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="4" class="text-center">
                        <div class="alert alert-warning">
                            <i class="fas fa-exclamation-triangle me-2"></i>
                            Please <a href="login.html" class="alert-link">login</a> to view your complaints
                        </div>
                    </td>
                </tr>
            `;
        }
        return;
    }

    try {
        const complaints = await getUserComplaints(user.id);
        displayUserComplaintsTable(complaints);
    } catch (error) {
        console.error('Error loading user complaints:', error);
    }
}


function displayUserComplaintsTable(complaints) {
    const tableBody = document.querySelector('#userComplaintsTable tbody');
    
    if (!tableBody) return;

    tableBody.innerHTML = '';

    if (complaints.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="4" class="text-center text-muted">No complaints found</td>
            </tr>
        `;
        return;
    }

    complaints.forEach(complaint => {
        const row = document.createElement('tr');
        row.style.cursor = 'pointer';
        row.onclick = () => displayComplaintDetails(complaint);
        
        row.innerHTML = `
            <td><strong>${complaint.complaint_id}</strong></td>
            <td>${formatIssueType(complaint.issue_type)}</td>
            <td>${formatDate(complaint.created_at)}</td>
            <td><span class="badge ${getStatusBadgeClass(complaint.status)}">${complaint.status}</span></td>
        `;
        tableBody.appendChild(row);
    });
}

function formatIssueType(issueType) {
    const types = {
        'potholes': 'Road & Potholes',
        'streetlights': 'Street Lighting',
        'water': 'Water Supply',
        'drainage': 'Drainage & Sewerage',
        'garbage': 'Garbage Collection',
        'electricity': 'Electricity',
        'parks': 'Parks & Recreation',
        'traffic': 'Traffic Issues',
        'other': 'Other'
    };
    return types[issueType] || capitalize(issueType);
}

function capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}


document.addEventListener('DOMContentLoaded', () => {
    if (window.location.pathname.includes('track.html')) {
        
        loadUserComplaints();
        
        const searchForm = document.querySelector('form');
        if (searchForm) {
            searchForm.addEventListener('submit', searchComplaint);
        }
    }
});


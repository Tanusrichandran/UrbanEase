
async function loadDashboard() {
    try {
      
        const user = getCurrentUser();
        if (!user) {
            showToast('Please login to view dashboard', 'warning');
            setTimeout(() => {
                window.location.href = 'login.html';
            }, 1500);
            return;
        }

      
        await loadComplaintStats();
        
        
        await loadRecentComplaints();
        
        displayWelcomeMessage(user);
        
    } catch (error) {
        console.error('Error loading dashboard:', error);
        showToast('Error loading dashboard data', 'danger');
    }
}

function displayWelcomeMessage(user) {
    const container = document.querySelector('.container-fluid');
    if (!container) return;
   
    if (document.getElementById('welcomeMessage')) return;
    
    const welcomeDiv = document.createElement('div');
    welcomeDiv.id = 'welcomeMessage';
    welcomeDiv.className = 'alert alert-info alert-dismissible fade show mb-4';
    welcomeDiv.innerHTML = `
        <strong>Welcome, ${user.name}!</strong> 
        You are logged in as ${user.type === 'admin' ? 'Administrator' : 'Citizen'}.
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    
    container.insertBefore(welcomeDiv, container.firstChild);
}

async function loadComplaintStats() {
    try {
        const user = getCurrentUser();
        if (!user) return;

       
        let complaints;
        if (user.type === 'admin') {
            const { data } = await supabase.from('complaints').select('status');
            complaints = data || [];
        } else {
            complaints = await getUserComplaints(user.id);
        }

       
        const stats = {
            total: complaints.length,
            pending: complaints.filter(c => c.status === 'Pending').length,
            inProgress: complaints.filter(c => c.status === 'In Progress').length,
            resolved: complaints.filter(c => c.status === 'Resolved').length
        };
        
        
        const totalElement = document.getElementById('totalComplaints');
        const pendingElement = document.getElementById('pendingComplaints');
        const inProgressElement = document.getElementById('inProgressComplaints');
        const resolvedElement = document.getElementById('resolvedComplaints');

        if (totalElement) totalElement.textContent = stats.total;
        if (pendingElement) pendingElement.textContent = stats.pending;
        if (inProgressElement) inProgressElement.textContent = stats.inProgress;
        if (resolvedElement) resolvedElement.textContent = stats.resolved;

    } catch (error) {
        console.error('Error loading complaint stats:', error);
    }
}

async function loadRecentComplaints() {
    try {
        const user = getCurrentUser();
        if (!user) return;

       
        let complaints;
        if (user.type === 'admin') {
            complaints = await getAllComplaints(10);
        } else {
            complaints = await getUserComplaints(user.id);
            
            complaints = complaints.slice(0, 10);
        }

        const tableBody = document.getElementById('recentComplaintsTable');
        
        if (!tableBody) return;

        
        tableBody.innerHTML = '';

        if (complaints.length === 0) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="text-center text-muted">No complaints found. <a href="report.html">Report your first issue!</a></td>
                </tr>
            `;
            return;
        }

       
        complaints.forEach(complaint => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td><strong class="text-primary">${complaint.complaint_id}</strong></td>
                <td>
                    <i class="fas fa-${getIssueIcon(complaint.issue_type)} me-2"></i>
                    ${formatIssueType(complaint.issue_type)}
                </td>
                <td>${complaint.location}${complaint.ward ? ', Ward ' + complaint.ward : ''}</td>
                <td><span class="badge ${getPriorityBadgeClass(complaint.priority)}">${capitalize(complaint.priority)}</span></td>
                <td><span class="badge ${getStatusBadgeClass(complaint.status)}">${complaint.status}</span></td>
                <td>${formatDate(complaint.created_at)}</td>
                <td>
                    <button class="btn btn-sm btn-outline-primary" onclick="viewComplaint('${complaint.complaint_id}')">
                        <i class="fas fa-eye"></i>
                    </button>
                </td>
            `;
            tableBody.appendChild(row);
        });

    } catch (error) {
        console.error('Error loading recent complaints:', error);
    }
}

async function viewComplaint(complaintId) {
    try {
        const complaint = await trackComplaint(complaintId);
        
       
        let detailsHtml = `
            <div class="complaint-details">
                <h5>Complaint Details</h5>
                <p><strong>ID:</strong> ${complaint.complaint_id}</p>
                <p><strong>Title:</strong> ${complaint.title}</p>
                <p><strong>Issue Type:</strong> ${formatIssueType(complaint.issue_type)}</p>
                <p><strong>Priority:</strong> <span class="badge ${getPriorityBadgeClass(complaint.priority)}">${capitalize(complaint.priority)}</span></p>
                <p><strong>Status:</strong> <span class="badge ${getStatusBadgeClass(complaint.status)}">${complaint.status}</span></p>
                <p><strong>Description:</strong> ${complaint.description}</p>
                <p><strong>Location:</strong> ${complaint.location}</p>
                ${complaint.ward ? `<p><strong>Ward:</strong> ${complaint.ward}</p>` : ''}
                ${complaint.landmark ? `<p><strong>Landmark:</strong> ${complaint.landmark}</p>` : ''}
                <p><strong>Contact:</strong> ${complaint.contact_phone}</p>
                <p><strong>Submitted:</strong> ${formatDate(complaint.created_at)}</p>
                ${complaint.image_urls && complaint.image_urls.length > 0 ? `
                    <div class="mt-3">
                        <strong>Attached Images:</strong>
                        <div class="row g-2 mt-2">
                            ${complaint.image_urls.map(url => `
                                <div class="col-md-4">
                                    <a href="${url}" target="_blank">
                                        <img src="${url}" 
                                             alt="Complaint Image" 
                                             class="img-thumbnail w-100" 
                                             style="height: 150px; object-fit: cover; cursor: pointer;"
                                             onerror="this.onerror=null; this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22150%22 height=%22150%22%3E%3Crect fill=%22%23ddd%22 width=%22150%22 height=%22150%22/%3E%3Ctext fill=%22%23999%22 font-family=%22sans-serif%22 font-size=%2212%22 x=%2250%25%22 y=%2250%25%22 text-anchor=%22middle%22 dy=%22.3em%22%3EImage not found%3C/text%3E%3C/svg%3E';">
                                    </a>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                ` : ''}
            </div>
        `;

        const modal = document.createElement('div');
        modal.className = 'modal fade show';
        modal.style.display = 'block';
        modal.style.backgroundColor = 'rgba(0,0,0,0.5)';
        modal.innerHTML = `
            <div class="modal-dialog modal-lg">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title">Complaint Details</h5>
                        <button type="button" class="btn-close" onclick="this.closest('.modal').remove()"></button>
                    </div>
                    <div class="modal-body">
                        ${detailsHtml}
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" onclick="this.closest('.modal').remove()">Close</button>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(modal);

    } catch (error) {
        console.error('Error viewing complaint:', error);
    }
}


function getIssueIcon(issueType) {
    const icons = {
        'potholes': 'road',
        'streetlights': 'lightbulb',
        'water': 'tint',
        'drainage': 'water',
        'garbage': 'trash',
        'electricity': 'bolt',
        'parks': 'tree',
        'traffic': 'car',
        'other': 'exclamation-circle'
    };
    return icons[issueType] || 'exclamation-circle';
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


let dashboardRefreshInterval;

function startDashboardRefresh() {
    dashboardRefreshInterval = setInterval(() => {
        loadDashboard();
    }, 30000);
}

function stopDashboardRefresh() {
    if (dashboardRefreshInterval) {
        clearInterval(dashboardRefreshInterval);
    }
}


document.addEventListener('DOMContentLoaded', () => {
    if (window.location.pathname.includes('dashboard.html')) {
        loadDashboard();
        startDashboardRefresh();
    }
});

window.addEventListener('beforeunload', () => {
    stopDashboardRefresh();
});


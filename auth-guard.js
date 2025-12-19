
function requireAuth(redirectTo = 'login.html') {
    const user = getCurrentUser();
    
    if (!user) {
        showToast('Please login to access this page', 'warning');
        setTimeout(() => {
            window.location.href = redirectTo;
        }, 1000);
        return false;
    }
    
    return true;
}


function redirectIfAuthenticated(redirectTo = 'dashboard.html') {
    const user = getCurrentUser();
    
    if (user) {
        window.location.href = redirectTo;
        return true;
    }
    
    return false;
}

function updateNavbar() {
    const user = getCurrentUser();
    const accountDropdown = document.querySelector('.navbar-nav .dropdown-menu');
    
    if (!accountDropdown) return;
    
    if (user) {
        
        accountDropdown.innerHTML = `
            <li><a class="dropdown-item disabled" href="#">
                <i class="fas fa-user me-2"></i>${user.name}
            </a></li>
            <li><a class="dropdown-item disabled text-muted small" href="#">
                ${user.type === 'admin' ? 'Administrator' : 'Citizen'}
            </a></li>
            <li><hr class="dropdown-divider"></li>
            <li><a class="dropdown-item" href="dashboard.html">
                <i class="fas fa-tachometer-alt me-2"></i>Dashboard
            </a></li>
            <li><a class="dropdown-item" href="#" onclick="logout(); return false;">
                <i class="fas fa-sign-out-alt me-2"></i>Logout
            </a></li>
        `;
    } else {
       
        accountDropdown.innerHTML = `
            <li><a class="dropdown-item" href="login.html">
                <i class="fas fa-sign-in-alt me-2"></i>Login
            </a></li>
            <li><a class="dropdown-item" href="register.html">
                <i class="fas fa-user-plus me-2"></i>Register
            </a></li>
        `;
    }
}

function toggleAuthElements() {
    const user = getCurrentUser();
    
    const authRequired = document.querySelectorAll('[data-auth-required="true"]');
    authRequired.forEach(element => {
        element.style.display = user ? '' : 'none';
    });
    
    
    const guestOnly = document.querySelectorAll('[data-guest-only="true"]');
    guestOnly.forEach(element => {
        element.style.display = user ? 'none' : '';
    });
}

function requireAdmin() {
    const user = getCurrentUser();
    
    if (!user) {
        showToast('Please login to access this page', 'warning');
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 1000);
        return false;
    }
    
    if (user.type !== 'admin') {
        showToast('Access denied. Admin privileges required.', 'danger');
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 1000);
        return false;
    }
    
    return true;
}

document.addEventListener('DOMContentLoaded', () => {
    updateNavbar();
    toggleAuthElements();
});


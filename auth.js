
async function registerCitizen(formData) {
    try {
        const { name, email, phone, password } = formData;

       
        if (!name || !email || !phone || !password) {
            throw new Error('All fields are required');
        }

        if (!/^\d{10}$/.test(phone)) {
            throw new Error('Phone number must be 10 digits');
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            throw new Error('Invalid email format');
        }

        if (password.length < 6) {
            throw new Error('Password must be at least 6 characters');
        }

        
        const hashedPassword = await hashPassword(password);

        const { data, error } = await supabase
            .from('users')
            .insert([
                {
                    name: name,
                    email: email,
                    phone: phone,
                    password: hashedPassword
                }
            ])
            .select();

        if (error) {
            if (error.code === '23505') { 
                throw new Error('Email already registered');
            }
            throw error;
        }

        showToast('Registration successful! Redirecting to login...', 'success');
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 1500);

        return data;
    } catch (error) {
        showToast(error.message, 'danger');
        console.error('Registration error:', error);
        throw error;
    }
}

async function registerAdmin(formData) {
    try {
        const { name, email, employeeId, department, password } = formData;

       
        if (!name || !email || !employeeId || !department || !password) {
            throw new Error('All fields are required');
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            throw new Error('Invalid email format');
        }

        if (password.length < 6) {
            throw new Error('Password must be at least 6 characters');
        }

        
        const hashedPassword = await hashPassword(password);

        
        const { data, error } = await supabase
            .from('admin')
            .insert([
                {
                    name: name,
                    email: email,
                    employee_id: employeeId,
                    department: department,
                    password: hashedPassword
                }
            ])
            .select();

        if (error) {
            if (error.code === '23505') { 
                throw new Error('Email or Employee ID already registered');
            }
            throw error;
        }

        showToast('Admin registration successful! Redirecting to login...', 'success');
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 1500);

        return data;
    } catch (error) {
        showToast(error.message, 'danger');
        console.error('Admin registration error:', error);
        throw error;
    }
}


async function loginCitizen(formData) {
    try {
        const { email, password } = formData;

        if (!email || !password) {
            throw new Error('Email and password are required');
        }

        const { data, error } = await supabase
            .from('users')
            .select('*')
            .eq('email', email)
            .single();

        if (error || !data) {
            throw new Error('Email not registered');
        }

        
        const isValid = await verifyPassword(password, data.password);
        if (!isValid) {
            throw new Error('Incorrect password');
        }

       
        localStorage.setItem('userType', 'citizen');
        localStorage.setItem('userId', data.id);
        localStorage.setItem('userName', data.name);
        localStorage.setItem('userEmail', data.email);

        showToast('Login successful! Redirecting...', 'success');
        setTimeout(() => {
            window.location.href = 'dashboard.html';
        }, 1000);

        return data;
    } catch (error) {
        showToast(error.message, 'danger');
        console.error('Login error:', error);
        throw error;
    }
}


async function loginAdmin(formData) {
    try {
        const { email, employeeId, password } = formData;

        if (!email || !employeeId || !password) {
            throw new Error('All fields are required');
        }

        const { data, error } = await supabase
            .from('admin')
            .select('*')
            .eq('email', email)
            .eq('employee_id', employeeId)
            .single();

        if (error || !data) {
            throw new Error('Invalid credentials');
        }

        
        const isValid = await verifyPassword(password, data.password);
        if (!isValid) {
            throw new Error('Incorrect password');
        }

       
        localStorage.setItem('userType', 'admin');
        localStorage.setItem('userId', data.id);
        localStorage.setItem('userName', data.name);
        localStorage.setItem('userEmail', data.email);
        localStorage.setItem('department', data.department);

        showToast('Admin login successful! Redirecting...', 'success');
        setTimeout(() => {
            window.location.href = 'dashboard.html';
        }, 1000);

        return data;
    } catch (error) {
        showToast(error.message, 'danger');
        console.error('Admin login error:', error);
        throw error;
    }
}

function logout() {
    localStorage.clear();
    showToast('Logged out successfully', 'info');
    setTimeout(() => {
        window.location.href = 'index.html';
    }, 1000);
}


function isLoggedIn() {
    return localStorage.getItem('userId') !== null;
}

function getCurrentUser() {
    if (!isLoggedIn()) {
        return null;
    }
    
    return {
        id: localStorage.getItem('userId'),
        name: localStorage.getItem('userName'),
        email: localStorage.getItem('userEmail'),
        type: localStorage.getItem('userType')
    };
}


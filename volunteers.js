
async function registerVolunteer(formData) {
    try {
        
        const user = getCurrentUser();
        if (!user) {
            throw new Error('You must be logged in to register as a volunteer. Please login first.');
        }

        const { name, email, phone, city, areaOfInterest, message } = formData;

        if (!name || !email || !phone || !city || !areaOfInterest) {
            throw new Error('Please fill all required fields');
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            throw new Error('Invalid email format');
        }

       
        if (!/^\d{10}$/.test(phone)) {
            throw new Error('Phone number must be 10 digits');
        }

        
        const { data, error } = await supabase
            .from('volunteers')
            .insert([
                {
                    name: name,
                    email: email,
                    phone: phone,
                    city: city,
                    area_of_interest: areaOfInterest,
                    message: message || '',
                    hours_volunteered: 0
                }
            ])
            .select();

        if (error) {
            throw error;
        }

        showToast('Thank you for registering as a volunteer!', 'success');
        
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 1500);

        return data;
    } catch (error) {
        showToast(error.message, 'danger');
        console.error('Volunteer registration error:', error);
        throw error;
    }
}

async function getAllVolunteers() {
    try {
        const { data, error } = await supabase
            .from('volunteers')
            .select('*')
            .order('hours_volunteered', { ascending: false });

        if (error) {
            throw error;
        }

        return data;
    } catch (error) {
        console.error('Error fetching volunteers:', error);
        throw error;
    }
}


async function getTopVolunteers(limit = 3) {
    try {
        const { data, error } = await supabase
            .from('volunteers')
            .select('name, hours_volunteered')
            .order('hours_volunteered', { ascending: false })
            .limit(limit);

        if (error) {
            throw error;
        }

        return data;
    } catch (error) {
        console.error('Error fetching top volunteers:', error);
        throw error;
    }
}


async function updateVolunteerHours(volunteerId, hours) {
    try {
        const { data, error } = await supabase
            .from('volunteers')
            .update({ hours_volunteered: hours })
            .eq('id', volunteerId)
            .select();

        if (error) {
            throw error;
        }

        showToast('Volunteer hours updated successfully', 'success');
        return data;
    } catch (error) {
        showToast(error.message, 'danger');
        console.error('Error updating volunteer hours:', error);
        throw error;
    }
}


async function getVolunteerCount() {
    try {
        const { count, error } = await supabase
            .from('volunteers')
            .select('*', { count: 'exact', head: true });

        if (error) {
            throw error;
        }

        return count;
    } catch (error) {
        console.error('Error fetching volunteer count:', error);
        return 0;
    }
}


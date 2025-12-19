
async function submitComplaint(formData, imageFiles) {
    try {
        
        const user = getCurrentUser();
        if (!user) {
            throw new Error('You must be logged in to submit a complaint. Please login first.');
        }

        
        const { issueType, priority, title, description, location, contactPhone } = formData;
        
        if (!issueType || !priority || !title || !description || !location || !contactPhone) {
            throw new Error('Please fill all required fields');
        }

        if (!/^\d{10}$/.test(contactPhone)) {
            throw new Error('Phone number must be 10 digits');
        }

        
        const complaintData = {
            issue_type: issueType,
            priority: priority,
            title: title,
            description: description,
            location: location,
            ward: formData.ward || null,
            landmark: formData.landmark || '',
            contact_phone: contactPhone,
            status: 'Pending',
            user_id: user.id 
        };

        const { data: complaint, error: insertError } = await supabase
            .from('complaints')
            .insert([complaintData])
            .select()
            .single();

        if (insertError) {
            throw insertError;
        }

       
        let imageUrls = [];
        if (imageFiles && imageFiles.length > 0) {
            console.log(`📷 Processing ${imageFiles.length} image(s)...`);
            
            const filesToUpload = Array.from(imageFiles).slice(0, 3);
            
            for (const file of filesToUpload) {
               
                if (file.size > 5 * 1024 * 1024) {
                    console.warn(`⚠️ File ${file.name} exceeds 5MB, skipping...`);
                    showToast(`File ${file.name} is too large (max 5MB)`, 'warning');
                    continue;
                }

                try {
                    console.log(`⬆️ Uploading ${file.name}...`);
                    const imageUrl = await uploadImage(file, complaint.complaint_id);
                    imageUrls.push(imageUrl);
                    console.log(`✅ ${file.name} uploaded successfully`);
                } catch (uploadError) {
                    console.error(`❌ Error uploading ${file.name}:`, uploadError);
                    showToast(`Failed to upload ${file.name}`, 'danger');
                }
            }

      
            if (imageUrls.length > 0) {
                console.log(`💾 Saving ${imageUrls.length} image URL(s) to database...`);
                
                const { error: updateError } = await supabase
                    .from('complaints')
                    .update({ image_urls: imageUrls })
                    .eq('id', complaint.id);

                if (updateError) {
                    console.error('❌ Error updating image URLs:', updateError);
                    showToast('Images uploaded but failed to save to complaint', 'warning');
                } else {
                    console.log(`✅ Image URLs saved to complaint ${complaint.complaint_id}`);
                }
            }
        }

        showToast(`Complaint submitted successfully! ID: ${complaint.complaint_id}`, 'success');
        

        setTimeout(() => {
            alert(`Your complaint has been registered!\n\nComplaint ID: ${complaint.complaint_id}\n\nPlease save this ID to track your complaint.`);
            window.location.href = 'track.html';
        }, 1500);

        return complaint;
    } catch (error) {
        showToast(error.message, 'danger');
        console.error('Error submitting complaint:', error);
        throw error;
    }
}

async function trackComplaint(complaintId) {
    try {
        if (!complaintId) {
            throw new Error('Please enter a complaint ID');
        }

        const { data, error } = await supabase
            .from('complaints')
            .select('*')
            .eq('complaint_id', complaintId.trim().toUpperCase())
            .single();

        if (error || !data) {
            throw new Error('Complaint not found');
        }

        return data;
    } catch (error) {
        showToast(error.message, 'danger');
        console.error('Error tracking complaint:', error);
        throw error;
    }
}

async function getAllComplaints(limit = 10) {
    try {
        const { data, error } = await supabase
            .from('complaints')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(limit);

        if (error) {
            throw error;
        }

        return data;
    } catch (error) {
        console.error('Error fetching complaints:', error);
        throw error;
    }
}


async function getUserComplaints(userId) {
    try {
        const user = getCurrentUser();
        const targetUserId = userId || (user ? user.id : null);
        
        if (!targetUserId) {
            throw new Error('User not logged in');
        }

        const { data, error } = await supabase
            .from('complaints')
            .select('*')
            .eq('user_id', targetUserId)
            .order('created_at', { ascending: false });

        if (error) {
            throw error;
        }

        return data;
    } catch (error) {
        console.error('Error fetching user complaints:', error);
        throw error;
    }
}

async function getMyComplaints() {
    const user = getCurrentUser();
    if (!user) {
        throw new Error('Please login to view your complaints');
    }
    return getUserComplaints(user.id);
}


async function getComplaintStats() {
    try {
     
        const { data: allComplaints, error: allError } = await supabase
            .from('complaints')
            .select('status');

        if (allError) {
            throw allError;
        }

        
        const stats = {
            total: allComplaints.length,
            pending: allComplaints.filter(c => c.status === 'Pending').length,
            inProgress: allComplaints.filter(c => c.status === 'In Progress').length,
            resolved: allComplaints.filter(c => c.status === 'Resolved').length
        };

        return stats;
    } catch (error) {
        console.error('Error fetching complaint stats:', error);
        throw error;
    }
}

async function updateComplaintStatus(complaintId, newStatus) {
    try {
        const { data, error } = await supabase
            .from('complaints')
            .update({ status: newStatus })
            .eq('complaint_id', complaintId)
            .select();

        if (error) {
            throw error;
        }

        showToast('Complaint status updated successfully', 'success');
        return data;
    } catch (error) {
        showToast(error.message, 'danger');
        console.error('Error updating complaint status:', error);
        throw error;
    }
}

function getGeolocation(callback) {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const lat = position.coords.latitude;
                const lng = position.coords.longitude;
                
                const locationString = `Lat: ${lat.toFixed(6)}, Lng: ${lng.toFixed(6)}`;
                callback(locationString);
                showToast('Location detected successfully', 'success');
            },
            (error) => {
                console.error('Geolocation error:', error);
                showToast('Unable to detect location. Please enter manually.', 'warning');
                callback('');
            }
        );
    } else {
        showToast('Geolocation is not supported by your browser', 'warning');
        callback('');
    }
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

function getStatusBadgeClass(status) {
    switch (status.toLowerCase()) {
        case 'pending':
            return 'bg-danger';
        case 'in progress':
            return 'bg-warning text-dark';
        case 'resolved':
            return 'bg-success';
        default:
            return 'bg-secondary';
    }
}

function getPriorityBadgeClass(priority) {
    switch (priority.toLowerCase()) {
        case 'critical':
            return 'bg-danger';
        case 'high':
            return 'bg-danger';
        case 'medium':
            return 'bg-warning';
        case 'low':
            return 'bg-success';
        default:
            return 'bg-secondary';
    }
}


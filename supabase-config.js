const SUPABASE_URL = 'https://lkzhgxbjqdwuiykavgje.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxremhneGJqcWR3dWl5a2F2Z2plIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwNjQ4MzQsImV4cCI6MjA3NzY0MDgzNH0.YfmTUM50yPYp_4bMsYFrCdIYRDty2l9wQ_PGL3JUeUw'; // Get from Supabase Dashboard

const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const STORAGE_BUCKET = 'complaint-images';

async function initializeStorage() {
    try {
      
        const { data: buckets, error } = await supabase.storage.listBuckets();
        
        if (error) {
            console.error('Error listing buckets:', error);
            return;
        }

        const bucketExists = buckets.some(bucket => bucket.name === STORAGE_BUCKET);
        
        if (!bucketExists) {
           
            const { data, error: createError } = await supabase.storage.createBucket(STORAGE_BUCKET, {
                public: true,
                fileSizeLimit: 5242880 
            });
            
            if (createError) {
                console.error('Error creating bucket:', createError);
            } else {
                console.log('Storage bucket created successfully');
            }
        }
    } catch (error) {
        console.error('Error initializing storage:', error);
    }
}

async function uploadImage(file, complaintId) {
    try {
        console.log('📤 Uploading image:', file.name, 'Size:', file.size, 'bytes');
        
        const fileExt = file.name.split('.').pop();
        const fileName = `${complaintId}_${Date.now()}.${fileExt}`;
        const filePath = `${fileName}`;

        console.log('📁 Upload path:', filePath);
        console.log('🗂️ Bucket:', STORAGE_BUCKET);

        const { data, error } = await supabase.storage
            .from(STORAGE_BUCKET)
            .upload(filePath, file, {
                cacheControl: '3600',
                upsert: false
            });

        if (error) {
            console.error('❌ Upload error:', error);
            throw new Error(`Image upload failed: ${error.message}`);
        }

        console.log('✅ Upload successful:', data);

        // Get public URL
        const { data: urlData } = supabase.storage
            .from(STORAGE_BUCKET)
            .getPublicUrl(filePath);

        const publicUrl = urlData.publicUrl;
        console.log('🔗 Public URL:', publicUrl);

        return publicUrl;
    } catch (error) {
        console.error('❌ Error uploading image:', error);
        showToast(`Image upload failed: ${error.message}`, 'danger');
        throw error;
    }
}


async function hashPassword(password) {
   
    return password;
}

async function verifyPassword(password, storedPassword) {
   
    return password === storedPassword;
}

function showToast(message, type = 'info') {
 
    const toast = document.createElement('div');
    toast.className = `alert alert-${type} position-fixed top-0 start-50 translate-middle-x mt-3`;
    toast.style.zIndex = '9999';
    toast.innerHTML = `
        <div class="d-flex align-items-center">
            <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'danger' ? 'exclamation-circle' : 'info-circle'} me-2"></i>
            <div>${message}</div>
        </div>
    `;
    
    document.body.appendChild(toast);
    
  
    setTimeout(() => {
        toast.remove();
    }, 3000);
}

document.addEventListener('DOMContentLoaded', () => {
    initializeStorage();
});


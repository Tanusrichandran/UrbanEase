
async function submitFeedback(formData) {
    try {
       
        const user = getCurrentUser();
        if (!user) {
            throw new Error('You must be logged in to submit feedback. Please login first.');
        }

        const { email, rating, comments } = formData;

       
        if (!email || !rating) {
            throw new Error('Email and rating are required');
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            throw new Error('Invalid email format');
        }

        
        const ratingNum = parseInt(rating);
        if (isNaN(ratingNum) || ratingNum < 1 || ratingNum > 5) {
            throw new Error('Rating must be between 1 and 5');
        }

        const { data, error } = await supabase
            .from('feedback')
            .insert([
                {
                    user_email: email,
                    rating: ratingNum,
                    comments: comments || ''
                }
            ])
            .select();

        if (error) {
            throw error;
        }

        showToast('Thank you for your feedback!', 'success');
        
       
        const form = document.getElementById('feedbackForm');
        if (form) {
            form.reset();
        }

        return data;
    } catch (error) {
        showToast(error.message, 'danger');
        console.error('Feedback submission error:', error);
        throw error;
    }
}


async function getAllFeedback() {
    try {
        const { data, error } = await supabase
            .from('feedback')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) {
            throw error;
        }

        return data;
    } catch (error) {
        console.error('Error fetching feedback:', error);
        throw error;
    }
}

async function getAverageRating() {
    try {
        const { data, error } = await supabase
            .from('feedback')
            .select('rating');

        if (error) {
            throw error;
        }

        if (data.length === 0) {
            return 0;
        }

        const sum = data.reduce((acc, item) => acc + item.rating, 0);
        const average = sum / data.length;

        return average.toFixed(1);
    } catch (error) {
        console.error('Error calculating average rating:', error);
        return 0;
    }
}

async function getFeedbackStats() {
    try {
        const { data, error } = await supabase
            .from('feedback')
            .select('rating');

        if (error) {
            throw error;
        }

        const stats = {
            total: data.length,
            average: 0,
            distribution: {
                5: 0,
                4: 0,
                3: 0,
                2: 0,
                1: 0
            }
        };

        if (data.length > 0) {
           
            const sum = data.reduce((acc, item) => acc + item.rating, 0);
            stats.average = (sum / data.length).toFixed(1);

            data.forEach(item => {
                stats.distribution[item.rating]++;
            });
        }

        return stats;
    } catch (error) {
        console.error('Error fetching feedback stats:', error);
        return null;
    }
}


function displayStarRating(rating, container) {
    if (!container) return;

    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;
    const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);

    let html = '';
    
    
    for (let i = 0; i < fullStars; i++) {
        html += '<i class="fas fa-star text-warning"></i>';
    }
    
    if (hasHalfStar) {
        html += '<i class="fas fa-star-half-alt text-warning"></i>';
    }
    
    
    for (let i = 0; i < emptyStars; i++) {
        html += '<i class="far fa-star text-warning"></i>';
    }

    container.innerHTML = html;
}


function createStarRatingInput(inputElement) {
    if (!inputElement) return;

    const container = document.createElement('div');
    container.className = 'star-rating-input d-inline-block';
    
    for (let i = 1; i <= 5; i++) {
        const star = document.createElement('i');
        star.className = 'far fa-star text-warning fs-4 me-1';
        star.style.cursor = 'pointer';
        star.dataset.rating = i;
        
        star.addEventListener('mouseenter', () => {
            highlightStars(container, i);
        });

        star.addEventListener('click', () => {
            inputElement.value = i;
            selectStars(container, i);
        });
        
        container.appendChild(star);
    }
    
    container.addEventListener('mouseleave', () => {
        const currentRating = inputElement.value || 0;
        selectStars(container, currentRating);
    });
    
    inputElement.parentElement.appendChild(container);
    inputElement.style.display = 'none';
}

function highlightStars(container, rating) {
    const stars = container.querySelectorAll('i');
    stars.forEach((star, index) => {
        if (index < rating) {
            star.className = 'fas fa-star text-warning fs-4 me-1';
        } else {
            star.className = 'far fa-star text-warning fs-4 me-1';
        }
    });
}

function selectStars(container, rating) {
    highlightStars(container, rating);
}


// mentee-dashboard.js

document.addEventListener('DOMContentLoaded', () => {
    // Get references to DOM elements
    const videoGrid = document.getElementById('video-grid');
    const mentorGrid = document.getElementById('mentor-grid');
    const searchInput = document.getElementById('problem-search');
    const groupSuggestionArea = document.getElementById('group-suggestion-area');
    const aiChatBtn = document.querySelector('.ai-chat-box button');
    const newQuestionBtn = document.getElementById('new-question-btn');

    // Initialize Firebase references
    const auth = firebase.auth();
    const db = firebase.firestore();

    // Load our JSON data
    let appData = {};
    
    fetch('data.json')
        .then(response => response.json())
        .then(data => {
            appData = data;
            displayMentors(data.mentors);
            displayVideos(data.videos);
            displayTopics(data.topics);
        })
        .catch(error => {
            console.error('Error loading data:', error);
            mentorGrid.innerHTML = '<p class="error">Error loading mentors. Please try again.</p>';
        });

    function displayVideos(videos) {
        if (!videos || videos.length === 0) {
            videoGrid.innerHTML = '<p class="no-content">No videos available at the moment.</p>';
            return;
        }

        videoGrid.innerHTML = videos.map(video => `
            <div class="card video-card">
                <div class="card-header">
                    <h3 class="card-title">${video.title}</h3>
                    <span class="video-level ${video.level.toLowerCase()}">${video.level}</span>
                </div>
                <div class="video-stats">
                    <span><i class="fas fa-user"></i> ${formatNumber(video.views)} views</span>
                    <span><i class="fas fa-heart"></i> ${formatNumber(video.likes)}</span>
                    <span><i class="fas fa-clock"></i> ${video.duration}</span>
                </div>
                <div class="video-container">
                    <img src="${video.thumbnail}" alt="${video.title}" class="video-thumbnail">
                    <button class="play-btn" onclick="window.open('${video.url}', '_blank')">
                        <i class="fas fa-play"></i>
                    </button>
                </div>
                <div class="card-footer">
                    <div class="mentor-info">
                        <img src="${getMentorAvatar(video.mentor)}" alt="${video.mentor}" class="mentor-avatar">
                        <span>${video.mentor}</span>
                    </div>
                    <button class="btn btn-secondary" onclick="window.open('${video.url}', '_blank')">
                        Watch Now
                    </button>
                </div>
            </div>
        `).join('');
    }

    function displayMentors(mentors) {
        if (!mentors || mentors.length === 0) {
            mentorGrid.innerHTML = '<p class="no-content">No mentors available at the moment.</p>';
            return;
        }

        mentorGrid.innerHTML = mentors.map(mentor => `
            <div class="card mentor-card">
                <div class="mentor-header">
                    <img src="${mentor.avatar}" alt="${mentor.name}" class="mentor-avatar">
                    <div class="mentor-status ${mentor.availability.toLowerCase().replace(/\s+/g, '-')}">
                        ${mentor.availability}
                    </div>
                </div>
                <div class="mentor-info">
                    <h3 class="mentor-name">
                        ${mentor.name}
                        ${mentor.verified ? 
                            `<i class="fas fa-check-circle verified-icon" title="Verified Mentor"></i>` : 
                            ''}
                    </h3>
                    <p class="mentor-title">${mentor.subject}</p>
                    <div class="mentor-stats">
                        <span><i class="fas fa-users"></i> ${formatNumber(mentor.helpedCount)} helped</span>
                        <span><i class="fas fa-star"></i> ${mentor.rating}</span>
                        <span><i class="fas fa-clock"></i> ${mentor.experience}y exp</span>
                    </div>
                    <div class="mentor-skills">
                        ${mentor.skills.slice(0, 3).map(skill => 
                            `<span class="skill-badge">${skill}</span>`
                        ).join('')}
                        ${mentor.skills.length > 3 ? 
                            `<span class="skill-badge more">+${mentor.skills.length - 3}</span>` : 
                            ''}
                    </div>
                </div>
                <div class="mentor-actions">
                    <button class="btn btn-primary chat-btn" data-mentor-id="${mentor.id}">
                        <i class="fas fa-comment"></i> Chat Now
                    </button>
                    ${mentor.verified ? `
                        <button class="btn btn-premium" data-mentor-id="${mentor.id}">
                            <i class="fas fa-crown"></i> $${mentor.price}/hr
                        </button>
                    ` : ''}
                </div>
            </div>
        `).join('');

        setupMentorActions();
    }

    function displayTopics(topics) {
        if (!topics || topics.length === 0) {
            groupSuggestionArea.innerHTML = '<p class="no-content">No active topics.</p>';
            return;
        }

        groupSuggestionArea.innerHTML = topics.map(topic => `
            <div class="topic-card">
                <div class="topic-header">
                    <h4>${topic.name}</h4>
                    <span class="difficulty ${topic.difficulty.toLowerCase()}">${topic.difficulty}</span>
                </div>
                <p class="topic-description">${topic.description}</p>
                <div class="topic-stats">
                    <span><i class="fas fa-users"></i> ${formatNumber(topic.activeStudents)} active</span>
                    <span><i class="fas fa-user-tie"></i> ${topic.mentors.length} mentors</span>
                </div>
                <div class="topic-tags">
                    ${topic.tags.map(tag => `<span class="topic-tag">${tag}</span>`).join('')}
                </div>
                <button class="btn btn-secondary btn-block join-topic" data-topic-id="${topic.id}">
                    Join Discussion
                </button>
            </div>
        `).join('');

        setupTopicActions();
    }

    function setupMentorActions() {
        document.querySelectorAll('.chat-btn').forEach(button => {
            button.addEventListener('click', async (e) => {
                const mentorId = e.currentTarget.dataset.mentorId;
                const mentor = appData.mentors.find(m => m.id === mentorId);
                try {
                    showNotification('Chat request sent to ' + mentor.name);
                } catch (error) {
                    console.error("Error starting chat:", error);
                    showNotification("Couldn't start chat. Please try again.", 'error');
                }
            });
        });

        document.querySelectorAll('.btn-premium').forEach(button => {
            button.addEventListener('click', async (e) => {
                const mentorId = e.currentTarget.dataset.mentorId;
                const mentor = appData.mentors.find(m => m.id === mentorId);
                if (confirm(`Book a premium session with ${mentor.name} for $${mentor.price}/hour?`)) {
                    showNotification('Booking system coming soon!');
                }
            });
        });
    }

    function setupTopicActions() {
        document.querySelectorAll('.join-topic').forEach(button => {
            button.addEventListener('click', async (e) => {
                const topicId = e.currentTarget.dataset.topicId;
                const topic = appData.topics.find(t => t.id === topicId);
                showNotification(`Joined discussion: ${topic.name}`);
            });
        });
    }

    function setupSearch() {
        const skillCheckboxes = document.querySelectorAll('input[name="skill-filter"]');
        let selectedSkills = new Set();

        skillCheckboxes.forEach(checkbox => {
            checkbox.addEventListener('change', () => {
                if (checkbox.checked) {
                    selectedSkills.add(checkbox.value);
                } else {
                    selectedSkills.delete(checkbox.value);
                }
                performSearch();
            });
        });

        searchInput.addEventListener('input', debounce(performSearch, 300));
    }

    function performSearch() {
        const query = searchInput.value.trim().toLowerCase();
        
        if (!appData.mentors) return;
        
        const filteredMentors = appData.mentors.filter(mentor => {
            const matchesSkills = selectedSkills.size === 0 || 
                mentor.skills.some(skill => selectedSkills.has(skill));

            const matchesQuery = !query || 
                mentor.name.toLowerCase().includes(query) ||
                mentor.subject.toLowerCase().includes(query) ||
                mentor.skills.some(skill => skill.toLowerCase().includes(query));

            return matchesSkills && matchesQuery;
        });

        displayMentors(filteredMentors);
    }

    function showNotification(message, type = 'success') {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.innerHTML = `
            <i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i>
            ${message}
        `;
        document.body.appendChild(notification);
        setTimeout(() => {
            notification.classList.add('fade-out');
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }

    function getMentorAvatar(mentorName) {
        const mentor = appData.mentors.find(m => m.name === mentorName);
        return mentor ? mentor.avatar : `https://ui-avatars.com/api/?name=${encodeURIComponent(mentorName)}&background=random`;
    }

    function formatNumber(num) {
        return num >= 1000 ? (num/1000).toFixed(1) + 'k' : num;
    }

    function debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func.apply(this, args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    // Initialize search
    setupSearch();

    // Setup AI chat button
    aiChatBtn.addEventListener('click', () => {
        showNotification('AI Chat coming soon!');
    });

    // Setup new question button
    newQuestionBtn.addEventListener('click', () => {
        showNotification('New question form coming soon!');
    });
});
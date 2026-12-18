// ========================================
// INSTAGRAM SCHEDULER - DASHBOARD SCRIPT
// ========================================

document.addEventListener('DOMContentLoaded', () => {
    initNavigation();
    initModals();
    initToggles();
    initForms();
    showSection('dashboard'); // default section
});

// ---- Section Switching (Single Page App) ----
function showSection(sectionName) {
    // Hide all content sections
    const sections = document.querySelectorAll('.content-section');
    sections.forEach(section => {
        section.classList.remove('active');
    });

    // Show the requested section
    const targetSection = document.getElementById(`section-${sectionName}`);
    if (targetSection) {
        targetSection.classList.add('active');
    }

    // Update nav link active states
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        if (link.getAttribute('data-section') === sectionName) {
            link.classList.add('active');
        } else {
            link.classList.remove('active');
        }
    });

    // Update header title and actions based on section
    const headerTitle = document.getElementById('pageTitle');
    const searchBox = document.getElementById('searchBox');
    const addBtn = document.getElementById('addBtn');

    const sectionConfigs = {
        dashboard: {
            title: 'Dashboard',
            showSearch: false,
            showAdd: false,
            addLabel: 'New Schedule',
            addIcon: 'fa-plus'
        },
        videos: {
            title: 'Videos',
            showSearch: true,
            showAdd: true,
            addLabel: 'Upload Video',
            addIcon: 'fa-cloud-arrow-up'
        },
        schedules: {
            title: 'Schedules',
            showSearch: true,
            showAdd: true,
            addLabel: 'New Schedule',
            addIcon: 'fa-plus'
        },
        analytics: {
            title: 'Analytics',
            showSearch: true,
            showAdd: false,
            addLabel: '',
            addIcon: ''
        },
        settings: {
            title: 'Settings',
            showSearch: false,
            showAdd: false,
            addLabel: '',
            addIcon: ''
        }
    };

    const config = sectionConfigs[sectionName] || sectionConfigs.dashboard;

    if (headerTitle) headerTitle.textContent = config.title;
    if (searchBox) searchBox.style.display = config.showSearch ? 'block' : 'none';
    if (addBtn) {
        addBtn.style.display = config.showAdd ? 'flex' : 'none';
        addBtn.innerHTML = config.addIcon ? `<i class="fa-solid ${config.addIcon}"></i> ${config.addLabel}` : '';
        addBtn.onclick = sectionName === 'videos' ? openUploadModal : openAddModal;
    }

    // Scroll to top
    window.scrollTo(0, 0);
}

// ---- Navigation Highlight ----
function initNavigation() {
    // Handled by showSection() now
}

// ---- Modals ----
function initModals() {
    const modals = document.querySelectorAll('.modal');
    modals.forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.style.display = 'none';
            }
        });
    });
}

function openUploadModal() {
    alert('Upload feature coming soon! In the full version, this would open a file picker for your video.');
}

function closeUploadModal() {
    const modal = document.getElementById('uploadModal');
    if (modal) modal.style.display = 'none';
}

function openAddModal() {
    const modal = document.getElementById('addModal');
    if (modal) {
        modal.style.display = 'flex';
    } else {
        alert('Schedule feature coming soon!');
    }
}

function closeAddModal() {
    const modal = document.getElementById('addModal');
    if (modal) modal.style.display = 'none';
}

// ---- Toggle Switches ----
function initToggles() {
    const toggles = document.querySelectorAll('.toggle-switch input');
    toggles.forEach(toggle => {
        toggle.addEventListener('change', (e) => {
            console.log(e.target.id, 'changed to', e.target.checked);
        });
    });
}

// ---- Forms ----
function initForms() {
    const scheduleForm = document.getElementById('scheduleForm');
    if (scheduleForm) {
        scheduleForm.addEventListener('submit', (e) => {
            e.preventDefault();
            alert('Video scheduled successfully!');
            closeAddModal();
            scheduleForm.reset();
        });
    }

    const logoutBtns = document.querySelectorAll('.btn-logout');
    logoutBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            logout();
        });
    });
}

// ---- Instagram Profile Picture ----
async function loadProfilePic() {
    const usernameInput = document.getElementById('igUsername');
    const preview = document.getElementById('profilePreview');
    const avatar = document.getElementById('profileAvatar');
    const img = document.getElementById('profileImg');
    const hint = document.getElementById('previewHint');

    const username = usernameInput.value.trim();

    if (!username) {
        preview.style.display = 'none';
        hint.textContent = 'Enter a username to see your profile icon';
        hint.style.display = 'block';
        return;
    }

    avatar.style.display = 'none';
    img.style.display = 'none';
    hint.style.display = 'block';
    hint.textContent = 'Loading profile...';
    hint.style.color = '#64748b';

    try {
        const response = await fetch(`https://instagram.com/${username}/?__a=1&__d=dis`, {
            mode: 'cors'
        });

        if (response.ok) {
            const data = await response.json();
            const profilePicUrl = data.graphql?.user?.profile_pic_url_hd 
                || data.graphql?.user?.profile_pic_url;

            if (profilePicUrl) {
                img.src = profilePicUrl;
                img.style.display = 'block';
                avatar.style.display = 'none';
                hint.textContent = `Profile found for @${username}`;
                hint.style.color = '#16a34a';
                return;
            }
        }

        throw new Error('Profile not found');
    } catch (err) {
        avatar.style.display = 'flex';
        avatar.textContent = username.charAt(0).toUpperCase();
        img.style.display = 'none';
        hint.textContent = `Could not load profile for @${username}. Showing initial instead.`;
        hint.style.color = '#ef4444';
    }
}

// ---- Utility Functions ----
function logout() {
    if (confirm('Are you sure you want to logout?')) {
        alert('Logged out successfully');
        showSection('dashboard');
    }
}

function disconnectAccount() {
    if (confirm('Disconnect your Instagram account?')) {
        alert('Account disconnected');
        document.getElementById('igUsername').value = '';
        document.getElementById('profilePreview').style.display = 'none';
    }
}

function deleteAllData() {
    if (confirm('Delete ALL data? This cannot be undone.')) {
        alert('All data deleted');
    }
}

function uploadVideo() {
    const fileInput = document.getElementById('videoFile');
    if (!fileInput.files.length) {
        alert('Please select a video file');
        return;
    }
    alert(`Video "${fileInput.files[0].name}" uploaded successfully!`);
    fileInput.value = '';
}

// ---- Utility: Show toast notification ----
function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    toast.style.cssText = `
        position: fixed;
        bottom: 2rem;
        right: 2rem;
        padding: 1rem 1.5rem;
        background: ${type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#6366f1'};
        color: white;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 1000;
        font-size: 0.9rem;
        animation: slideIn 0.3s ease;
    `;
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}
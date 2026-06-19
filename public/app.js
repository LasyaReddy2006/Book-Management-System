// Global State
let token = localStorage.getItem('token') || '';
let currentUser = null;
let allBooks = [];
let activeGenreFilter = 'all';
let searchQuery = '';

const API_BASE = '/api/v1';

// DOM Elements
const authSection = document.getElementById('authSection');
const btnShowLogin = document.getElementById('btnShowLogin');
const authModal = document.getElementById('authModal');
const authModalClose = document.getElementById('authModalClose');
const tabLoginBtn = document.getElementById('tabLoginBtn');
const tabRegisterBtn = document.getElementById('tabRegisterBtn');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');

const inputSearch = document.getElementById('inputSearch');
const filterButtons = document.querySelectorAll('.btn-filter');
const btnAddBookTrigger = document.getElementById('btnAddBookTrigger');
const booksCount = document.getElementById('booksCount');
const loader = document.getElementById('loader');
const emptyState = document.getElementById('emptyState');
const booksGrid = document.getElementById('booksGrid');

const bookModal = document.getElementById('bookModal');
const bookModalClose = document.getElementById('bookModalClose');
const bookModalTitle = document.getElementById('bookModalTitle');
const bookModalSub = document.getElementById('bookModalSub');
const bookForm = document.getElementById('bookForm');
const bookIdInput = document.getElementById('bookId');
const bookTitleInput = document.getElementById('bookTitle');
const bookAuthorInput = document.getElementById('bookAuthor');
const bookGenreInput = document.getElementById('bookGenre');
const bookPriceInput = document.getElementById('bookPrice');

const uploadZone = document.getElementById('uploadZone');
const fileInput = document.getElementById('bookImage');
const uploadPrompt = document.getElementById('uploadPrompt');
const uploadPreview = document.getElementById('uploadPreview');
const previewImg = document.getElementById('previewImg');
const btnRemovePreview = document.getElementById('btnRemovePreview');
const btnCancelBook = document.getElementById('btnCancelBook');
const btnSaveBook = document.getElementById('btnSaveBook');

const toastContainer = document.getElementById('toastContainer');

// ==========================================================================
// Initialization & Auth State Management
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
    // Check if token exists and load user info
    if (token) {
        // Simple decode to get name or set placeholder
        currentUser = parseToken(token);
        updateAuthUI(true);
    } else {
        updateAuthUI(false);
    }
    
    // Fetch books initially
    fetchBooks();
    
    // Bind Event Listeners
    setupEventListeners();
});

// Helper: Parse JWT Payload
function parseToken(t) {
    try {
        const base64Url = t.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(window.atob(base64).split('').map(c => {
            return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        }).join(''));
        return JSON.parse(jsonPayload);
    } catch (e) {
        return null;
    }
}

// Update UI based on authentication status
function updateAuthUI(isAuthenticated) {
    if (isAuthenticated) {
        const userInitial = currentUser && currentUser.email ? currentUser.email.charAt(0).toUpperCase() : 'U';
        const userDisplayName = currentUser && currentUser.email ? currentUser.email.split('@')[0] : 'User';

        authSection.innerHTML = `
            <div class="user-badge">
                <div class="user-avatar">${userInitial}</div>
                <span class="user-name">${userDisplayName}</span>
            </div>
            <button class="btn btn-secondary" id="btnLogout">
                <i class="fa-solid fa-right-from-bracket"></i> Logout
            </button>
        `;
        
        // Show CRUD addition controls
        btnAddBookTrigger.style.display = 'inline-flex';
        
        // Bind the newly created logout button
        document.getElementById('btnLogout').addEventListener('click', logout);
    } else {
        authSection.innerHTML = `
            <button class="btn btn-primary" id="btnShowLogin">
                <i class="fa-solid fa-right-to-bracket"></i> Sign In
            </button>
        `;
        btnAddBookTrigger.style.display = 'none';
        
        // Re-bind click
        document.getElementById('btnShowLogin').addEventListener('click', () => {
            openModal(authModal);
        });
    }

    // Refresh books display to toggle card edit/delete controls
    renderBooks();
}

function logout() {
    token = '';
    currentUser = null;
    localStorage.removeItem('token');
    updateAuthUI(false);
    showToast('Logged out successfully', 'info');
}

// ==========================================================================
// API Calls & Data Manipulation
// ==========================================================================
async function fetchBooks() {
    loader.style.display = 'flex';
    emptyState.style.display = 'none';
    booksGrid.style.display = 'none';
    
    // Determine headers
    const headers = {};
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    
    try {
        const response = await fetch(`${API_BASE}/get/books`, {
            method: 'GET',
            headers: headers
        });
        
        if (response.status === 401) {
            // Token is invalid/expired
            if (token) logout();
        }
        
        const data = await response.json();
        if (response.ok) {
            allBooks = data.books || [];
            renderBooks();
        } else {
            showToast(data.message || 'Failed to fetch books', 'error');
        }
    } catch (err) {
        console.error(err);
        showToast('Server connection failed', 'error');
        emptyState.style.display = 'block';
    } finally {
        loader.style.display = 'none';
    }
}

async function saveBook(e) {
    e.preventDefault();
    
    const id = bookIdInput.value;
    const title = bookTitleInput.value.trim();
    const author = bookAuthorInput.value.trim();
    const genre = bookGenreInput.value;
    const price = bookPriceInput.value;
    
    if (!title || !author) {
        showToast('Title and Author are required', 'error');
        return;
    }
    
    // Check if adding and image is missing
    const isEditing = !!id;
    if (!isEditing && !fileInput.files[0]) {
        showToast('Please upload a cover image', 'error');
        return;
    }
    
    // Build multipart/form-data
    const formData = new FormData();
    formData.append('title', title);
    formData.append('author', author);
    formData.append('genre', genre);
    if (price) formData.append('price', price);
    
    if (fileInput.files[0]) {
        formData.append('image', fileInput.files[0]);
    }
    
    const submitBtn = btnSaveBook;
    const originalBtnHTML = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = `<div class="spinner" style="width: 18px; height: 18px; border-width: 2px;"></div> Saving...`;
    
    try {
        const url = isEditing ? `${API_BASE}/update/book/${id}` : `${API_BASE}/add/book`;
        const method = isEditing ? 'PUT' : 'POST';
        
        const response = await fetch(url, {
            method: method,
            headers: {
                'Authorization': `Bearer ${token}`
            },
            body: formData
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showToast(data.message || 'Book saved successfully', 'success');
            closeModal(bookModal);
            fetchBooks();
        } else {
            showToast(data.message || 'Error occurred while saving', 'error');
        }
    } catch (err) {
        console.error(err);
        showToast('Failed to save book. Check internet connection.', 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalBtnHTML;
    }
}

async function deleteBook(id) {
    if (!confirm('Are you sure you want to delete this book?')) return;
    
    try {
        const response = await fetch(`${API_BASE}/delete/book/${id}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showToast(data.message || 'Book deleted successfully', 'success');
            fetchBooks();
        } else {
            showToast(data.message || 'Failed to delete book', 'error');
        }
    } catch (err) {
        console.error(err);
        showToast('Connection error during deletion', 'error');
    }
}

// ==========================================================================
// Rendering & DOM Generation
// ==========================================================================
function renderBooks() {
    booksGrid.innerHTML = '';
    
    // Filter books based on search query and active genre
    const filtered = allBooks.filter(book => {
        const matchGenre = activeGenreFilter === 'all' || (book.genre && book.genre.toLowerCase() === activeGenreFilter.toLowerCase());
        const searchLower = searchQuery.toLowerCase();
        const matchSearch = !searchQuery || 
                            (book.title && book.title.toLowerCase().includes(searchLower)) ||
                            (book.author && book.author.toLowerCase().includes(searchLower)) ||
                            (book.genre && book.genre.toLowerCase().includes(searchLower));
        return matchGenre && matchSearch;
    });
    
    // Set counter
    booksCount.textContent = `${filtered.length} book${filtered.length === 1 ? '' : 's'} found`;
    
    if (filtered.length === 0) {
        emptyState.style.display = 'block';
        booksGrid.style.display = 'none';
        return;
    }
    
    emptyState.style.display = 'none';
    booksGrid.style.display = 'grid';
    
    filtered.forEach(book => {
        const card = document.createElement('div');
        card.className = 'book-card glassmorphism';
        
        // Format price
        const priceText = book.price ? `$${parseFloat(book.price).toFixed(2)}` : 'Free';
        const coverImage = book.image || 'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?q=80&w=600&auto=format&fit=crop';
        
        // Show edit/delete controls only if user is logged in
        let actionHTML = '';
        if (token) {
            actionHTML = `
                <div class="book-actions">
                    <button class="btn-icon btn-icon-edit" onclick="openEditBook('${book._id}')" title="Edit book details">
                        <i class="fa-solid fa-pen-to-square"></i>
                    </button>
                    <button class="btn-icon btn-icon-delete" onclick="deleteBook('${book._id}')" title="Delete book">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </div>
            `;
        }
        
        card.innerHTML = `
            <div class="book-image-wrapper">
                <img src="${coverImage}" alt="${book.title}" class="book-image" loading="lazy">
                ${book.genre ? `<span class="book-genre-badge">${book.genre}</span>` : ''}
            </div>
            <div class="book-info">
                <h3 class="book-title" title="${book.title}">${book.title}</h3>
                <p class="book-author">${book.author}</p>
                <div class="book-footer">
                    <span class="book-price">${priceText}</span>
                    ${actionHTML}
                </div>
            </div>
        `;
        booksGrid.appendChild(card);
    });
}

// Exposed globally so inline onclick handlers in cards can trigger them
window.openEditBook = function(id) {
    const book = allBooks.find(b => b._id === id);
    if (!book) return;
    
    bookModalTitle.textContent = 'Edit Book';
    bookModalSub.textContent = 'Change the book information. You can leave the cover image as is if you do not wish to update it.';
    bookIdInput.value = book._id;
    bookTitleInput.value = book.title;
    bookAuthorInput.value = book.author;
    bookGenreInput.value = book.genre || 'Fiction';
    bookPriceInput.value = book.price || '';
    
    // Load image preview
    if (book.image) {
        previewImg.src = book.image;
        uploadPrompt.style.display = 'none';
        uploadPreview.style.display = 'flex';
    } else {
        resetUploadZone();
    }
    
    openModal(bookModal);
};

// ==========================================================================
// Event Listeners & UI Interactions
// ==========================================================================
function setupEventListeners() {
    // Auth Modal buttons
    if (btnShowLogin) {
        btnShowLogin.addEventListener('click', () => openModal(authModal));
    }
    authModalClose.addEventListener('click', () => closeModal(authModal));
    
    // Auth tab toggles
    tabLoginBtn.addEventListener('click', () => toggleAuthTabs('login'));
    tabRegisterBtn.addEventListener('click', () => toggleAuthTabs('register'));
    
    // Forms submissions
    loginForm.addEventListener('submit', handleLogin);
    registerForm.addEventListener('submit', handleRegister);
    bookForm.addEventListener('submit', saveBook);
    
    // Open Add Book modal
    btnAddBookTrigger.addEventListener('click', () => {
        bookModalTitle.textContent = 'Add New Book';
        bookModalSub.textContent = 'Input book details and upload a cover image.';
        bookForm.reset();
        bookIdInput.value = '';
        resetUploadZone();
        openModal(bookModal);
    });
    
    bookModalClose.addEventListener('click', () => closeModal(bookModal));
    btnCancelBook.addEventListener('click', () => closeModal(bookModal));
    
    // Live Search
    inputSearch.addEventListener('input', (e) => {
        searchQuery = e.target.value.trim();
        renderBooks();
    });
    
    // Genre Filter Buttons
    filterButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            filterButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            activeGenreFilter = btn.dataset.genre;
            renderBooks();
        });
    });
    
    // Drag and Drop Cover Upload Zone
    uploadZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadZone.classList.add('dragover');
    });
    
    uploadZone.addEventListener('dragleave', () => {
        uploadZone.classList.remove('dragover');
    });
    
    uploadZone.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadZone.classList.remove('dragover');
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            fileInput.files = e.dataTransfer.files;
            handleCoverPreview(e.dataTransfer.files[0]);
        }
    });
    
    fileInput.addEventListener('change', (e) => {
        if (e.target.files && e.target.files[0]) {
            handleCoverPreview(e.target.files[0]);
        }
    });
    
    btnRemovePreview.addEventListener('click', (e) => {
        e.stopPropagation();
        resetUploadZone();
    });
}

// Modal Toggle Helpers
function openModal(modal) {
    modal.classList.add('active');
}

function closeModal(modal) {
    modal.classList.remove('active');
}

function toggleAuthTabs(tab) {
    if (tab === 'login') {
        tabLoginBtn.classList.add('active');
        tabRegisterBtn.classList.remove('active');
        loginForm.classList.add('active');
        registerForm.classList.remove('active');
    } else {
        tabLoginBtn.classList.remove('active');
        tabRegisterBtn.classList.add('active');
        loginForm.classList.remove('active');
        registerForm.classList.add('active');
    }
}

// Handle login submission
async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;
    
    const submitBtn = loginForm.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    
    try {
        const response = await fetch(`${API_BASE}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        
        const data = await response.json();
        
        if (response.ok && data.token) {
            token = data.token;
            localStorage.setItem('token', token);
            currentUser = parseToken(token);
            updateAuthUI(true);
            closeModal(authModal);
            loginForm.reset();
            showToast('Welcome back!', 'success');
            fetchBooks();
        } else {
            showToast(data.message || 'Login failed', 'error');
        }
    } catch (err) {
        console.error(err);
        showToast('Login request failed', 'error');
    } finally {
        submitBtn.disabled = false;
    }
}

// Handle registration submission
async function handleRegister(e) {
    e.preventDefault();
    const name = document.getElementById('registerName').value.trim();
    const email = document.getElementById('registerEmail').value.trim();
    const password = document.getElementById('registerPassword').value;
    
    const submitBtn = registerForm.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    
    try {
        const response = await fetch(`${API_BASE}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showToast('Registration successful! Please sign in.', 'success');
            toggleAuthTabs('login');
            registerForm.reset();
        } else {
            showToast(data.message || 'Registration failed', 'error');
        }
    } catch (err) {
        console.error(err);
        showToast('Registration request failed', 'error');
    } finally {
        submitBtn.disabled = false;
    }
}

// Image Preview inside Upload Zone
function handleCoverPreview(file) {
    if (!file.type.startsWith('image/')) {
        showToast('Only image files are allowed', 'error');
        resetUploadZone();
        return;
    }
    
    const reader = new FileReader();
    reader.onload = (e) => {
        previewImg.src = e.target.result;
        uploadPrompt.style.display = 'none';
        uploadPreview.style.display = 'flex';
    };
    reader.readAsDataURL(file);
}

function resetUploadZone() {
    fileInput.value = '';
    previewImg.src = '';
    uploadPrompt.style.display = 'block';
    uploadPreview.style.display = 'none';
}

// ==========================================================================
// Toast Notifications
// ==========================================================================
function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let iconClass = 'fa-circle-info';
    if (type === 'success') iconClass = 'fa-circle-check';
    if (type === 'error') iconClass = 'fa-triangle-exclamation';
    
    toast.innerHTML = `
        <i class="fa-solid ${iconClass} toast-icon"></i>
        <span class="toast-message">${message}</span>
    `;
    
    toastContainer.appendChild(toast);
    
    // Auto-remove after 4 seconds
    setTimeout(() => {
        toast.style.animation = 'slideIn 0.3s reverse forwards';
        toast.addEventListener('animationend', () => {
            toast.remove();
        });
    }, 4000);
}

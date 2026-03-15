// API Configuration
const API_BASE_URL = 'http://localhost:3000/api';

// State Management
let currentUser = null;
let authToken = null;

// DOM Elements
const loginScreen = document.getElementById('login-screen');
const dashboardScreen = document.getElementById('dashboard-screen');
const loginForm = document.getElementById('login-form');
const loginError = document.getElementById('login-error');
const logoutBtn = document.getElementById('logout-btn');
const userInfo = document.getElementById('user-info');

// Tab Elements
const tabButtons = document.querySelectorAll('.tab-btn');
const notificationsTab = document.getElementById('notifications-tab');
const calendarTab = document.getElementById('calendar-tab');
const studentsTab = document.getElementById('students-tab');

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    setupEventListeners();
});

// Setup Event Listeners
function setupEventListeners() {
    loginForm.addEventListener('submit', handleLogin);
    logoutBtn.addEventListener('click', handleLogout);
    
    tabButtons.forEach(btn => {
        btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });
}

// Check if user is already authenticated
function checkAuth() {
    const token = localStorage.getItem('authToken');
    const user = localStorage.getItem('currentUser');
    
    if (token && user) {
        authToken = token;
        currentUser = JSON.parse(user);
        showDashboard();
    }
}

// Handle Login
async function handleLogin(e) {
    e.preventDefault();
    
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    
    try {
        const response = await fetch(`${API_BASE_URL}/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ username, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            authToken = data.token;
            currentUser = data.user;
            
            localStorage.setItem('authToken', authToken);
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            
            showDashboard();
        } else {
            showError(data.error?.message || 'Error al iniciar sesión');
        }
    } catch (error) {
        showError('Error de conexión. Verifica que el servidor esté corriendo.');
    }
}

// Handle Logout
function handleLogout() {
    authToken = null;
    currentUser = null;
    localStorage.removeItem('authToken');
    localStorage.removeItem('currentUser');
    
    loginScreen.classList.add('active');
    dashboardScreen.classList.remove('active');
    loginForm.reset();
}

// Show Dashboard
function showDashboard() {
    loginScreen.classList.remove('active');
    dashboardScreen.classList.add('active');
    
    userInfo.textContent = `${currentUser.name} (${currentUser.role})`;
    
    // Load initial data
    loadNotifications();
    loadCalendar();
    loadStudents();
}

// Show Error Message
function showError(message) {
    loginError.textContent = message;
    loginError.classList.add('show');
    setTimeout(() => {
        loginError.classList.remove('show');
    }, 5000);
}

// Switch Tab
function switchTab(tabName) {
    tabButtons.forEach(btn => btn.classList.remove('active'));
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
    
    notificationsTab.classList.remove('active');
    calendarTab.classList.remove('active');
    studentsTab.classList.remove('active');
    
    document.getElementById(`${tabName}-tab`).classList.add('active');
}

// API Helper Function
async function apiRequest(endpoint, options = {}) {
    const defaultOptions = {
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${authToken}`
        }
    };
    
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...defaultOptions,
        ...options,
        headers: {
            ...defaultOptions.headers,
            ...options.headers
        }
    });
    
    if (response.status === 401) {
        handleLogout();
        throw new Error('Sesión expirada');
    }
    
    return response.json();
}

// Load Notifications
async function loadNotifications() {
    const listElement = document.getElementById('notifications-list');
    listElement.innerHTML = '<div class="loading">Cargando notificaciones...</div>';
    
    try {
        const data = await apiRequest('/notifications');
        
        if (data.length === 0) {
            listElement.innerHTML = `
                <div class="empty-state">
                    <h3>📭 No hay notificaciones</h3>
                    <p>No se encontraron notificaciones</p>
                </div>
            `;
            return;
        }
        
        listElement.innerHTML = data.map(notification => `
            <div class="list-item">
                <h4>${notification.title}</h4>
                <p>${notification.message}</p>
                <div class="meta">
                    <span>📅 ${new Date(notification.createdAt).toLocaleDateString('es-ES')}</span>
                    <span class="badge ${notification.priority === 'high' ? 'badge-warning' : 'badge-info'}">
                        ${notification.priority === 'high' ? 'Alta prioridad' : 'Normal'}
                    </span>
                </div>
            </div>
        `).join('');
    } catch (error) {
        listElement.innerHTML = `
            <div class="empty-state">
                <h3>⚠️ Error</h3>
                <p>${error.message}</p>
            </div>
        `;
    }
}

// Load Calendar
async function loadCalendar() {
    const listElement = document.getElementById('calendar-list');
    listElement.innerHTML = '<div class="loading">Cargando calendario...</div>';
    
    try {
        const data = await apiRequest('/calendar/school-days');
        
        if (data.length === 0) {
            listElement.innerHTML = `
                <div class="empty-state">
                    <h3>📅 No hay eventos</h3>
                    <p>No se encontraron eventos en el calendario</p>
                </div>
            `;
            return;
        }
        
        listElement.innerHTML = data.map(day => `
            <div class="list-item">
                <h4>${new Date(day.date).toLocaleDateString('es-ES', { 
                    weekday: 'long', 
                    year: 'numeric', 
                    month: 'long', 
                    day: 'numeric' 
                })}</h4>
                <p>${day.description || 'Sin descripción'}</p>
                <div class="meta">
                    <span class="badge ${day.isHoliday ? 'badge-warning' : 'badge-success'}">
                        ${day.isHoliday ? '🎉 Día festivo' : '📚 Día escolar'}
                    </span>
                </div>
            </div>
        `).join('');
    } catch (error) {
        listElement.innerHTML = `
            <div class="empty-state">
                <h3>⚠️ Error</h3>
                <p>${error.message}</p>
            </div>
        `;
    }
}

// Load Students
async function loadStudents() {
    const listElement = document.getElementById('students-list');
    listElement.innerHTML = '<div class="loading">Cargando estudiantes...</div>';
    
    try {
        let data;
        
        if (currentUser.role === 'teacher') {
            data = await apiRequest('/academic/teachers/me/students');
        } else if (currentUser.role === 'parent') {
            data = await apiRequest('/academic/parents/me/students');
        } else {
            listElement.innerHTML = `
                <div class="empty-state">
                    <h3>⚠️ Acceso no disponible</h3>
                    <p>Esta sección no está disponible para tu rol</p>
                </div>
            `;
            return;
        }
        
        if (data.length === 0) {
            listElement.innerHTML = `
                <div class="empty-state">
                    <h3>👨‍🎓 No hay estudiantes</h3>
                    <p>No se encontraron estudiantes asociados</p>
                </div>
            `;
            return;
        }
        
        listElement.innerHTML = data.map(student => `
            <div class="list-item">
                <h4>${student.firstName} ${student.lastName}</h4>
                <p>📧 ${student.email}</p>
                <p>📱 ${student.phone || 'Sin teléfono'}</p>
                <div class="meta">
                    <span class="badge badge-info">Curso: ${student.course?.name || 'N/A'}</span>
                </div>
            </div>
        `).join('');
    } catch (error) {
        listElement.innerHTML = `
            <div class="empty-state">
                <h3>⚠️ Error</h3>
                <p>${error.message}</p>
            </div>
        `;
    }
}

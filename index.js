document.addEventListener('DOMContentLoaded', function() {
            const GEMINI_API_KEY = "AIzaSyDFIEv5mshA-1YRZQYct2m9J660Ut69rjI";
            const GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent";
            
            const authContainer = document.getElementById('auth-container');
            const mainContainer = document.getElementById('main-container');
            const signinForm = document.getElementById('signin-form');
            const signupForm = document.getElementById('signup-form');
            const expenseForm = document.getElementById('expense-form');
            const expensesList = document.getElementById('expenses-list');
            const totalAmountEl = document.getElementById('total-amount');
            const logoutBtn = document.getElementById('logout-btn');
            const aiSuggestionText = document.getElementById('ai-suggestion-text');
            const askAiBtn = document.getElementById('ask-ai-btn');
            const aiResponse = document.getElementById('ai-response');
            const sendReportBtn = document.getElementById('send-report-btn');
            const emailNotification = document.getElementById('email-notification');
            const notificationText = document.getElementById('notification-text');
            const registeredEmail = document.getElementById('registered-email');
            const userName = document.getElementById('user-name');
            const userEmail = document.getElementById('user-email');
            const userAvatar = document.getElementById('user-avatar');
            const expensesLoading = document.getElementById('expenses-loading');
            const geminiLoading = document.getElementById('gemini-loading');
            const profileForm = document.getElementById('profile-form');
            const profileImageUpload = document.getElementById('profile-image-upload');
            const profileImageDisplay = document.getElementById('profile-image-display');
            const profileImagePreview = document.getElementById('profile-image-preview');
            const saveProfileImageBtn = document.getElementById('save-profile-image');
            
            let currentUser = null;
            let expenses = [];
            let expenseChart = null;
            let profileImageChanged = false;
            let profileImageData = null;
            
            const today = new Date().toISOString().split('T')[0];
            document.getElementById('expense-date').value = today;
            
            function showMainPage() {
                authContainer.style.display = 'none';
                mainContainer.style.display = 'block';
                loadUserData();
                renderExpenses();
                updateTotal();
                updateCategoryBreakdown();
                initializeChart();
                updateAiSuggestion();
                updateNavbarProfile();
            }
            
            function loadUserData() {
                const savedUser = localStorage.getItem('expenseTrackerUser');
                if (savedUser) {
                    currentUser = JSON.parse(savedUser);
                    userName.textContent = currentUser.name;
                    userEmail.textContent = currentUser.email;
                    registeredEmail.textContent = currentUser.email;
                    
                    if (currentUser.avatar) {
                        userAvatar.src = currentUser.avatar;
                    }
                    
                    const savedExpenses = localStorage.getItem(`expenses_${currentUser.email}`);
                    if (savedExpenses) {
                        expenses = JSON.parse(savedExpenses);
                    }
                }
            }
            
            function saveUserData() {
                localStorage.setItem('expenseTrackerUser', JSON.stringify(currentUser));
            }
            
            function saveExpenses() {
                localStorage.setItem(`expenses_${currentUser.email}`, JSON.stringify(expenses));
            }
            
            function updateNavbarProfile() {
                if (currentUser) {
                    userName.textContent = currentUser.name;
                    userEmail.textContent = currentUser.email;
                    
                    if (currentUser.avatar) {
                        userAvatar.src = currentUser.avatar;
                    } else {
                        userAvatar.src = '';
                    }
                }
            }
            
            signinForm.addEventListener('submit', function(e) {
                e.preventDefault();
                const email = document.getElementById('signin-email').value;
                const password = document.getElementById('signin-password').value;
                
                const users = JSON.parse(localStorage.getItem('expenseTrackerUsers') || '[]');
                const user = users.find(u => u.email === email && u.password === password);
                
                if (user) {
                    currentUser = user;
                    saveUserData();
                    showMainPage();
                    showNotification(`Welcome back, ${user.name}!`, 'success');
                } else {
                    showNotification('Invalid email or password', 'error');
                }
            });
            
            signupForm.addEventListener('submit', function(e) {
                e.preventDefault();
                const name = document.getElementById('signup-name').value;
                const email = document.getElementById('signup-email').value;
                const password = document.getElementById('signup-password').value;
                const confirmPassword = document.getElementById('signup-confirm-password').value;
                
                if (password !== confirmPassword) {
                    showNotification('Passwords do not match', 'error');
                    return;
                }
                
                const users = JSON.parse(localStorage.getItem('expenseTrackerUsers') || '[]');
                
                if (users.some(u => u.email === email)) {
                    showNotification('Email already registered', 'error');
                    return;
                }
                
                const newUser = { 
                    name, 
                    email, 
                    password,
                    phone: '',
                    monthlyBudget: 0,
                    avatar: ''
                };
                users.push(newUser);
                localStorage.setItem('expenseTrackerUsers', JSON.stringify(users));
                
                currentUser = newUser;
                saveUserData();
                showMainPage();
                showNotification(`Account created successfully! Welcome to ExpenseTrack Pro, ${name}`, 'success');
                
                sendEmailNotification(email, 'Welcome to ExpenseTrack Pro', `Hello ${name}, welcome to ExpenseTrack Pro! We're excited to help you manage your expenses.`);
            });
            
            expenseForm.addEventListener('submit', function(e) {
                e.preventDefault();
                const name = document.getElementById('expense-name').value;
                const amount = parseFloat(document.getElementById('expense-amount').value);
                const category = document.getElementById('expense-category').value;
                const date = document.getElementById('expense-date').value;
                
                const newExpense = {
                    id: Date.now(),
                    name,
                    amount,
                    category,
                    date,
                    timestamp: new Date().toISOString()
                };
                
                expenses.unshift(newExpense);
                saveExpenses();
                renderExpenses();
                updateTotal();
                updateCategoryBreakdown();
                updateChart();
                updateAiSuggestion();
                
                expenseForm.reset();
                document.getElementById('expense-date').value = today;
                
                showNotification(`Added "${name}" expense of $${amount.toFixed(2)}`, 'success');
            });
            
            function renderExpenses() {
                expensesLoading.style.display = 'none';
                
                if (expenses.length === 0) {
                    expensesList.innerHTML = `
                        <div class="text-center py-5">
                            <i class="fas fa-receipt fa-3x text-muted mb-3"></i>
                            <h5>No expenses yet</h5>
                            <p class="text-muted">Add your first expense using the form above</p>
                        </div>
                    `;
                    return;
                }
                
                let html = '';
                expenses.forEach(expense => {
                    const dateObj = new Date(expense.date);
                    const formattedDate = dateObj.toLocaleDateString('en-US', { 
                        month: 'short', 
                        day: 'numeric',
                        year: 'numeric'
                    });
                    
                    html += `
                        <div class="expense-item" data-id="${expense.id}">
                            <div class="d-flex justify-content-between align-items-start">
                                <div>
                                    <h6 class="mb-1">${expense.name}</h6>
                                    <span class="expense-category category-${expense.category.toLowerCase()}">${expense.category}</span>
                                    <span class="expense-date">${formattedDate}</span>
                                </div>
                                <div class="text-end">
                                    <div class="fw-bold fs-5">$${expense.amount.toFixed(2)}</div>
                                    <div class="delete-expense mt-1" onclick="deleteExpense(${expense.id})">
                                        <i class="fas fa-trash-alt"></i>
                                    </div>
                                </div>
                            </div>
                        </div>
                    `;
                });
                
                expensesList.innerHTML = html;
            }
            
            window.deleteExpense = function(id) {
                if (confirm('Are you sure you want to delete this expense?')) {
                    expenses = expenses.filter(expense => expense.id !== id);
                    saveExpenses();
                    renderExpenses();
                    updateTotal();
                    updateCategoryBreakdown();
                    updateChart();
                    updateAiSuggestion();
                    
                    showNotification('Expense deleted successfully', 'success');
                }
            };
            
            function updateTotal() {
                const total = expenses.reduce((sum, expense) => sum + expense.amount, 0);
                totalAmountEl.textContent = `$${total.toFixed(2)}`;
                
                if (currentUser && currentUser.monthlyBudget && total > currentUser.monthlyBudget) {
                    totalAmountEl.classList.add('text-danger');
                    totalAmountEl.classList.remove('text-primary');
                } else {
                    totalAmountEl.classList.remove('text-danger');
                    totalAmountEl.classList.add('text-primary');
                }
            }
            
            function updateCategoryBreakdown() {
                const categories = {};
                expenses.forEach(expense => {
                    if (!categories[expense.category]) {
                        categories[expense.category] = 0;
                    }
                    categories[expense.category] += expense.amount;
                });
                
                let html = '';
                for (const [category, amount] of Object.entries(categories)) {
                    const percentage = expenses.reduce((sum, e) => sum + e.amount, 0) > 0 
                        ? (amount / expenses.reduce((sum, e) => sum + e.amount, 0) * 100).toFixed(1)
                        : 0;
                    html += `
                        <div class="mb-2">
                            <div class="d-flex justify-content-between">
                                <span>${category}</span>
                                <span>$${amount.toFixed(2)} (${percentage}%)</span>
                            </div>
                            <div class="progress" style="height: 8px;">
                                <div class="progress-bar" role="progressbar" style="width: ${percentage}%"></div>
                            </div>
                        </div>
                    `;
                }
                
                document.getElementById('category-breakdown').innerHTML = html || '<p class="text-muted">No expenses to categorize</p>';
            }
            
            function initializeChart() {
                const ctx = document.getElementById('expenseChart').getContext('2d');
                
                const last7Days = [];
                for (let i = 6; i >= 0; i--) {
                    const date = new Date();
                    date.setDate(date.getDate() - i);
                    last7Days.push(date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
                }
                
                const amounts = last7Days.map(() => 0);
                
                expenses.forEach(expense => {
                    const expenseDate = new Date(expense.date);
                    const dateStr = expenseDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                    const index = last7Days.indexOf(dateStr);
                    if (index !== -1) {
                        amounts[index] += expense.amount;
                    }
                });
                
                expenseChart = new Chart(ctx, {
                    type: 'line',
                    data: {
                        labels: last7Days,
                        datasets: [{
                            label: 'Daily Expenses',
                            data: amounts,
                            borderColor: 'rgba(67, 97, 238, 1)',
                            backgroundColor: 'rgba(67, 97, 238, 0.1)',
                            borderWidth: 3,
                            fill: true,
                            tension: 0.4
                        }]
                    },
                    options: {
                        responsive: true,
                        plugins: {
                            legend: {
                                display: false
                            }
                        },
                        scales: {
                            y: {
                                beginAtZero: true,
                                grid: {
                                    display: true,
                                    color: 'rgba(0, 0, 0, 0.05)'
                                },
                                ticks: {
                                    callback: function(value) {
                                        return '$' + value;
                                    }
                                }
                            },
                            x: {
                                grid: {
                                    display: false
                                }
                            }
                        }
                    }
                });
            }
            
            function updateChart() {
                if (!expenseChart) return;
                
                const last7Days = [];
                for (let i = 6; i >= 0; i--) {
                    const date = new Date();
                    date.setDate(date.getDate() - i);
                    last7Days.push(date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
                }
                
                const amounts = last7Days.map(() => 0);
                
                expenses.forEach(expense => {
                    const expenseDate = new Date(expense.date);
                    const dateStr = expenseDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                    const index = last7Days.indexOf(dateStr);
                    if (index !== -1) {
                        amounts[index] += expense.amount;
                    }
                });
                
                expenseChart.data.labels = last7Days;
                expenseChart.data.datasets[0].data = amounts;
                expenseChart.update();
            }
            
            async function updateAiSuggestion() {
                const total = expenses.reduce((sum, expense) => sum + expense.amount, 0);
                const foodExpenses = expenses.filter(e => e.category === 'Food').reduce((sum, e) => sum + e.amount, 0);
                const shoppingExpenses = expenses.filter(e => e.category === 'Shopping').reduce((sum, e) => sum + e.amount, 0);
                
                if (expenses.length === 0) {
                    aiSuggestionText.textContent = "Start by adding your expenses to get personalized AI suggestions for better financial management.";
                    return;
                }
                
                try {
                    const prompt = `As a financial advisor, give one concise suggestion to help manage expenses based on this data: Total spent: $${total.toFixed(2)}, Food expenses: $${foodExpenses.toFixed(2)}, Shopping expenses: $${shoppingExpenses.toFixed(2)}. Keep it under 2 sentences.`;
                    
                    const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({
                            contents: [{
                                parts: [{
                                    text: prompt
                                }]
                            }]
                        })
                    });
                    
                    if (!response.ok) {
                        throw new Error('API request failed');
                    }
                    
                    const data = await response.json();
                    const suggestion = data.candidates[0].content.parts[0].text;
                    aiSuggestionText.textContent = suggestion;
                } catch (error) {
                    console.error('Gemini API error:', error);
                    const fallbackSuggestion = foodExpenses > total * 0.4 
                        ? "Your food expenses are quite high (over 40% of total). Consider meal planning and reducing dining out to save up to $200 monthly."
                        : "Your spending patterns look balanced. Consider setting aside 20% of income for savings to build financial security.";
                    aiSuggestionText.textContent = fallbackSuggestion;
                }
            }
            
            askAiBtn.addEventListener('click', async function() {
                const question = document.getElementById('ai-question').value;
                const includeData = document.getElementById('include-data').checked;
                
                if (!question.trim()) {
                    showNotification('Please enter a question for the AI', 'error');
                    return;
                }
                
                aiResponse.innerHTML = '';
                geminiLoading.style.display = 'block';
                
                try {
                    let prompt = `As a financial advisor, answer this question about expense management: "${question}"`;
                    
                    if (includeData && expenses.length > 0) {
                        const total = expenses.reduce((sum, expense) => sum + expense.amount, 0);
                        const categories = {};
                        expenses.forEach(expense => {
                            if (!categories[expense.category]) {
                                categories[expense.category] = 0;
                            }
                            categories[expense.category] += expense.amount;
                        });
                        
                        const categorySummary = Object.entries(categories)
                            .map(([cat, amount]) => `${cat}: $${amount.toFixed(2)}`)
                            .join(', ');
                        
                        prompt += ` The user has these expenses: Total: $${total.toFixed(2)}. Categories: ${categorySummary}.`;
                    }
                    
                    prompt += " Give practical, actionable advice in 3-4 sentences.";
                    
                    const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({
                            contents: [{
                                parts: [{
                                    text: prompt
                                }]
                            }]
                        })
                    });
                    
                    if (!response.ok) {
                        throw new Error('API request failed');
                    }
                    
                    const data = await response.json();
                    const aiAnswer = data.candidates[0].content.parts[0].text;
                    
                    aiResponse.innerHTML = `
                        <div class="gemini-response">
                            <div class="d-flex">
                                <div class="me-3">
                                    <i class="fas fa-robot text-primary fa-lg"></i>
                                </div>
                                <div>
                                    <strong>Gemini AI Response:</strong>
                                    <p class="mb-0 mt-1">${aiAnswer}</p>
                                </div>
                            </div>
                        </div>
                    `;
                } catch (error) {
                    console.error('Gemini API error:', error);
                    aiResponse.innerHTML = `
                        <div class="alert alert-warning">
                            <strong>Gemini AI is temporarily unavailable.</strong>
                            <p class="mb-0">Here's some general advice: Track expenses daily, create a budget with specific categories, and review spending weekly to identify areas for reduction.</p>
                        </div>
                    `;
                } finally {
                    geminiLoading.style.display = 'none';
                }
            });
            
            profileImageUpload.addEventListener('change', function(e) {
                const file = e.target.files[0];
                if (file) {
                    if (file.size > 5 * 1024 * 1024) {
                        showNotification('Image size should be less than 5MB', 'error');
                        return;
                    }
                    
                    const reader = new FileReader();
                    reader.onload = function(event) {
                        profileImageData = event.target.result;
                        profileImageDisplay.src = profileImageData;
                        profileImageDisplay.style.display = 'block';
                        profileImagePreview.style.display = 'none';
                        saveProfileImageBtn.style.display = 'block';
                        profileImageChanged = true;
                    };
                    reader.readAsDataURL(file);
                }
            });
            
            document.querySelector('.profile-image-container').addEventListener('click', function() {
                profileImageUpload.click();
            });
            
            saveProfileImageBtn.addEventListener('click', function() {
                if (profileImageData && currentUser) {
                    currentUser.avatar = profileImageData;
                    saveUserData();
                    updateNavbarProfile();
                    saveProfileImageBtn.style.display = 'none';
                    profileImageChanged = false;
                    showNotification('Profile image updated successfully', 'success');
                }
            });
            
            $('#profileModal').on('show.bs.modal', function() {
                if (currentUser) {
                    document.getElementById('profile-name').value = currentUser.name || '';
                    document.getElementById('profile-email').value = currentUser.email || '';
                    document.getElementById('profile-phone').value = currentUser.phone || '';
                    document.getElementById('profile-budget').value = currentUser.monthlyBudget || '';
                    
                    if (currentUser.avatar) {
                        profileImageDisplay.src = currentUser.avatar;
                        profileImageDisplay.style.display = 'block';
                        profileImagePreview.style.display = 'none';
                    } else {
                        profileImageDisplay.style.display = 'none';
                        profileImagePreview.style.display = 'flex';
                    }
                    
                    saveProfileImageBtn.style.display = 'none';
                    profileImageChanged = false;
                    profileImageData = null;
                }
            });
            
            profileForm.addEventListener('submit', function(e) {
                e.preventDefault();
                
                if (!currentUser) return;
                
                const name = document.getElementById('profile-name').value;
                const phone = document.getElementById('profile-phone').value;
                const budget = parseFloat(document.getElementById('profile-budget').value) || 0;
                
                currentUser.name = name;
                currentUser.phone = phone;
                currentUser.monthlyBudget = budget;
                
                if (profileImageChanged && profileImageData) {
                    currentUser.avatar = profileImageData;
                }
                
                saveUserData();
                updateNavbarProfile();
                updateTotal();
                
                $('#profileModal').modal('hide');
                showNotification('Profile updated successfully', 'success');
            });
            
            sendReportBtn.addEventListener('click', function() {
                const frequency = document.getElementById('notification-frequency').value;
                const email = currentUser.email;
                
                if (frequency === 'none') {
                    showNotification('Email notifications disabled', 'info');
                    return;
                }
                
                const total = expenses.reduce((sum, expense) => sum + expense.amount, 0);
                const categories = {};
                expenses.forEach(expense => {
                    if (!categories[expense.category]) {
                        categories[expense.category] = 0;
                    }
                    categories[expense.category] += expense.amount;
                });
                
                const categoryList = Object.entries(categories).map(([cat, amount]) => 
                    `${cat}: $${amount.toFixed(2)} (${total > 0 ? ((amount/total)*100).toFixed(1) : '0'}%)`
                ).join(', ');
                
                const subject = `Your ${frequency === 'weekly' ? 'Weekly' : 'Monthly'} Expense Report`;
                const body = `
Hello ${currentUser.name},

Here is your ${frequency === 'weekly' ? 'weekly' : 'monthly'} expense summary:

Total Expenses: $${total.toFixed(2)}
Number of Transactions: ${expenses.length}
Category Breakdown: ${categoryList || 'No categorized expenses'}

${currentUser.monthlyBudget && total > currentUser.monthlyBudget 
    ? `⚠️ You've exceeded your monthly budget of $${currentUser.monthlyBudget.toFixed(2)} by $${(total - currentUser.monthlyBudget).toFixed(2)}.`
    : total > 1000 
        ? 'Your spending is above $1000 this period. Consider reviewing discretionary expenses.'
        : 'Your spending is within a reasonable range.'}

View detailed insights and AI suggestions in your ExpenseTrack Pro dashboard.

Best regards,
ExpenseTrack Pro Team
                `;
                
                sendEmailNotification(email, subject, body);
                
                showNotification(`${frequency === 'weekly' ? 'Weekly' : 'Monthly'} report sent to ${email}`, 'success');
                $('#notificationModal').modal('hide');
            });
            
            function sendEmailNotification(to, subject, body) {
                console.log(`Email sent to: ${to}`);
                console.log(`Subject: ${subject}`);
                console.log(`Body: ${body}`);
                
                notificationText.textContent = `Expense report sent to ${to}`;
                showEmailNotification();
                
                const notificationBadge = document.getElementById('email-notification-badge');
                let count = parseInt(notificationBadge.textContent) || 0;
                notificationBadge.textContent = count + 1;
                notificationBadge.style.display = 'flex';
            }
            
            function showEmailNotification() {
                emailNotification.style.display = 'block';
                
                setTimeout(() => {
                    emailNotification.style.display = 'none';
                }, 5000);
            }
            
            window.hideNotification = function() {
                emailNotification.style.display = 'none';
            };
            
            function showNotification(message, type) {
                const toast = document.createElement('div');
                toast.className = `position-fixed bottom-0 end-0 p-3`;
                toast.style.zIndex = '1050';
                
                const bgColor = type === 'success' ? 'bg-success' : 'bg-danger';
                
                toast.innerHTML = `
                    <div class="toast show" role="alert">
                        <div class="toast-header ${bgColor} text-white">
                            <strong class="me-auto">${type === 'success' ? 'Success' : 'Error'}</strong>
                            <button type="button" class="btn-close btn-close-white" onclick="this.parentElement.parentElement.remove()"></button>
                        </div>
                        <div class="toast-body">
                            ${message}
                        </div>
                    </div>
                `;
                
                document.body.appendChild(toast);
                
                setTimeout(() => {
                    if (toast.parentNode) {
                        toast.parentNode.removeChild(toast);
                    }
                }, 3000);
            }
            
            logoutBtn.addEventListener('click', function() {
                currentUser = null;
                expenses = [];
                mainContainer.style.display = 'none';
                authContainer.style.display = 'block';
                
                document.getElementById('signin-form').reset();
                document.getElementById('signup-form').reset();
                
                showNotification('Logged out successfully', 'success');
            });
            
            const savedUser = localStorage.getItem('expenseTrackerUser');
            if (savedUser) {
                showMainPage();
            }
        });
    
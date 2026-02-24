/**
 * UI Components
 * Generates dynamic UI elements
 */

const Components = {
    /**
     * Creates a card element
     */
    card(title, content, extraClass = '') {
        return `
            <div class="card glass ${extraClass}">
                ${title ? `<div class="card-header"><h3>${title}</h3></div>` : ''}
                <div class="card-body">
                    ${content}
                </div>
            </div>
        `;
    },

    /**
     * Home Dashboard View
     */
    homeView(data) {
        return `
            <div class="dashboard-grid">
                <div class="welcome-section">
                    <h2>Good evening, ${data.user.name}</h2>
                    <p class="quote">"${this.getQuote()}"</p>
                </div>
                
                <div class="stats-row">
                    ${this.card('Tasks Today', `
                        <h3>${data.tasks.filter(t => t.today).length}</h3>
                        <p>${data.tasks.filter(t => !t.completed).length} pending</p>
                    `, 'stat-card')}
                    ${this.card('Productivity Streak', `
                        <h3>${data.user.streak} Days</h3>
                        <p>Keep the momentum!</p>
                    `, 'stat-card')}
                    ${this.card('Daily Savings', `
                        <h3>$${data.money.todaySpent || 0}</h3>
                        <p>Budget: $${data.money.budget}</p>
                    `, 'stat-card')}
                </div>

                <div class="charts-row">
                    <div class="card glass chart-large">
                        <div class="card-header">
                            <h3>Focus Distribution</h3>
                        </div>
                        <canvas id="weeklyChart"></canvas>
                    </div>
                </div>
            </div>
        `;
    },

    /**
     * Focus Workspace View
     */
    focusView(data) {
        return `
            <div class="focus-container">
                <div class="focus-header">
                    <div class="topic-tabs">
                        ${data.topics.map(topic => `
                            <button class="topic-tab ${topic.id === data.activeTopicId ? 'active' : ''}" data-topic-id="${topic.id}" style="--topic-color: ${topic.color}">
                                <i class="fas fa-${topic.icon}"></i> ${topic.name}
                            </button>
                        `).join('')}
                        <button class="add-topic-btn"><i class="fas fa-plus"></i></button>
                    </div>
                </div>

                <div class="focus-content">
                    <div class="focus-main">
                        <div class="card glass timer-card">
                            <div class="timer-display" id="focus-timer-display">00:00:00</div>
                            <div class="timer-controls">
                                <button class="btn-primary start-timer"><i class="fas fa-play"></i> Start</button>
                                <button class="btn-outline reset-timer"><i class="fas fa-redo"></i></button>
                            </div>
                        </div>

                        <div class="card glass tasks-card">
                            <div class="card-header">
                                <h3>To-do List</h3>
                            </div>
                            <div class="todo-input-group">
                                <input type="text" placeholder="Add a task..." class="todo-input">
                                <button class="add-todo-btn"><i class="fas fa-plus"></i></button>
                            </div>
                            <ul class="todo-list">
                                ${data.tasks.filter(t => t.topicId === data.activeTopicId).map(task => `
                                    <li class="todo-item ${task.completed ? 'completed' : ''}">
                                        <input type="checkbox" ${task.completed ? 'checked' : ''}>
                                        <span>${task.text}</span>
                                        <button class="delete-todo"><i class="fas fa-trash"></i></button>
                                    </li>
                                `).join('')}
                            </ul>
                        </div>
                    </div>

                    <div class="focus-side">
                        <div class="card glass notes-card">
                            <div class="card-header"><h3>Notes</h3></div>
                            <textarea placeholder="Write your notes here..."></textarea>
                        </div>
                        <div class="card glass progress-card">
                            <div class="card-header"><h3>Daily Progress</h3></div>
                            <div class="progress-bar-container">
                                <div class="progress-bar" style="width: ${data.tasks.length > 0 ? Math.round((data.tasks.filter(t => t.completed).length / data.tasks.length) * 100) : 0}%"></div>
                            </div>
                            <p>${data.tasks.length > 0 ? Math.round((data.tasks.filter(t => t.completed).length / data.tasks.length) * 100) : 0}% of daily goal reached</p>
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    getQuote() {
        const quotes = [
            "Small steps everyday lead to big results.",
            "Visualise your success and then go take it.",
            "Your only limit is your mind.",
            "Focus on being productive instead of busy."
        ];
        return quotes[Math.floor(Math.random() * quotes.length)];
    },

    /**
     * Initialize charts
     */
    initCharts() {
        const ctx = document.getElementById('weeklyChart');
        if (!ctx) return;

        new Chart(ctx, {
            type: 'line',
            data: {
                labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
                datasets: [{
                    label: 'Focus Hours',
                    data: [4, 6, 5, 8, 7, 3, 4],
                    borderColor: '#6366f1',
                    backgroundColor: 'rgba(99, 102, 241, 0.1)',
                    fill: true,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    y: { beginAtZero: true, grid: { color: 'rgba(255,255,255,0.05)' } },
                    x: { grid: { display: false } }
                }
            }
        });
    },
    /**
     * Money Tracker View
     */
    moneyView(data) {
        const balance = data.money.transactions.reduce((acc, t) => acc + t.amount, 0);
        return `
            <div class="money-container">
                <div class="stats-row">
                    ${this.card('Total Balance', `<h3>$${balance.toLocaleString()}</h3>`, 'stat-card')}
                    ${this.card('Today\'s Spent', `<h3>$${data.money.todaySpent || 0}</h3>`, 'stat-card')}
                    ${this.card('Monthly Budget', `<h3>$${data.money.budget}</h3>`, 'stat-card')}
                </div>

                <div class="money-content">
                    <div class="card glass transactions-card">
                        <div class="card-header">
                            <h3>Record Transaction</h3>
                        </div>
                        <form class="transaction-form" id="transaction-form">
                            <input type="text" placeholder="Description" class="form-input" id="trans-desc" required>
                            <input type="number" placeholder="Amount (negative for expense)" class="form-input" id="trans-amount" required>
                            <select class="form-input" id="trans-cat">
                                <option value="Food">Food</option>
                                <option value="Travel">Travel</option>
                                <option value="Study">Study</option>
                                <option value="Entertainment">Entertainment</option>
                                <option value="Income">Income</option>
                            </select>
                            <button type="submit" class="btn-primary">Add Transaction</button>
                        </form>
                    </div>

                    <div class="card glass history-card">
                        <div class="card-header"><h3>History</h3></div>
                        <div class="transaction-list">
                            ${data.money.transactions.map(t => `
                                <div class="transaction-item">
                                    <div class="trans-info">
                                        <div class="trans-icon ${t.amount > 0 ? 'income' : 'expense'}">
                                            <i class="fas fa-${t.amount > 0 ? 'arrow-down' : 'arrow-up'}"></i>
                                        </div>
                                        <div>
                                            <div class="trans-desc">${t.desc}</div>
                                            <div class="trans-meta">${t.category} • ${new Date(t.date).toLocaleDateString()}</div>
                                        </div>
                                    </div>
                                    <div class="trans-amount ${t.amount > 0 ? 'text-success' : 'text-danger'}">
                                        ${t.amount > 0 ? '+' : ''}$${Math.abs(t.amount)}
                                    </div>
                                </div>
                            `).reverse().join('')}
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    /**
     * Trackers View
     */
    trackersView(data) {
        const totalFocusSeconds = data.topics.reduce((acc, t) => acc + (t.time || 0), 0);
        const focusHours = (totalFocusSeconds / 3600).toFixed(1);
        const completedTasks = data.tasks.filter(t => t.completed).length;
        const totalTasks = data.tasks.length;
        const consistency = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

        return `
            <div class="trackers-container">
                <div class="stats-row">
                    ${this.card('Total Focus', `<h3>${focusHours}h</h3>`, 'stat-card')}
                    ${this.card('Completed Tasks', `<h3>${completedTasks}</h3>`, 'stat-card')}
                    ${this.card('Avg Sleep', `<h3>${this.calculateAvgSleep(data)}h</h3>`, 'stat-card')}
                </div>
                <div class="charts-row">
                    <div class="card glass chart-large">
                        <div class="card-header"><h3>Deep Work Trends</h3></div>
                        <canvas id="trackerChart"></canvas>
                    </div>
                    <div class="card glass sleep-log-card">
                        <div class="card-header"><h3>Sleep Log</h3></div>
                        <form id="sleep-form" class="transaction-form" style="display: grid; grid-template-columns: 1fr 1fr auto; gap: 10px;">
                            <div class="input-group">
                                <label style="display:block; font-size:0.7rem; margin-bottom:4px; opacity:0.7;">Bedtime</label>
                                <input type="time" id="bedtime" class="form-input" required>
                            </div>
                            <div class="input-group">
                                <label style="display:block; font-size:0.7rem; margin-bottom:4px; opacity:0.7;">Wakeup</label>
                                <input type="time" id="wakeup" class="form-input" required>
                            </div>
                            <button type="submit" class="btn-primary" style="align-self: end; height: 42px;">Log</button>
                        </form>
                        <div id="sleep-history" style="margin-top: 1rem; max-height: 150px; overflow-y: auto;">
                            <!-- History will go here -->
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    /**
     * Analytics View
     */
    analyticsView(data) {
        const totalTasks = data.tasks.length;
        const completedTasks = data.tasks.filter(t => t.completed).length;
        const score = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

        return `
            <div class="analytics-container theme-indigo">
                <div class="stats-row">
                    <div class="card glass stat-card">
                        <div class="card-header"><h3>Productivity Score</h3></div>
                        <h2 class="counter" id="perf-score" style="color: var(--primary); font-size: 2.5rem;">${score}</h2>
                    </div>
                    <div class="card glass stat-card">
                        <div class="card-header"><h3>Total Topics</h3></div>
                        <h2 class="counter" id="growth-score" style="color: var(--secondary); font-size: 2.5rem;">${data.topics.length}</h2>
                    </div>
                </div>
                
                <div class="analytics-grid">
                    <div class="card glass">
                        <div class="card-header"><h3>Productivity Trend</h3></div>
                        <canvas id="trendChart"></canvas>
                    </div>
                    <div class="card glass">
                        <div class="card-header"><h3>Focus Allocation</h3></div>
                        <canvas id="distributionChart"></canvas>
                    </div>
                    <div class="card glass chart-full">
                        <div class="card-header"><h3>Sleep & Wakeup Trends</h3></div>
                        <canvas id="sleepChart"></canvas>
                    </div>
                </div>
            </div>
        `;
    },

    initTrendChart() {
        const ctx = document.getElementById('trendChart');
        if (!ctx) return;
        new Chart(ctx, {
            type: 'line',
            data: {
                labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
                datasets: [{
                    label: 'Score',
                    data: [0, 0, 0, 0],
                    borderColor: '#6366f1',
                    tension: 0.4,
                    fill: true,
                    backgroundColor: 'rgba(99, 102, 241, 0.1)'
                }]
            },
            options: { responsive: true, plugins: { legend: { display: false } } }
        });
    },

    initDistributionChart() {
        const ctx = document.getElementById('distributionChart');
        if (!ctx) return;
        new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Work', 'Health', 'Finance'],
                datasets: [{
                    data: [0, 0, 0],
                    backgroundColor: ['#6366f1', '#10b981', '#f59e0b'],
                    borderWidth: 0
                }]
            },
            options: { responsive: true, cutout: '70%', plugins: { legend: { position: 'bottom' } } }
        });
    },

    initTrackerCharts() {
        const ctx = document.getElementById('trackerChart');
        if (!ctx) return;
        new Chart(ctx, {
            type: 'bar',
            data: {
                labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
                datasets: [{
                    label: 'Hours',
                    data: [0, 0, 0, 0, 0, 0, 0],
                    backgroundColor: '#8b5cf6',
                    borderRadius: 8
                }]
            },
            options: { responsive: true, plugins: { legend: { display: false } } }
        });
    },

    initSleepChart(data) {
        const ctx = document.getElementById('sleepChart');
        if (!ctx) return;

        const sleepLogs = (data.sleep && data.sleep.logs) ? data.sleep.logs.slice(-7) : [];
        const labels = sleepLogs.map(l => new Date(l.date).toLocaleDateString(undefined, { weekday: 'short' }));

        const bedtimeData = sleepLogs.map(l => {
            const [h, m] = l.bedtime.split(':').map(Number);
            return h + m / 60;
        });

        const wakeupData = sleepLogs.map(l => {
            const [h, m] = l.wakeup.split(':').map(Number);
            return h + m / 60;
        });

        new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels.length ? labels : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
                datasets: [
                    {
                        label: 'Bedtime',
                        data: bedtimeData.length ? bedtimeData : [22, 23, 22, 23, 24, 23, 22],
                        borderColor: '#f59e0b',
                        backgroundColor: 'rgba(245, 158, 11, 0.1)',
                        tension: 0.4
                    },
                    {
                        label: 'Wakeup',
                        data: wakeupData.length ? wakeupData : [6, 7, 6, 7, 8, 7, 6],
                        borderColor: '#10b981',
                        backgroundColor: 'rgba(16, 185, 129, 0.1)',
                        tension: 0.4
                    }
                ]
            },
            options: {
                responsive: true,
                scales: {
                    y: {
                        min: 0,
                        max: 24,
                        ticks: {
                            callback: value => value + ':00'
                        }
                    }
                }
            }
        });
    },

    calculateAvgSleep(data) {
        if (!data.sleep || !data.sleep.logs || data.sleep.logs.length === 0) return 0;
        const totalHours = data.sleep.logs.reduce((acc, log) => {
            const [bh, bm] = log.bedtime.split(':').map(Number);
            const [wh, wm] = log.wakeup.split(':').map(Number);
            let duration = (wh + wm / 60) - (bh + bm / 60);
            if (duration < 0) duration += 24; // Handle sleeping past midnight
            return acc + duration;
        }, 0);
        return (totalHours / data.sleep.logs.length).toFixed(1);
    },

    /**
     * Extra Features View (Pomodoro, Goals, Habits)
     */
    extraView(data) {
        return `
            <div class="extra-container">
                <div class="focus-content">
                    <div class="focus-main">
                        <div class="card glass pomodoro-card">
                            <div class="card-header"><h3>Pomodoro Timer</h3></div>
                            <div class="timer-display" id="pomo-timer-display" style="font-size: 3rem; margin: 1rem 0;">25:00</div>
                            <div class="timer-controls">
                                <button class="btn-primary" id="start-pomo">Start Focus</button>
                                <button class="btn-outline" id="reset-pomo"><i class="fas fa-redo"></i></button>
                            </div>
                        </div>

                        <div class="card glass goals-card">
                            <div class="card-header"><h3>Active Goals</h3></div>
                            <div class="goals-list">
                                <p style="opacity: 0.5; font-style: italic;">Set new goals to track progress...</p>
                            </div>
                        </div>
                    </div>

                        <div class="card glass habits-card">
                            <div class="card-header"><h3>Daily Habits</h3></div>
                            <div class="habit-list">
                                <p style="opacity: 0.5; font-style: italic;">No habits tracked yet...</p>
                            </div>
                        </div>

                        <div class="card glass danger-zone" style="margin-top: 2rem; border: 1px solid rgba(239, 68, 68, 0.2);">
                            <div class="card-header"><h3>Danger Zone</h3></div>
                            <p style="font-size: 0.9rem; margin-bottom: 1rem; opacity: 0.7;">This will permanently clear all your tasks, topics, and settings.</p>
                            <button class="btn-outline" id="reset-app-btn" style="width: 100%; color: var(--danger); border-color: var(--danger);">Reset All Data</button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }
};

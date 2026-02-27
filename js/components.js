/**
 * UI Components
 * Generates dynamic UI elements — Fully functional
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
        const todayTasks = data.tasks.filter(t => t.today).length;
        const pendingTasks = data.tasks.filter(t => !t.completed).length;
        const completedToday = data.tasks.filter(t => t.today && t.completed).length;

        return `
            <div class="dashboard-grid">
                <div class="welcome-section">
                    <h2><span class="gradient-text">${Utils.getGreeting()}, ${data.user.name}</span></h2>
                    <p class="quote">"${this.getQuote()}"</p>
                </div>
                
                <div class="stats-row">
                    ${this.card('Tasks Today', `
                        <h3>${todayTasks}</h3>
                        <p>${pendingTasks} pending</p>
                    `, 'stat-card')}
                    ${this.card('Productivity Streak', `
                        <h3><span class="gradient-text">${data.user.streak} Days</span></h3>
                        <p>Keep the momentum!</p>
                    `, 'stat-card')}
                    ${this.card('Daily Savings', `
                        <h3><span class="gradient-text-money">₹${data.money.todaySpent || 0}</span></h3>
                        <p>Budget: ₹${data.money.budget}</p>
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
        const topicTasks = data.tasks.filter(t => t.topicId === data.activeTopicId);
        const totalTasks = topicTasks.length;
        const completedTasks = topicTasks.filter(t => t.completed).length;
        const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

        return `
            <div class="focus-container">
                <div class="focus-header">
                    <div class="topic-tabs">
                        ${data.topics.map(topic => `
                            <button class="topic-tab ${topic.id === data.activeTopicId ? 'active' : ''}" data-topic-id="${topic.id}" style="--topic-color: ${topic.color}">
                                <i class="fas fa-${topic.icon}"></i> ${topic.name}
                                <span class="delete-topic" data-topic-id="${topic.id}" title="Delete topic"><i class="fas fa-times"></i></span>
                            </button>
                        `).join('')}
                        <button class="add-topic-btn" title="Add new topic"><i class="fas fa-plus"></i></button>
                    </div>
                </div>

                ${data.topics.length === 0 ? `
                    <div class="empty-state">
                        <div class="empty-icon"><i class="fas fa-folder-plus"></i></div>
                        <h2>No Topics Yet</h2>
                        <p>Click the <strong>+</strong> button above to create your first topic and start tracking your tasks.</p>
                    </div>
                ` : `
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
                                ${topicTasks.length === 0 ?
                '<li class="todo-empty"><i class="fas fa-clipboard-list"></i> No tasks yet — add one above!</li>' :
                topicTasks.map(task => `
                                    <li class="todo-item ${task.completed ? 'completed' : ''}">
                                        <input type="checkbox" ${task.completed ? 'checked' : ''}>
                                        <span>${task.text}</span>
                                        <button class="delete-todo" title="Delete task"><i class="fas fa-trash"></i></button>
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
                                <div class="progress-bar" style="width: ${progress}%"></div>
                            </div>
                            <p>${progress}% of tasks completed (${completedTasks}/${totalTasks})</p>
                        </div>
                    </div>
                </div>
                `}
            </div>
        `;
    },

    getQuote() {
        const quotes = [
            "Small steps everyday lead to big results.",
            "Visualise your success and then go take it.",
            "Your only limit is your mind.",
            "Focus on being productive instead of busy.",
            "The secret of getting ahead is getting started.",
            "Don't watch the clock; do what it does — keep going.",
            "Success is the sum of small efforts repeated day in and day out."
        ];
        return quotes[Math.floor(Math.random() * quotes.length)];
    },

    /**
     * Initialize charts
     */
    initCharts(data) {
        const ctx = document.getElementById('weeklyChart');
        if (!ctx) return;

        // Only use real topic focus data
        const totalTime = (data && data.topics) ? data.topics.reduce((acc, t) => acc + (t.time || 0), 0) : 0;
        let focusData = [];
        let labels = [];

        if (totalTime > 0) {
            labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
            const avgHours = parseFloat((totalTime / 3600 / 7).toFixed(1));
            focusData = labels.map(() => avgHours);
        }

        new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Focus Hours',
                    data: focusData,
                    borderColor: '#6366f1',
                    backgroundColor: 'rgba(99, 102, 241, 0.1)',
                    fill: true,
                    tension: 0.4,
                    pointRadius: 5,
                    pointHoverRadius: 8,
                    pointBackgroundColor: '#6366f1',
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2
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
        const income = data.money.transactions.filter(t => t.amount > 0).reduce((acc, t) => acc + t.amount, 0);
        const expenses = data.money.transactions.filter(t => t.amount < 0).reduce((acc, t) => acc + Math.abs(t.amount), 0);

        return `
            <div class="money-container">
                <div class="stats-row">
                    ${this.card('Total Balance', `<h3 class="${balance >= 0 ? 'text-success' : 'text-danger'}">₹${balance.toLocaleString('en-IN')}</h3>`, 'stat-card')}
                    ${this.card('Total Income', `<h3 class="text-success">₹${income.toLocaleString('en-IN')}</h3>`, 'stat-card')}
                    ${this.card('Total Expenses', `<h3 class="text-danger">₹${expenses.toLocaleString('en-IN')}</h3>`, 'stat-card')}
                </div>

                <div class="money-content">
                    <div class="card glass transactions-card">
                        <div class="card-header">
                            <h3>Record Transaction</h3>
                        </div>
                        <form class="transaction-form" id="transaction-form">
                            <input type="text" placeholder="Description" class="form-input" id="trans-desc" required>
                            <input type="number" placeholder="Amount (negative for expense)" class="form-input" id="trans-amount" step="0.01" required>
                            <select class="form-input" id="trans-cat">
                                <option value="Food">🍕 Food</option>
                                <option value="Travel">🚗 Travel</option>
                                <option value="Study">📚 Study</option>
                                <option value="Entertainment">🎮 Entertainment</option>
                                <option value="Shopping">🛒 Shopping</option>
                                <option value="Bills">📄 Bills</option>
                                <option value="Income">💰 Income</option>
                            </select>
                            <button type="submit" class="btn-primary"><i class="fas fa-plus"></i> Add Transaction</button>
                        </form>
                    </div>

                    <div class="card glass history-card">
                        <div class="card-header"><h3>History</h3></div>
                        <div class="transaction-list">
                            ${data.money.transactions.length === 0 ?
                '<p style="opacity: 0.5; font-style: italic;">No transactions yet. Start recording!</p>' :
                data.money.transactions.slice().reverse().map(t => `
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
                                    <div class="trans-right">
                                        <div class="trans-amount ${t.amount > 0 ? 'text-success' : 'text-danger'}">
                                            ${t.amount > 0 ? '+' : ''}₹${Math.abs(t.amount).toFixed(2)}
                                        </div>
                                        <button class="delete-trans" data-id="${t.id}" title="Delete"><i class="fas fa-times"></i></button>
                                    </div>
                                </div>
                            `).join('')}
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

        return `
            <div class="trackers-container">
                <div class="stats-row">
                    ${this.card('Total Focus', `<h3>${focusHours}h</h3>`, 'stat-card')}
                    ${this.card('Completed Tasks', `<h3>${completedTasks}/${totalTasks}</h3>`, 'stat-card')}
                    ${this.card('Avg Sleep', `<h3>${this.calculateAvgSleep(data)}h</h3>`, 'stat-card')}
                </div>
                <div class="charts-row">
                    <div class="card glass chart-large">
                        <div class="card-header"><h3>Deep Work Trends</h3></div>
                        <canvas id="trackerChart"></canvas>
                    </div>
                    <div class="card glass sleep-log-card">
                        <div class="card-header"><h3><i class="fas fa-bed"></i> Sleep Log</h3></div>
                        <form id="sleep-form" class="sleep-form">
                            <div class="input-group">
                                <label>Bedtime</label>
                                <input type="time" id="bedtime" class="form-input" required>
                            </div>
                            <div class="input-group">
                                <label>Wakeup</label>
                                <input type="time" id="wakeup" class="form-input" required>
                            </div>
                            <button type="submit" class="btn-primary sleep-log-btn"><i class="fas fa-plus"></i> Log</button>
                        </form>
                        <div id="sleep-history" class="sleep-history-container">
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
                        <h2 class="counter gradient-text-analytics" id="perf-score" style="font-size: 2.5rem;">${score}%</h2>
                    </div>
                    <div class="card glass stat-card">
                        <div class="card-header"><h3>Total Topics</h3></div>
                        <h2 class="counter gradient-text" id="growth-score" style="font-size: 2.5rem;">${data.topics.length}</h2>
                    </div>
                    <div class="card glass stat-card">
                        <div class="card-header"><h3>Tasks Completed</h3></div>
                        <h2 class="counter gradient-text-money" style="font-size: 2.5rem;">${completedTasks}</h2>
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

    initTrendChart(data) {
        const ctx = document.getElementById('trendChart');
        if (!ctx) return;

        // Calculate real weekly productivity scores from task data
        // Score = (completed tasks / total tasks) * 100 for each week
        let weeklyScores = [];
        let labels = [];

        if (data && data.tasks && data.tasks.length > 0) {
            const now = new Date();
            // Get scores for the last 4 weeks
            for (let w = 3; w >= 0; w--) {
                const weekStart = new Date(now);
                weekStart.setDate(now.getDate() - (w * 7) - now.getDay());
                weekStart.setHours(0, 0, 0, 0);
                const weekEnd = new Date(weekStart);
                weekEnd.setDate(weekStart.getDate() + 7);

                const weekTasks = data.tasks.filter(t => {
                    const created = new Date(t.createdAt);
                    return created >= weekStart && created < weekEnd;
                });

                if (weekTasks.length > 0) {
                    const score = Math.round((weekTasks.filter(t => t.completed).length / weekTasks.length) * 100);
                    weeklyScores.push(score);
                } else {
                    weeklyScores.push(0);
                }

                const monthDay = weekStart.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
                labels.push(monthDay);
            }
        }

        new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Completion %',
                    data: weeklyScores,
                    borderColor: '#6366f1',
                    tension: 0.4,
                    fill: true,
                    backgroundColor: 'rgba(99, 102, 241, 0.1)',
                    pointRadius: 5,
                    pointBackgroundColor: '#6366f1',
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2
                }]
            },
            options: {
                responsive: true,
                plugins: { legend: { display: false } },
                scales: {
                    y: {
                        beginAtZero: true,
                        max: 100,
                        ticks: { callback: v => v + '%' },
                        grid: { color: 'rgba(255,255,255,0.05)' }
                    },
                    x: { grid: { display: false } }
                }
            }
        });
    },

    initDistributionChart(data) {
        const ctx = document.getElementById('distributionChart');
        if (!ctx) return;

        // Build real data from topics, or fallback to empty
        let labels = [];
        let chartData = [];
        const colors = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6'];

        if (data && data.topics && data.topics.length > 0) {
            const topicsWithTime = data.topics.filter(t => (t.time || 0) > 0);
            if (topicsWithTime.length > 0) {
                labels = topicsWithTime.map(t => t.name);
                chartData = topicsWithTime.map(t => t.time);
            } else {
                // Topics exist but no time tracked yet
                labels = data.topics.map(t => t.name);
                chartData = data.topics.map(t => 1); // Equal slices to show available topics
            }
        }

        new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: chartData,
                    backgroundColor: colors.slice(0, labels.length),
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                cutout: '70%',
                plugins: {
                    legend: { position: 'bottom' }
                }
            }
        });
    },

    initTrackerCharts(data) {
        const ctx = document.getElementById('trackerChart');
        if (!ctx) return;

        // Only use real focus data
        const totalTime = (data && data.topics) ? data.topics.reduce((acc, t) => acc + (t.time || 0), 0) : 0;
        let barData = [];
        let labels = [];

        if (totalTime > 0) {
            labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
            const avgH = parseFloat((totalTime / 3600 / 7).toFixed(1));
            barData = labels.map(() => avgH);
        }

        new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Hours',
                    data: barData,
                    backgroundColor: 'rgba(124, 58, 237, 0.7)',
                    borderRadius: 8,
                    hoverBackgroundColor: '#8b5cf6'
                }]
            },
            options: {
                responsive: true,
                plugins: { legend: { display: false } },
                scales: {
                    y: { beginAtZero: true, grid: { color: 'rgba(255,255,255,0.05)' } },
                    x: { grid: { display: false } }
                }
            }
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
                labels: labels,
                datasets: [
                    {
                        label: 'Bedtime',
                        data: bedtimeData,
                        borderColor: '#f59e0b',
                        backgroundColor: 'rgba(245, 158, 11, 0.1)',
                        tension: 0.4,
                        pointRadius: 4,
                        pointBackgroundColor: '#f59e0b'
                    },
                    {
                        label: 'Wakeup',
                        data: wakeupData,
                        borderColor: '#10b981',
                        backgroundColor: 'rgba(16, 185, 129, 0.1)',
                        tension: 0.4,
                        pointRadius: 4,
                        pointBackgroundColor: '#10b981'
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
                        },
                        grid: { color: 'rgba(255,255,255,0.05)' }
                    },
                    x: { grid: { display: false } }
                }
            }
        });
    },

    calculateAvgSleep(data) {
        if (!data.sleep || !data.sleep.logs || data.sleep.logs.length === 0) return '0.0';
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
     * Extra Features View (Pomodoro, Goals, Habits) — Fixed HTML nesting
     */
    extraView(data) {
        return `
            <div class="extra-container">
                <div class="focus-content">
                    <div class="focus-main">
                        <div class="card glass pomodoro-card">
                            <div class="card-header"><h3><i class="fas fa-stopwatch"></i> Pomodoro Timer</h3></div>
                            <div class="timer-display" id="pomo-timer-display" style="font-size: 3rem; margin: 1rem 0;">25:00</div>
                            <div class="timer-controls">
                                <button class="btn-primary" id="start-pomo"><i class="fas fa-play"></i> Start Focus</button>
                                <button class="btn-outline" id="reset-pomo"><i class="fas fa-redo"></i></button>
                            </div>
                        </div>

                        <div class="card glass goals-card">
                            <div class="card-header"><h3><i class="fas fa-bullseye"></i> Active Goals</h3></div>
                            <div class="goals-list">
                                <p style="opacity: 0.5; font-style: italic;">Set new goals to track progress...</p>
                            </div>
                        </div>
                    </div>

                    <div class="focus-side">
                        <div class="card glass habits-card">
                            <div class="card-header"><h3><i class="fas fa-check-double"></i> Daily Habits</h3></div>
                            <div class="habit-list">
                                <p style="opacity: 0.5; font-style: italic;">No habits tracked yet...</p>
                            </div>
                        </div>

                        <div class="card glass danger-zone" style="border: 1px solid rgba(239, 68, 68, 0.2);">
                            <div class="card-header"><h3><i class="fas fa-exclamation-triangle"></i> Danger Zone</h3></div>
                            <p style="font-size: 0.9rem; margin-bottom: 1rem; opacity: 0.7;">This will permanently clear all your tasks, topics, and settings.</p>
                            <button class="btn-outline" id="reset-app-btn" style="width: 100%; color: var(--danger); border-color: var(--danger);"><i class="fas fa-trash-alt"></i> Reset All Data</button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }
};

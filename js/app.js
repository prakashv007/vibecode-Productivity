/**
 * Main Application - Ultima Productivity Dashboard
 * Fully functional with all event handlers and data persistence
 */

document.addEventListener('DOMContentLoaded', async () => {
    // Try loading data from Firestore first (for cross-device sync)
    await Store.loadFromCloud();

    // Initialize local defaults if needed
    Store.init();

    // App State
    const App = {
        currentTab: 'home',
        data: {
            user: Store.load(Store.KEYS.USER_DATA) || Store.getInitialState().user,
            tasks: Store.load(Store.KEYS.TASKS) || [],
            topics: Store.load(Store.KEYS.TOPICS) || [],
            money: Store.load(Store.KEYS.MONEY) || { transactions: [], budget: 0, todaySpent: 0 },
            sleep: Store.load(Store.KEYS.SLEEP) || { logs: [] },
            notes: Store.load(Store.KEYS.NOTES) || {},
            timers: {
                focus: { elapsed: 0, isRunning: false, lastTick: null },
                pomo: { remaining: 1500, isRunning: false, lastTick: null }
            }
        },

        timerIntervals: {},

        init() {
            this.bindEvents();
            this.renderTab(this.currentTab);
            this.applyTheme(this.data.user.theme);

            // Initial UI Updates
            const streakEl = document.getElementById('streak-count');
            if (streakEl) streakEl.innerText = this.data.user.streak;
        },

        bindEvents() {
            // Tab Navigation (Globally for both Sidebar and Bottom Nav)
            document.addEventListener('click', (e) => {
                const navItem = e.target.closest('.nav-item');
                if (navItem && navItem.hasAttribute('data-tab')) {
                    e.preventDefault();
                    const tab = navItem.getAttribute('data-tab');
                    this.switchTab(tab);
                }
            });

            // Theme Toggle (Unified)
            document.addEventListener('click', (e) => {
                const themeBtn = e.target.closest('.theme-toggle-btn');
                if (themeBtn) {
                    const newTheme = document.body.classList.contains('dark-mode') ? 'light' : 'dark';
                    this.applyTheme(newTheme);
                }
            });
        },

        switchTab(tabId) {
            this.currentTab = tabId;

            // Apply Theme Classes for Visual Identity
            document.body.classList.remove('theme-money', 'theme-analytics', 'theme-trackers');
            if (tabId === 'money') document.body.classList.add('theme-money');
            if (tabId === 'analytics') document.body.classList.add('theme-analytics');
            if (tabId === 'trackers') document.body.classList.add('theme-trackers');

            // Update UI active states
            document.querySelectorAll('.nav-item').forEach(item => {
                if (item.getAttribute('data-tab') === tabId) {
                    item.classList.add('active');
                } else {
                    item.classList.remove('active');
                }
            });

            // Update Title
            const titles = {
                home: 'Dashboard',
                focus: 'Focus',
                trackers: 'Trackers',
                money: 'Money',
                analytics: 'Analytics',
                extra: 'More'
            };
            document.getElementById('page-title').innerText = titles[tabId] || tabId.charAt(0).toUpperCase() + tabId.slice(1);

            // Render
            this.renderTab(tabId);
        },

        renderTab(tabId) {
            const container = document.getElementById('tab-content');

            // Render view and init charts
            switch (tabId) {
                case 'home':
                    container.innerHTML = Components.homeView(this.data);
                    Components.initCharts(this.data);
                    break;
                case 'focus':
                    // Ensure activeTopicId is set
                    if (!this.data.activeTopicId && this.data.topics.length > 0) {
                        this.data.activeTopicId = this.data.topics[0].id;
                    }
                    this.renderFocus();
                    break;
                case 'money':
                    container.innerHTML = Components.moneyView(this.data);
                    this.bindMoneyEvents();
                    break;
                case 'trackers':
                    container.innerHTML = Components.trackersView(this.data);
                    Components.initTrackerCharts(this.data);
                    this.bindSleepEvents();
                    break;
                case 'analytics':
                    container.innerHTML = Components.analyticsView(this.data);
                    Components.initTrendChart(this.data);
                    Components.initDistributionChart(this.data);
                    Components.initSleepChart(this.data);
                    break;
                case 'extra':
                    container.innerHTML = Components.extraView(this.data);
                    this.bindExtraEvents();
                    break;
            }
        },

        renderFocus() {
            const container = document.getElementById('tab-content');
            container.innerHTML = Components.focusView(this.data);
            this.bindFocusEvents();
            this.updateTimerDisplay('focus');
        },

        // ─── FOCUS TAB EVENTS ───────────────────────────
        bindFocusEvents() {
            // Topic switching
            document.querySelectorAll('.topic-tab').forEach(tab => {
                tab.addEventListener('click', (e) => {
                    // Don't switch topic if clicking the delete button
                    if (e.target.closest('.delete-topic')) return;
                    // Save current notes before switching
                    this.saveCurrentNotes();
                    this.data.activeTopicId = tab.getAttribute('data-topic-id');
                    this.renderFocus();
                });
            });

            // DELETE TOPIC
            document.querySelectorAll('.delete-topic').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const topicId = btn.getAttribute('data-topic-id');
                    const topic = this.data.topics.find(t => t.id === topicId);
                    if (topic && confirm(`Delete topic "${topic.name}" and all its tasks?`)) {
                        // Remove topic
                        this.data.topics = this.data.topics.filter(t => t.id !== topicId);
                        Store.save(Store.KEYS.TOPICS, this.data.topics);
                        // Remove associated tasks
                        this.data.tasks = this.data.tasks.filter(t => t.topicId !== topicId);
                        Store.save(Store.KEYS.TASKS, this.data.tasks);
                        // Remove associated notes
                        delete this.data.notes[topicId];
                        Store.save(Store.KEYS.NOTES, this.data.notes);
                        // Switch to first remaining topic or clear
                        this.data.activeTopicId = this.data.topics.length > 0 ? this.data.topics[0].id : null;
                        this.renderFocus();
                    }
                });
            });

            // ADD TOPIC
            const addTopicBtn = document.querySelector('.add-topic-btn');
            if (addTopicBtn) {
                addTopicBtn.addEventListener('click', () => {
                    this.showTopicModal();
                });
            }

            // ADD TASK
            const addTodoBtn = document.querySelector('.add-todo-btn');
            const todoInput = document.querySelector('.todo-input');
            if (addTodoBtn && todoInput) {
                const addTask = () => {
                    const text = todoInput.value.trim();
                    if (text) {
                        const newTask = {
                            id: Utils.uuid(),
                            text: text,
                            completed: false,
                            topicId: this.data.activeTopicId,
                            today: true,
                            createdAt: new Date().toISOString()
                        };
                        this.data.tasks.push(newTask);
                        Store.save(Store.KEYS.TASKS, this.data.tasks);
                        this.renderFocus();
                    }
                };

                addTodoBtn.addEventListener('click', addTask);
                todoInput.addEventListener('keypress', (e) => {
                    if (e.key === 'Enter') addTask();
                });
            }

            // TOGGLE TASK COMPLETION
            document.querySelectorAll('.todo-item input[type="checkbox"]').forEach((checkbox, index) => {
                checkbox.addEventListener('change', () => {
                    const topicTasks = this.data.tasks.filter(t => t.topicId === this.data.activeTopicId);
                    if (topicTasks[index]) {
                        topicTasks[index].completed = checkbox.checked;
                        Store.save(Store.KEYS.TASKS, this.data.tasks);
                        this.renderFocus();
                    }
                });
            });

            // DELETE TASK
            document.querySelectorAll('.delete-todo').forEach((btn, index) => {
                btn.addEventListener('click', () => {
                    const topicTasks = this.data.tasks.filter(t => t.topicId === this.data.activeTopicId);
                    if (topicTasks[index]) {
                        const taskId = topicTasks[index].id;
                        this.data.tasks = this.data.tasks.filter(t => t.id !== taskId);
                        Store.save(Store.KEYS.TASKS, this.data.tasks);
                        this.renderFocus();
                    }
                });
            });

            // NOTES PERSISTENCE
            const textarea = document.querySelector('.notes-card textarea');
            if (textarea) {
                // Load saved notes for this topic
                textarea.value = this.data.notes[this.data.activeTopicId] || '';
                textarea.addEventListener('input', Utils.debounce(() => {
                    this.data.notes[this.data.activeTopicId] = textarea.value;
                    Store.save(Store.KEYS.NOTES, this.data.notes);
                }, 500));
            }

            // Timer Controls
            const startBtn = document.querySelector('.start-timer');
            const resetBtn = document.querySelector('.reset-timer');

            if (startBtn) {
                this.updateBtnState(startBtn, this.data.timers.focus.isRunning);
                startBtn.addEventListener('click', () => {
                    this.toggleTimer('focus');
                    this.updateBtnState(startBtn, this.data.timers.focus.isRunning);
                });
            }

            if (resetBtn) {
                resetBtn.addEventListener('click', () => {
                    // Save elapsed time to the active topic
                    if (this.data.timers.focus.elapsed > 0 && this.data.activeTopicId) {
                        const topic = this.data.topics.find(t => t.id === this.data.activeTopicId);
                        if (topic) {
                            topic.time = (topic.time || 0) + this.data.timers.focus.elapsed;
                            Store.save(Store.KEYS.TOPICS, this.data.topics);
                        }
                    }
                    this.resetTimer('focus');
                    if (startBtn) this.updateBtnState(startBtn, false);
                });
            }
        },

        saveCurrentNotes() {
            const textarea = document.querySelector('.notes-card textarea');
            if (textarea && this.data.activeTopicId) {
                this.data.notes[this.data.activeTopicId] = textarea.value;
                Store.save(Store.KEYS.NOTES, this.data.notes);
            }
        },

        // ─── TOPIC CREATE MODAL ────────────────────────
        showTopicModal() {
            // Remove any existing modal
            const existing = document.getElementById('topic-modal');
            if (existing) existing.remove();

            const icons = [
                { icon: 'book', label: 'Book' },
                { icon: 'code', label: 'Code' },
                { icon: 'graduation-cap', label: 'Study' },
                { icon: 'flask', label: 'Science' },
                { icon: 'calculator', label: 'Math' },
                { icon: 'language', label: 'Language' },
                { icon: 'briefcase', label: 'Work' },
                { icon: 'laptop-code', label: 'Dev' },
                { icon: 'dumbbell', label: 'Fitness' },
                { icon: 'music', label: 'Music' },
                { icon: 'palette', label: 'Art' },
                { icon: 'heart', label: 'Health' },
                { icon: 'pen-fancy', label: 'Writing' },
                { icon: 'chart-line', label: 'Finance' },
                { icon: 'gamepad', label: 'Gaming' },
                { icon: 'star', label: 'General' }
            ];
            const colors = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316'];

            const modal = document.createElement('div');
            modal.id = 'topic-modal';
            modal.className = 'topic-modal-overlay';
            modal.innerHTML = `
                <div class="topic-modal">
                    <h3><i class="fas fa-plus-circle"></i> New Topic</h3>
                    <div class="modal-field">
                        <label>Topic Name</label>
                        <input type="text" id="topic-name-input" class="form-input" placeholder="e.g. Physics, DSA, English..." autofocus>
                    </div>
                    <div class="modal-field">
                        <label>Choose Icon</label>
                        <div class="icon-picker-grid">
                            ${icons.map((ic, i) => `
                                <div class="icon-pick-btn ${i === 0 ? 'selected' : ''}" data-icon="${ic.icon}" title="${ic.label}">
                                    <i class="fas fa-${ic.icon}"></i>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                    <div class="modal-actions">
                        <button class="btn-secondary modal-cancel">Cancel</button>
                        <button class="btn-primary modal-create">Create Topic</button>
                    </div>
                </div>
            `;

            document.body.appendChild(modal);

            let selectedIcon = icons[0].icon;

            // Icon selection
            modal.querySelectorAll('.icon-pick-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    modal.querySelectorAll('.icon-pick-btn').forEach(b => b.classList.remove('selected'));
                    btn.classList.add('selected');
                    selectedIcon = btn.getAttribute('data-icon');
                    // Re-focus the name input after icon selection
                    document.getElementById('topic-name-input').focus();
                });
            });

            // Stop propagation on inner modal to prevent overlay dismiss
            modal.querySelector('.topic-modal').addEventListener('click', (e) => e.stopPropagation());

            // Cancel
            modal.querySelector('.modal-cancel').addEventListener('click', () => modal.remove());
            modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });

            // Create
            const createTopic = () => {
                const name = document.getElementById('topic-name-input').value.trim();
                if (!name) {
                    document.getElementById('topic-name-input').style.borderColor = '#ef4444';
                    return;
                }
                const newTopic = {
                    id: Utils.uuid(),
                    name: name,
                    color: colors[this.data.topics.length % colors.length],
                    icon: selectedIcon,
                    time: 0
                };
                this.data.topics.push(newTopic);
                Store.save(Store.KEYS.TOPICS, this.data.topics);
                this.data.activeTopicId = newTopic.id;
                modal.remove();
                this.renderFocus();
            };

            modal.querySelector('.modal-create').addEventListener('click', createTopic);
            document.getElementById('topic-name-input').addEventListener('keypress', (e) => {
                if (e.key === 'Enter') createTopic();
            });

            // Focus the input
            setTimeout(() => document.getElementById('topic-name-input').focus(), 100);
        },

        // ─── MONEY TAB EVENTS ───────────────────────────
        bindMoneyEvents() {
            const form = document.getElementById('transaction-form');
            if (form) {
                form.addEventListener('submit', (e) => {
                    e.preventDefault();
                    const desc = document.getElementById('trans-desc').value.trim();
                    const amount = parseFloat(document.getElementById('trans-amount').value);
                    const category = document.getElementById('trans-cat').value;

                    if (desc && !isNaN(amount)) {
                        const transaction = {
                            id: Utils.uuid(),
                            desc: desc,
                            amount: amount,
                            category: category,
                            date: new Date().toISOString()
                        };
                        this.data.money.transactions.push(transaction);

                        // Update today's spent (only negative amounts = expenses)
                        if (amount < 0) {
                            this.data.money.todaySpent = (this.data.money.todaySpent || 0) + Math.abs(amount);
                        }

                        Store.save(Store.KEYS.MONEY, this.data.money);
                        this.renderTab('money');
                    }
                });
            }

            // DELETE TRANSACTION
            document.querySelectorAll('.delete-trans').forEach(btn => {
                btn.addEventListener('click', () => {
                    const id = btn.getAttribute('data-id');
                    this.data.money.transactions = this.data.money.transactions.filter(t => t.id !== id);
                    Store.save(Store.KEYS.MONEY, this.data.money);
                    this.renderTab('money');
                });
            });
        },

        // ─── EXTRA/MORE TAB EVENTS ──────────────────────
        bindExtraEvents() {
            const startPomo = document.getElementById('start-pomo');
            const resetPomo = document.getElementById('reset-pomo');

            if (startPomo) {
                this.updateBtnState(startPomo, this.data.timers.pomo.isRunning, 'Start Focus', 'Pause');
                startPomo.addEventListener('click', () => {
                    this.toggleTimer('pomo');
                    this.updateBtnState(startPomo, this.data.timers.pomo.isRunning, 'Start Focus', 'Pause');
                });
            }

            if (resetPomo) {
                resetPomo.addEventListener('click', () => {
                    this.resetTimer('pomo');
                    if (startPomo) this.updateBtnState(startPomo, false, 'Start Focus', 'Pause');
                });
            }

            // App Reset
            const resetAppBtn = document.getElementById('reset-app-btn');
            if (resetAppBtn) {
                resetAppBtn.addEventListener('click', () => {
                    if (confirm('Are you sure you want to delete ALL data? This cannot be undone.')) {
                        Store.clearAll();
                    }
                });
            }
            this.updateTimerDisplay('pomo');
        },

        // ─── SLEEP LOG EVENTS ───────────────────────────
        bindSleepEvents() {
            const form = document.getElementById('sleep-form');
            if (form) {
                form.addEventListener('submit', (e) => {
                    e.preventDefault();
                    const bedtime = document.getElementById('bedtime').value;
                    const wakeup = document.getElementById('wakeup').value;

                    if (bedtime && wakeup) {
                        const log = {
                            id: Utils.uuid(),
                            bedtime: bedtime,
                            wakeup: wakeup,
                            date: new Date().toISOString()
                        };
                        this.data.sleep.logs.push(log);
                        Store.save(Store.KEYS.SLEEP, this.data.sleep);
                        this.renderTab('trackers');
                    }
                });
            }

            // Render sleep history
            this.renderSleepHistory();

            // DELETE SLEEP LOG
            document.querySelectorAll('.delete-sleep').forEach(btn => {
                btn.addEventListener('click', () => {
                    const id = btn.getAttribute('data-id');
                    this.data.sleep.logs = this.data.sleep.logs.filter(l => l.id !== id);
                    Store.save(Store.KEYS.SLEEP, this.data.sleep);
                    this.renderTab('trackers');
                });
            });
        },

        renderSleepHistory() {
            const history = document.getElementById('sleep-history');
            if (history) {
                const logs = this.data.sleep.logs.slice(-5).reverse();
                if (logs.length === 0) {
                    history.innerHTML = '<p style="opacity: 0.5; font-style: italic; font-size: 0.85rem;">No sleep logs yet. Start tracking your sleep!</p>';
                } else {
                    history.innerHTML = logs.map(l => {
                        // Calculate duration
                        const [bh, bm] = l.bedtime.split(':').map(Number);
                        const [wh, wm] = l.wakeup.split(':').map(Number);
                        let duration = (wh + wm / 60) - (bh + bm / 60);
                        if (duration < 0) duration += 24;

                        return `
                        <div class="sleep-history-item">
                            <div class="sleep-history-left">
                                <span class="sleep-date">${new Date(l.date).toLocaleDateString()}</span>
                                <span class="sleep-times">${l.bedtime} → ${l.wakeup}</span>
                            </div>
                            <div class="sleep-history-right">
                                <span class="sleep-duration">${duration.toFixed(1)}h</span>
                                <button class="delete-sleep" data-id="${l.id}"><i class="fas fa-times"></i></button>
                            </div>
                        </div>
                    `;
                    }).join('');
                }
            }
        },

        // ─── TIMER LOGIC ────────────────────────────────
        toggleTimer(type) {
            const timer = this.data.timers[type];
            timer.isRunning = !timer.isRunning;

            if (timer.isRunning) {
                this.timerIntervals[type] = setInterval(() => {
                    if (type === 'focus') {
                        timer.elapsed++;
                    } else {
                        timer.remaining--;
                        if (timer.remaining <= 0) {
                            clearInterval(this.timerIntervals[type]);
                            timer.isRunning = false;
                            timer.remaining = 0;
                            this.updateTimerDisplay(type);
                            // Play notification sound effect
                            try {
                                const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
                                const oscillator = audioCtx.createOscillator();
                                const gain = audioCtx.createGain();
                                oscillator.connect(gain);
                                gain.connect(audioCtx.destination);
                                oscillator.frequency.value = 800;
                                gain.gain.value = 0.3;
                                oscillator.start();
                                setTimeout(() => oscillator.stop(), 300);
                            } catch (e) { /* ignore audio errors */ }
                            alert('🎉 Pomodoro session complete! Great work!');
                            return;
                        }
                    }
                    this.updateTimerDisplay(type);
                }, 1000);
            } else {
                clearInterval(this.timerIntervals[type]);
            }
        },

        resetTimer(type) {
            const timer = this.data.timers[type];
            timer.isRunning = false;
            clearInterval(this.timerIntervals[type]);

            if (type === 'focus') {
                timer.elapsed = 0;
            } else {
                timer.remaining = 1500;
            }
            this.updateTimerDisplay(type);
        },

        updateTimerDisplay(type) {
            const display = document.getElementById(`${type}-timer-display`);
            if (!display) return;

            const timer = this.data.timers[type];
            const val = type === 'focus' ? timer.elapsed : timer.remaining;

            if (timer.isRunning) {
                display.classList.add('running');
            } else {
                display.classList.remove('running');
            }

            if (type === 'focus') {
                display.innerText = Utils.formatTime(val);
            } else {
                const mins = Math.floor(val / 60);
                const secs = val % 60;
                display.innerText = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
            }
        },

        updateBtnState(btn, isRunning, idleText = 'Start', runText = 'Pause') {
            if (isRunning) {
                btn.innerHTML = `<i class="fas fa-pause"></i> ${runText}`;
                btn.classList.add('running');
            } else {
                btn.innerHTML = `<i class="fas fa-play"></i> ${idleText}`;
                btn.classList.remove('running');
            }
        },

        applyTheme(theme) {
            const iconClass = theme === 'dark' ? 'fa-moon' : 'fa-sun';

            if (theme === 'dark') {
                document.body.classList.add('dark-mode');
                document.body.classList.remove('light-mode');
            } else {
                document.body.classList.add('light-mode');
                document.body.classList.remove('dark-mode');
            }

            // Update all toggle icons
            document.querySelectorAll('.theme-toggle-btn i').forEach(icon => {
                icon.className = `fas ${iconClass}`;
            });

            // Update store
            this.data.user.theme = theme;
            Store.save(Store.KEYS.USER_DATA, this.data.user);
        }
    };

    App.init();
});

/**
 * Main Application
 */

document.addEventListener('DOMContentLoaded', () => {
    // Initialize Store
    Store.init();

    // App State
    const App = {
        currentTab: 'home',
        data: {
            user: Store.load(Store.KEYS.USER_DATA),
            tasks: Store.load(Store.KEYS.TASKS),
            topics: Store.load(Store.KEYS.TOPICS),
            money: Store.load(Store.KEYS.MONEY),
            sleep: Store.load(Store.KEYS.SLEEP),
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
            const title = tabId.charAt(0).toUpperCase() + tabId.slice(1);
            document.getElementById('page-title').innerText = title;

            // Render
            this.renderTab(tabId);
        },

        renderTab(tabId) {
            const container = document.getElementById('tab-content');

            // Render view and init charts
            switch (tabId) {
                case 'home':
                    container.innerHTML = Components.homeView(this.data);
                    Components.initCharts();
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
                    break;
                case 'trackers':
                    container.innerHTML = Components.trackersView(this.data);
                    Components.initTrackerCharts();
                    this.bindSleepEvents();
                    break;
                case 'analytics':
                    container.innerHTML = Components.analyticsView(this.data);
                    Components.initTrendChart();
                    Components.initDistributionChart();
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

        bindFocusEvents() {
            // Topic switching
            document.querySelectorAll('.topic-tab').forEach(tab => {
                tab.addEventListener('click', () => {
                    this.data.activeTopicId = tab.getAttribute('data-topic-id');
                    this.renderFocus();
                });
            });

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
                    this.resetTimer('focus');
                    if (startBtn) this.updateBtnState(startBtn, false);
                });
            }
        },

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

        bindSleepEvents() {
            const form = document.getElementById('sleep-form');
            if (form) {
                form.addEventListener('submit', (e) => {
                    e.preventDefault();
                    const log = {
                        id: Date.now(),
                        bedtime: document.getElementById('bedtime').value,
                        wakeup: document.getElementById('wakeup').value,
                        date: new Date().toISOString()
                    };
                    this.data.sleep.logs.push(log);
                    Store.save(Store.KEYS.SLEEP, this.data.sleep);
                    this.renderTab('trackers');
                });
            }

            // Render history
            const history = document.getElementById('sleep-history');
            if (history) {
                history.innerHTML = this.data.sleep.logs.slice(-5).reverse().map(l => `
                    <div style="display:flex; justify-content:space-between; align-items:center; padding:8px 0; border-bottom:1px solid rgba(255,255,255,0.05);">
                        <span style="font-size:0.8rem; opacity:0.7;">${new Date(l.date).toLocaleDateString()}</span>
                        <span style="font-weight:500;">${l.bedtime} - ${l.wakeup}</span>
                    </div>
                `).join('');
            }
        },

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
                            alert('Pomodoro session complete!');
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

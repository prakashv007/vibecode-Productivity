/**
 * Store Utility
 * Handles localStorage and application state
 */

const Store = {
    // Data Keys
    KEYS: {
        TASKS: 'ultima_tasks',
        TOPICS: 'ultima_topics',
        MONEY: 'ultima_money',
        GOALS: 'ultima_goals',
        HABITS: 'ultima_habits',
        SETTINGS: 'ultima_settings',
        USER_DATA: 'ultima_user',
        SLEEP: 'ultima_sleep'
    },

    // Initial State
    getInitialState() {
        return {
            tasks: [],
            topics: [],
            money: {
                transactions: [],
                budget: 2000,
                todaySpent: 0
            },
            user: {
                name: 'User',
                streak: 0,
                theme: 'dark'
            },
            sleep: {
                logs: []
            }
        };
    },

    // Save item
    save(key, data) {
        localStorage.setItem(key, JSON.stringify(data));
    },

    // Load item
    load(key) {
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : null;
    },

    // Init All
    init() {
        // If first time, set initial data
        if (!this.load(this.KEYS.USER_DATA)) {
            const initialState = this.getInitialState();
            this.save(this.KEYS.TASKS, initialState.tasks);
            this.save(this.KEYS.TOPICS, initialState.topics);
            this.save(this.KEYS.MONEY, initialState.money);
            this.save(this.KEYS.USER_DATA, initialState.user);
            this.save(this.KEYS.SLEEP, initialState.sleep);
        }
    },

    // Clear and Reset
    clearAll() {
        localStorage.clear();
        location.reload();
    }
};

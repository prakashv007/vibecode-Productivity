/**
 * Store Utility
 * Handles localStorage + Firestore cloud sync (no auth required)
 * Uses a fixed document ID for single-user cross-device sync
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
        SLEEP: 'ultima_sleep',
        NOTES: 'ultima_notes'
    },

    // Fixed document ID (single user, no auth needed)
    CLOUD_DOC: 'prakash_data',
    _syncTimer: null,

    // Initial State
    getInitialState() {
        return {
            tasks: [],
            topics: [],
            money: {
                transactions: [],
                budget: 0,
                todaySpent: 0
            },
            user: {
                name: 'Prakash V',
                streak: 0,
                theme: 'dark'
            },
            sleep: {
                logs: []
            },
            notes: {}
        };
    },

    // Save item to localStorage + queue cloud sync
    save(key, data) {
        localStorage.setItem(key, JSON.stringify(data));
        this._queueCloudSync();
    },

    // Load item from localStorage
    load(key) {
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : null;
    },

    // Save to localStorage only (no cloud trigger)
    saveLocal(key, data) {
        localStorage.setItem(key, JSON.stringify(data));
    },

    // Init — set defaults if first time
    init() {
        if (!this.load(this.KEYS.USER_DATA)) {
            const initialState = this.getInitialState();
            this.saveLocal(this.KEYS.TASKS, initialState.tasks);
            this.saveLocal(this.KEYS.TOPICS, initialState.topics);
            this.saveLocal(this.KEYS.MONEY, initialState.money);
            this.saveLocal(this.KEYS.USER_DATA, initialState.user);
            this.saveLocal(this.KEYS.SLEEP, initialState.sleep);
            this.saveLocal(this.KEYS.NOTES, initialState.notes);
        }
    },

    // Clear and Reset
    clearAll() {
        // Clear cloud data too
        if (typeof db !== 'undefined') {
            db.collection('users').doc(this.CLOUD_DOC).delete().catch(() => { });
        }
        localStorage.clear();
        location.reload();
    },

    // ─── CLOUD SYNC ────────────────────────────────────

    /**
     * Queue a debounced sync to Firestore (2s after last save)
     */
    _queueCloudSync() {
        if (typeof db === 'undefined') return;
        clearTimeout(this._syncTimer);
        this._syncTimer = setTimeout(() => {
            this.syncToCloud();
        }, 2000);
    },

    /**
     * Upload all data to Firestore
     */
    async syncToCloud() {
        if (typeof db === 'undefined') return;
        try {
            const data = {
                tasks: this.load(this.KEYS.TASKS) || [],
                topics: this.load(this.KEYS.TOPICS) || [],
                money: this.load(this.KEYS.MONEY) || { transactions: [], budget: 0, todaySpent: 0 },
                user: this.load(this.KEYS.USER_DATA) || { name: 'Prakash V', streak: 0, theme: 'dark' },
                sleep: this.load(this.KEYS.SLEEP) || { logs: [] },
                notes: this.load(this.KEYS.NOTES) || {},
                lastSynced: new Date().toISOString()
            };
            await db.collection('users').doc(this.CLOUD_DOC).set(data);
            console.log('☁️ Synced to cloud');
        } catch (err) {
            console.warn('Cloud sync failed:', err);
        }
    },

    /**
     * Download data from Firestore into localStorage
     */
    async loadFromCloud() {
        if (typeof db === 'undefined') return false;
        try {
            const doc = await db.collection('users').doc(this.CLOUD_DOC).get();
            if (doc.exists) {
                const cloud = doc.data();
                if (cloud.tasks) this.saveLocal(this.KEYS.TASKS, cloud.tasks);
                if (cloud.topics) this.saveLocal(this.KEYS.TOPICS, cloud.topics);
                if (cloud.money) this.saveLocal(this.KEYS.MONEY, cloud.money);
                if (cloud.user) this.saveLocal(this.KEYS.USER_DATA, cloud.user);
                if (cloud.sleep) this.saveLocal(this.KEYS.SLEEP, cloud.sleep);
                if (cloud.notes) this.saveLocal(this.KEYS.NOTES, cloud.notes);
                console.log('☁️ Loaded from cloud');
                return true;
            }
            return false;
        } catch (err) {
            console.warn('Cloud load failed, using local data:', err);
            return false;
        }
    }
};

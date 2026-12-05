import { blobToBase64 } from './audioRecorder.js';

// Nach dem Deploy des Cloudflare Workers hier die öffentliche *.workers.dev URL eintragen:
export const REMOTE_FEEDBACK_URL = 'https://celloapp-feedback.tobs0383-dev.workers.dev';

export class FeedbackService {
    isLocalHost() {
        const h = window.location.hostname;
        return (
            h === 'localhost' ||
            h === '127.0.0.1' ||
            h === '::1' ||
            h.endsWith('.local') ||
            /^192\.168\./.test(h) ||
            /^10\./.test(h) ||
            /^172\.(1[6-9]|2\d|3[0-1])\./.test(h)
        );
    }

    getEndpoint() {
        if (this.isLocalHost()) {
            return './api/feedback';
        }
        if (REMOTE_FEEDBACK_URL) {
            return REMOTE_FEEDBACK_URL;
        }
        throw new Error('Feedback-Worker ist noch nicht eingerichtet (REMOTE_FEEDBACK_URL fehlt).');
    }

    async postJson(payload) {
        const endpoint = this.getEndpoint();
        let res;
        try {
            res = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
        } catch {
            throw new Error('Verbindung zum Feedback-Server fehlgeschlagen.');
        }

        let data = {};
        try {
            data = await res.json();
        } catch {
            data = {};
        }

        if (!res.ok) {
            throw new Error(data.message || `Serverfehler (${res.status})`);
        }
        return data;
    }

    async verifyPassword(password) {
        return await this.postJson({
            action: 'verify',
            password
        });
    }

    async submitFeedback({ password, sender, category, message, wavBlob = null, meta = {} }) {
        let wavBase64 = '';
        if (wavBlob) {
            wavBase64 = await blobToBase64(wavBlob);
        }

        return await this.postJson({
            action: 'submit',
            password,
            sender,
            category,
            message,
            wavBase64,
            meta: {
                userAgent: navigator.userAgent,
                origin: window.location.origin,
                ...meta
            }
        });
    }
}

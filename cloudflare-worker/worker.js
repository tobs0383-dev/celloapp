/**
 * Cloudflare Worker: Passwortgeschütztes Tester-Feedback + WAV-Upload
 * Speichert Einsendungen direkt in einem privaten GitHub-Repository.
 *
 * Erforderliche Cloudflare Environment Variables / Secrets:
 * - FEEDBACK_PASSWORD  (Secret: Zugangspasswort für Tester)
 * - GITHUB_TOKEN       (Secret: Fine-Grained PAT mit Contents: Read & Write auf dem privaten Repo)
 * - GITHUB_REPO        (Variable: z. B. "tobs0383-dev/celloapp-feedback")
 * - ALLOWED_ORIGIN     (Optional: z. B. "https://tobs0383-dev.github.io", Standard "*")
 */

function corsHeaders(request, env) {
    const allowed = env.ALLOWED_ORIGIN || '*';
    const origin = request.headers.get('Origin');
    const allowOrigin = allowed === '*' ? '*' : (origin === allowed ? origin : allowed);
    return {
        'Access-Control-Allow-Origin': allowOrigin,
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Vary': 'Origin'
    };
}

function jsonResponse(data, status, request, env) {
    return new Response(JSON.stringify(data), {
        status,
        headers: {
            'Content-Type': 'application/json; charset=utf-8',
            ...corsHeaders(request, env)
        }
    });
}

async function timingSafeEqualStr(a, b) {
    const enc = new TextEncoder();
    const [hashA, hashB] = await Promise.all([
        crypto.subtle.digest('SHA-256', enc.encode(String(a || ''))),
        crypto.subtle.digest('SHA-256', enc.encode(String(b || '')))
    ]);
    return crypto.subtle.timingSafeEqual(hashA, hashB);
}

function sanitizeSlug(str) {
    return String(str || '')
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 32);
}

function utf8ToBase64(text) {
    const bytes = new TextEncoder().encode(text);
    let binary = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
        binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
    }
    return btoa(binary);
}

async function githubRequest(path, method, bodyObj, env) {
    const res = await fetch(`https://api.github.com${path}`, {
        method,
        headers: {
            'Authorization': `Bearer ${env.GITHUB_TOKEN}`,
            'Accept': 'application/vnd.github+json',
            'User-Agent': 'CelloCoach-Feedback-Worker',
            'X-GitHub-Api-Version': '2022-11-28',
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(bodyObj)
    });
    if (!res.ok) {
        const errText = await res.text();
        throw new Error(`GitHub API ${res.status}: ${errText.slice(0, 200)}`);
    }
    return await res.json();
}

export default {
    async fetch(request, env) {
        if (request.method === 'OPTIONS') {
            return new Response(null, { status: 204, headers: corsHeaders(request, env) });
        }

        if (request.method !== 'POST') {
            return jsonResponse({ status: 'error', message: 'Method not allowed' }, 405, request, env);
        }

        if (!env.FEEDBACK_PASSWORD || !env.GITHUB_TOKEN || !env.GITHUB_REPO) {
            return jsonResponse({
                status: 'error',
                message: 'Worker ist noch nicht vollständig konfiguriert (Secrets fehlen).'
            }, 500, request, env);
        }

        let payload;
        try {
            payload = await request.json();
        } catch {
            return jsonResponse({ status: 'error', message: 'Ungültiges JSON.' }, 400, request, env);
        }

        if (!(await timingSafeEqualStr(payload.password, env.FEEDBACK_PASSWORD))) {
            return jsonResponse({ status: 'error', message: 'Falsches Passwort.' }, 401, request, env);
        }

        if (payload.action === 'verify') {
            return jsonResponse({ status: 'ok', verified: true }, 200, request, env);
        }

        if (payload.action !== 'submit') {
            return jsonResponse({ status: 'error', message: 'Unbekannte Aktion.' }, 400, request, env);
        }

        const message = String(payload.message || '').trim();
        if (!message) {
            return jsonResponse({ status: 'error', message: 'Bitte eine Nachricht eingeben.' }, 400, request, env);
        }
        if (message.length > 5000) {
            return jsonResponse({ status: 'error', message: 'Nachricht ist zu lang (max. 5000 Zeichen).' }, 400, request, env);
        }

        const wavBase64 = payload.wavBase64 ? String(payload.wavBase64) : '';
        if (wavBase64.length > 7_500_000) {
            return jsonResponse({ status: 'error', message: 'Audio-Anhang ist zu groß (max. ca. 35 Sekunden WAV).' }, 413, request, env);
        }

        const sender = String(payload.sender || '').trim().slice(0, 60);
        const category = String(payload.category || 'Feedback').trim().slice(0, 40);
        const meta = payload.meta && typeof payload.meta === 'object' ? payload.meta : {};

        const now = new Date();
        const stamp = now.toISOString().replace(/[:.]/g, '-').slice(0, 19);
        const slug = sanitizeSlug(sender) || 'tester';
        const folder = `submissions/${stamp}_${slug}`;

        try {
            let audioPath = null;
            if (wavBase64) {
                audioPath = `${folder}/audio.wav`;
                await githubRequest(`/repos/${env.GITHUB_REPO}/contents/${audioPath}`, 'PUT', {
                    message: `Add feedback audio (${sender || 'Tester'})`,
                    content: wavBase64
                }, env);
            }

            const record = {
                submittedAt: now.toISOString(),
                sender: sender || 'Anonym',
                category,
                message,
                audioFile: audioPath,
                meta
            };

            const jsonPath = `${folder}/feedback.json`;
            await githubRequest(`/repos/${env.GITHUB_REPO}/contents/${jsonPath}`, 'PUT', {
                message: `Add feedback (${category}: ${sender || 'Tester'})`,
                content: utf8ToBase64(JSON.stringify(record, null, 2))
            }, env);

            // Optional: automatisch ein Issue im privaten Repo anlegen (falls Token Issues-Recht hat)
            try {
                const issueBody = [
                    `**Von:** ${record.sender}`,
                    `**Kategorie:** ${category}`,
                    `**Zeit:** ${record.submittedAt}`,
                    audioPath ? `**Audio:** \`${audioPath}\`` : '**Audio:** keins angehängt',
                    '',
                    '### Nachricht',
                    message,
                    '',
                    '### Gerätedaten',
                    '```json',
                    JSON.stringify(meta, null, 2),
                    '```'
                ].join('\n');

                await githubRequest(`/repos/${env.GITHUB_REPO}/issues`, 'POST', {
                    title: `[${category}] ${record.sender}: ${message.slice(0, 50)}`,
                    body: issueBody
                }, env);
            } catch {
                // Issue-Erstellung ist optional; gespeicherte Dateien reichen aus
            }

            return jsonResponse({ status: 'ok', id: folder, audioFile: audioPath }, 200, request, env);
        } catch (err) {
            return jsonResponse({ status: 'error', message: `Speichern fehlgeschlagen: ${err.message}` }, 502, request, env);
        }
    }
};

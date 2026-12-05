# Cloudflare Worker Setup (Feedback + WAV-Audio in privates GitHub-Repo)

Mit diesem Worker können Tester direkt über deine GitHub-Pages-URL passwortgeschützt Feedback und Audio-Aufnahmen einsenden, ohne dass Passwort oder Token im öffentlichen Repository stehen.

## 1. Privates Feedback-Repository anlegen
1. Erstelle auf GitHub ein **privates** Repository, z. B. `tobs0383-dev/celloapp-feedback` (mit einer leeren `README.md`, damit der Branch `main` existiert).

## 2. Fine-Grained Personal Access Token (PAT) erstellen
1. GitHub → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
2. **Repository access:** *Only select repositories* → wähle nur `celloapp-feedback`.
3. **Permissions → Repository permissions:**
   * **Contents:** `Read and write` *(Pflicht, speichert `feedback.json` + `audio.wav`)*
   * **Issues:** `Read and write` *(optional, legt zusätzlich ein GitHub-Issue pro Einsendung an)*
4. Token kopieren.

## 3. Cloudflare Worker anlegen
1. Im kostenlosen Cloudflare Dashboard: **Workers & Pages → Create → Create Worker** (z. B. Name `celloapp-feedback`).
2. Den Inhalt von `worker.js` in den Worker-Editor kopieren und auf **Deploy** klicken.
3. Unter **Settings → Variables and Secrets** folgende Werte hinterlegen:
   * `FEEDBACK_PASSWORD` *(Type: **Secret**)* → dein Tester-Passwort
   * `GITHUB_TOKEN` *(Type: **Secret**)* → der Fine-Grained PAT aus Schritt 2
   * `GITHUB_REPO` *(Type: Text)* → z. B. `tobs0383-dev/celloapp-feedback`
   * `ALLOWED_ORIGIN` *(Type: Text, optional)* → z. B. `https://tobs0383-dev.github.io`

## 4. Worker-URL in der App eintragen
Kopiere die Worker-URL (z. B. `https://celloapp-feedback.<dein-name>.workers.dev`) in `feedbackService.js` in die Konstante `REMOTE_FEEDBACK_URL` und pushe die Änderung.

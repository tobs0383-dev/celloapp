import os
import ssl
import hmac
import json
import base64
import socket
from datetime import datetime
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

def get_feedback_password():
    env_pw = os.environ.get('CELLO_FEEDBACK_PASSWORD', '').strip()
    if env_pw:
        return env_pw
    secret_path = 'feedback_secret.json'
    if os.path.exists(secret_path):
        try:
            with open(secret_path, 'r', encoding='utf-8') as f:
                data = json.load(f)
                return str(data.get('password', '')).strip()
        except Exception:
            return ''
    return ''

class CelloServerHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache, must-revalidate')
        super().end_headers()

    def send_json(self, status, payload):
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.end_headers()
        self.wfile.write(json.dumps(payload, ensure_ascii=False).encode('utf-8'))

    def do_POST(self):
        if self.path == '/api/save-recording':
            content_length = int(self.headers['Content-Length'])
            post_data = self.rfile.read(content_length)
            payload = json.loads(post_data.decode('utf-8'))

            title = payload.get('title', 'Meine Aufnahme').strip()
            midi_base64 = payload.get('midiBase64', '')
            pos = int(payload.get('pos', 1))
            min_fret = int(payload.get('minFret', 1))
            max_fret = int(payload.get('maxFret', 6))

            safe_name = "".join(c if c.isalnum() or c in ('-', '_') else '_' for c in title.lower()).strip('_')
            if not safe_name:
                safe_name = 'aufnahme'

            folder = os.path.join('midi', 'aufzeichnungen')
            os.makedirs(folder, exist_ok=True)
            rel_path = f"midi/aufzeichnungen/{safe_name}.mid"

            midi_bytes = base64.b64decode(midi_base64)
            with open(rel_path, 'wb') as f:
                f.write(midi_bytes)

            manifest_path = os.path.join('midi', 'manifest.json')
            manifest = list()
            if os.path.exists(manifest_path):
                with open(manifest_path, 'r', encoding='utf-8') as f:
                    manifest = json.load(f)

            new_entry = {
                "category": "Aufzeichnungen",
                "name": title,
                "path": rel_path,
                "mode": "melody",
                "pos": pos,
                "minFret": min_fret,
                "maxFret": max_fret
            }
            manifest = [m for m in manifest if m.get('path') != rel_path]
            manifest.append(new_entry)

            with open(manifest_path, 'w', encoding='utf-8') as f:
                json.dump(manifest, f, indent=2, ensure_ascii=False)

            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(json.dumps({"status": "ok", "entry": new_entry}).encode('utf-8'))
        elif self.path == '/api/save-audio-test':
            content_length = int(self.headers.get('Content-Length', 0))
            post_data = self.rfile.read(content_length)
            payload = json.loads(post_data.decode('utf-8'))

            wav_base64 = payload.get('wavBase64', '')
            if not wav_base64:
                self.send_response(400)
                self.send_header('Content-Type', 'application/json')
                self.end_headers()
                self.wfile.write(json.dumps({"status": "error", "message": "Kein WAV-Inhalt übermittelt"}).encode('utf-8'))
                return

            note = str(payload.get('note', '')).strip()
            meta = payload.get('meta') or {}
            safe_note = "".join(c if c.isalnum() or c in ('-', '_') else '_' for c in note.lower()).strip('_')
            timestamp = datetime.now().strftime('%Y-%m-%d_%H-%M-%S')
            base_name = f"{timestamp}_{safe_note}" if safe_note else timestamp

            folder = 'test_recordings'
            os.makedirs(folder, exist_ok=True)
            wav_rel_path = f"{folder}/{base_name}.wav"
            meta_rel_path = f"{folder}/{base_name}.json"

            wav_bytes = base64.b64decode(wav_base64)
            with open(wav_rel_path, 'wb') as f:
                f.write(wav_bytes)

            meta_record = {
                "savedAt": datetime.now().isoformat(timespec='seconds'),
                "note": note,
                "wavFile": wav_rel_path,
                "bytes": len(wav_bytes),
                **meta
            }
            with open(meta_rel_path, 'w', encoding='utf-8') as f:
                json.dump(meta_record, f, indent=2, ensure_ascii=False)

            print(f"[Audio-Test gespeichert] {wav_rel_path} ({len(wav_bytes)} Bytes) | Notiz: {note or '-'}")

            self.send_json(200, {
                "status": "ok",
                "file": wav_rel_path,
                "metaFile": meta_rel_path
            })
        elif self.path == '/api/feedback':
            expected_pw = get_feedback_password()
            if not expected_pw:
                self.send_json(500, {"status": "error", "message": "Kein Feedback-Passwort auf dem Server konfiguriert."})
                return

            content_length = int(self.headers.get('Content-Length', 0))
            post_data = self.rfile.read(content_length)
            try:
                payload = json.loads(post_data.decode('utf-8'))
            except Exception:
                self.send_json(400, {"status": "error", "message": "Ungültiges JSON."})
                return

            provided_pw = str(payload.get('password', ''))
            if not hmac.compare_digest(provided_pw, expected_pw):
                self.send_json(401, {"status": "error", "message": "Falsches Passwort."})
                return

            action = payload.get('action', '')
            if action == 'verify':
                self.send_json(200, {"status": "ok", "verified": True})
                return

            if action != 'submit':
                self.send_json(400, {"status": "error", "message": "Unbekannte Aktion."})
                return

            message = str(payload.get('message', '')).strip()
            if not message:
                self.send_json(400, {"status": "error", "message": "Bitte eine Nachricht eingeben."})
                return

            sender = str(payload.get('sender', '')).strip()[:60]
            category = str(payload.get('category', 'Feedback')).strip()[:40]
            wav_base64 = str(payload.get('wavBase64', '') or '')
            meta = payload.get('meta') or {}

            safe_sender = "".join(c if c.isalnum() or c in ('-', '_') else '_' for c in sender.lower()).strip('_') or 'tester'
            timestamp = datetime.now().strftime('%Y-%m-%d_%H-%M-%S')
            folder = os.path.join('feedback', f"{timestamp}_{safe_sender}")
            os.makedirs(folder, exist_ok=True)

            audio_rel = None
            if wav_base64:
                audio_rel = f"feedback/{timestamp}_{safe_sender}/audio.wav"
                wav_bytes = base64.b64decode(wav_base64)
                with open(audio_rel, 'wb') as f:
                    f.write(wav_bytes)

            record = {
                "submittedAt": datetime.now().isoformat(timespec='seconds'),
                "sender": sender or "Anonym",
                "category": category,
                "message": message,
                "audioFile": audio_rel,
                "meta": meta
            }
            json_rel = f"feedback/{timestamp}_{safe_sender}/feedback.json"
            with open(json_rel, 'w', encoding='utf-8') as f:
                json.dump(record, f, indent=2, ensure_ascii=False)

            print(f"[Feedback gespeichert] {json_rel} | Kategorie: {category} | Von: {record['sender']}")
            self.send_json(200, {"status": "ok", "id": f"{timestamp}_{safe_sender}", "audioFile": audio_rel})
        else:
            self.send_response(404)
            self.end_headers()

def get_local_ip():
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return "127.0.0.1"

if __name__ == '__main__':
    local_ip = get_local_ip()
    if os.path.exists('cert.pem') and os.path.exists('key.pem'):
        port = 8443
        httpd = ThreadingHTTPServer(('0.0.0.0', port), CelloServerHandler)
        context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
        context.load_cert_chain(certfile='cert.pem', keyfile='key.pem')
        httpd.socket = context.wrap_socket(httpd.socket, server_side=True)
        print(f"HTTPS-Server läuft! Öffne auf iPad/iPhone im WLAN:")
        print(f"  https://{local_ip}:{port}")
    else:
        port = 8000
        httpd = ThreadingHTTPServer(('0.0.0.0', port), CelloServerHandler)
        print(f"HTTP-Server läuft auf http://localhost:{port}")

    httpd.serve_forever()

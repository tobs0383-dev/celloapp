import os
import ssl
import json
import base64
import socket
from http.server import SimpleHTTPRequestHandler, HTTPServer

class CelloServerHandler(SimpleHTTPRequestHandler):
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
        httpd = HTTPServer(('0.0.0.0', port), CelloServerHandler)
        context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
        context.load_cert_chain(certfile='cert.pem', keyfile='key.pem')
        httpd.socket = context.wrap_socket(httpd.socket, server_side=True)
        print(f"HTTPS-Server läuft! Öffne auf dem iPhone im WLAN:")
        print(f"  https://{local_ip}:{port}")
    else:
        port = 8000
        httpd = HTTPServer(('0.0.0.0', port), CelloServerHandler)
        print(f"HTTP-Server läuft auf http://localhost:{port}")

    httpd.serve_forever()

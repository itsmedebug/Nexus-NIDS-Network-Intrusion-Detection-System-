import http.server
import socketserver
import json
import requests
import time
import socket

# Bind to the Wi-Fi IP to ensure the server is accessible on the local test network
HOST = "192.168.1.40"
PORT = 8080
NEXUS_API = "http://localhost:8000/api/v1/soc/ingest/lab-traffic"

class LabTestHandler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        # Log request to SOC via an event structure
        event = {
            "source_ip": self.client_address[0],
            "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
            "path": self.path,
            "host": "sensor-win-local-lab",
            "protocol": "TCP",
            "bytes": 64
        }
        try:
            # Non-blocking post
            requests.post(NEXUS_API, json=event, timeout=1)
        except Exception as e:
            print(f"Error logging to SOC: {e}")

        # Respond clearly
        self.send_response(200)
        self.send_header('Content-type', 'text/html')
        self.end_headers()
        self.wfile.write(b"<html><body><h1>NEXUS NIDS LAB TEST SERVER ACTIVE</h1><p>Request logged to SOC.</p></body></html>")

print(f"Lab test server running on {HOST}:{PORT}")
with socketserver.TCPServer((HOST, PORT), LabTestHandler) as httpd:
    httpd.serve_forever()

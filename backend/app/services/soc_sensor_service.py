"""SOC Sensor Service for multi-device network sensor ingestion, device inventory, and evidence correlation."""

import asyncio
import json
import logging
from datetime import datetime, UTC
from typing import List, Dict, Any, Optional
from uuid import uuid4
from pathlib import Path

from app.websocket.manager import broadcast_new_alert, broadcast_new_flow
from app.core.config import settings

logger = logging.getLogger(__name__)


def is_private_ip(ip: str) -> bool:
    """Determine whether an IPv4 address belongs to a RFC 1918 / loopback private block."""
    if not ip or not isinstance(ip, str):
        return False
    ip = ip.strip()
    return (
        ip.startswith("10.") or
        ip.startswith("192.168.") or
        ip.startswith("127.") or
        any(ip.startswith(f"172.{b}.") for b in range(16, 32))
    )


class SOCSensorService:
    """Service for managing external SOC sensors, device inventories, and evidence-backed investigation."""

    def __init__(self):
        self._devices: Dict[str, Dict[str, Any]] = {}
        self._ip_history: List[Dict[str, Any]] = []
        self._suricata_alerts: List[Dict[str, Any]] = []
        self._flows: List[Dict[str, Any]] = []
        self._lab_events: List[Dict[str, Any]] = []
        self._external_activity: List[Dict[str, Any]] = []
        self._domain_reputation: Dict[str, Dict[str, Any]] = {
            "malware-test.com": {"status": "Known Malicious", "reason": "Associated with C2 activity", "source": "Local Threat List"},
            "suspicious-site.net": {"status": "Suspicious / Review", "reason": "Unusual TLD for region", "source": "Local Threat List"},
        }
        self._vpn_intel_ips: set[str] = set()

        self._sensor_status: Dict[str, Any] = {
            "suricata_active": False,
            "zeek_active": False,
            "local_scapy_active": True,
            "last_event_time": None,
            "sensors": [
                {"id": "sensor-win-local", "name": "Local Windows Host (Scapy/Npcap)", "type": "Scapy Packet Capture", "status": "online"},
                {"id": "sensor-lab-suricata", "name": "Lab Suricata IDS Sensor", "type": "Suricata EVE", "status": "offline"},
                {"id": "sensor-lab-zeek", "name": "Lab Zeek Network Monitor", "type": "Zeek Conn", "status": "offline"},
            ]
        }

        self._load_vpn_intel()

    def _load_vpn_intel(self) -> None:
        """Load optional local snapshot of known VPN/proxy exit IPs."""
        try:
            intel_path = Path(settings.VPN_INTEL_FILE)
            if intel_path.exists():
                for line in intel_path.read_text(encoding="utf-8").splitlines():
                    line = line.strip()
                    if line and not line.startswith("#"):
                        self._vpn_intel_ips.add(line)
        except Exception as e:
            logger.warning(f"Could not load VPN intel file: {e}")

    def register_flow(self, flow: Dict[str, Any]) -> None:
        """Register a flow for traffic analytics and device tracking."""
        self._flows.append(flow)
        if len(self._flows) > 1000:
            self._flows.pop(0)

        src_ip = flow.get("source_ip") or flow.get("sourceIp")
        dst_ip = flow.get("destination_ip") or flow.get("destinationIp")
        bytes_cnt = flow.get("byte_count") or flow.get("byteCount") or 64

        if src_ip:
            self.update_device_inventory(ip=src_ip, sensor="Scapy/Npcap Capture", packets_add=1, bytes_add=bytes_cnt, direction="outbound")
        if dst_ip:
            self.update_device_inventory(ip=dst_ip, sensor="Scapy/Npcap Capture", packets_add=1, bytes_add=bytes_cnt, direction="inbound")

    def process_eve_event(self, event: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Process a Suricata EVE JSON log entry."""
        event_type = event.get("event_type")
        src_ip = event.get("src_ip")
        dest_ip = event.get("dest_ip")
        src_port = event.get("src_port", 0)
        dest_port = event.get("dest_port", 0)
        proto = event.get("proto", "TCP").upper()
        timestamp = event.get("timestamp", datetime.now(UTC).isoformat())
        sensor_id = event.get("host", "sensor-lab-suricata")

        # Update sensor status
        self._sensor_status["suricata_active"] = True
        self._sensor_status["last_event_time"] = timestamp
        for s in self._sensor_status["sensors"]:
            if s["id"] == "sensor-lab-suricata":
                s["status"] = "online"

        eth = event.get("ether", {})
        src_mac = eth.get("src_mac") or event.get("src_mac")
        if src_ip:
            self.update_device_inventory(
                ip=src_ip,
                mac=src_mac,
                sensor=sensor_id,
                packets_add=1,
                bytes_add=event.get("flow", {}).get("bytes_toclient", 64),
                direction="outbound"
            )
        if dest_ip:
            self.update_device_inventory(
                ip=dest_ip,
                mac=eth.get("dest_mac") or event.get("dest_mac"),
                sensor=sensor_id,
                packets_add=1,
                bytes_add=event.get("flow", {}).get("bytes_toserver", 64),
                direction="inbound"
            )

        if event_type == "alert":
            alert_info = event.get("alert", {})
            signature_id = alert_info.get("signature_id", 0)
            signature = alert_info.get("signature", "Unknown Suricata Detection")
            category = alert_info.get("category", "IDS Alert")
            severity_num = alert_info.get("severity", 3)

            sev_map = {1: "Critical", 2: "High", 3: "Medium", 4: "Low"}
            severity = sev_map.get(severity_num, "Medium")

            is_lab_test = "LAB TEST" in signature.upper() or "TEST" in signature.upper()
            if is_lab_test:
                category = "Lab Test Detections"

            alert_record = {
                "id": str(uuid4()),
                "alertId": f"SUR-{signature_id}-{int(datetime.now(UTC).timestamp())}",
                "timestamp": timestamp,
                "signature_id": signature_id,
                "description": signature,
                "attackType": category,
                "severity": severity,
                "sourceIp": src_ip,
                "destinationIp": dest_ip,
                "sourcePort": src_port,
                "destinationPort": dest_port,
                "protocol": proto,
                "detectionEngine": "Suricata EVE IDS",
                "sensorId": sensor_id,
                "status": "New",
                "confidence": 0.95,
                "evidence": json.dumps(alert_info),
                "is_lab_test": is_lab_test
            }
            self._suricata_alerts.append(alert_record)

            if src_ip in self._devices:
                self._devices[src_ip]["alertCount"] += 1
                self._devices[src_ip]["alerts"].append(alert_record["alertId"])

            try:
                loop = asyncio.get_running_loop()
                loop.create_task(broadcast_new_alert(alert_record))
            except RuntimeError:
                pass

            return alert_record

        return None

    def update_device_inventory(
        self,
        ip: str,
        mac: Optional[str] = None,
        hostname: Optional[str] = None,
        sensor: str = "Local Scapy",
        packets_add: int = 0,
        bytes_add: int = 0,
        direction: str = "unknown"
    ) -> Dict[str, Any]:
        """Update or register a device in the live connected device inventory."""
        now = datetime.now(UTC).isoformat()

        if ip not in self._devices:
            is_random_mac = False
            if mac and ":" in mac:
                try:
                    first_byte = int(mac.split(":")[0], 16)
                    is_random_mac = bool(first_byte & 2)
                except Exception:
                    pass

            self._devices[ip] = {
                "ip": ip,
                "mac": mac or "Unknown (L3/Router boundary)",
                "hostname": hostname or f"device-{ip.replace('.', '-')}",
                "firstSeen": now,
                "lastSeen": now,
                "sensor": sensor,
                "packetsSent": 0,
                "packetsReceived": 0,
                "bytesSent": 0,
                "bytesReceived": 0,
                "alertCount": 0,
                "alerts": [],
                "isRandomMac": is_random_mac,
                "status": "active"
            }

        dev = self._devices[ip]
        dev["lastSeen"] = now
        if mac and dev["mac"].startswith("Unknown"):
            dev["mac"] = mac

        if direction == "outbound":
            dev["packetsSent"] += packets_add
            dev["bytesSent"] += bytes_add
        elif direction == "inbound":
            dev["packetsReceived"] += packets_add
            dev["bytesReceived"] += bytes_add
        else:
            dev["packetsSent"] += packets_add // 2
            dev["packetsReceived"] += packets_add // 2
            dev["bytesSent"] += bytes_add // 2
            dev["bytesReceived"] += bytes_add // 2

        return dev

    def record_ip_change(self, mac: str, old_ip: str, new_ip: str, reason: str = "DHCP Lease / AP Roaming") -> Dict[str, Any]:
        """Record an IP change event for MAC/device correlation."""
        now = datetime.now(UTC).isoformat()

        # Calculate time between IP changes for this MAC if an earlier record exists
        prev_changes = [h for h in self._ip_history if h["mac"] == mac]
        time_delta_seconds = None
        if prev_changes:
            try:
                prev_ts = datetime.fromisoformat(prev_changes[-1]["timestamp"].replace("Z", "+00:00"))
                time_delta_seconds = (datetime.now(UTC) - prev_ts).total_seconds()
            except Exception:
                pass

        record = {
            "id": str(uuid4()),
            "timestamp": now,
            "mac": mac,
            "oldIp": old_ip,
            "newIp": new_ip,
            "reason": reason,
            "timeDeltaSeconds": time_delta_seconds,
            "provenance": "DHCP Lease / College AP Association Telemetry"
        }
        self._ip_history.append(record)
        return record

    def submit_lab_event(self, event: Dict[str, Any]) -> Dict[str, Any]:
        """
        Record an actual incoming request observed by the authorized local lab
        HTTP test server. This is distinct from real Suricata IDS alerts: it is
        a genuine web-server access event forwarded by the lab application,
        never a fabricated IDS detection.

        Expected payload shape (application-supplied, tolerates snake/camel):
            source_ip / src_ip
            destination_ip / dest_ip
            source_port / src_port
            destination_port / dest_port (default 80)
            timestamp
            path (requested lab path)
            protocol (default TCP)
            host (sensor id, default "sensor-lab-webserver")
        """
        src_ip = event.get("source_ip") or event.get("src_ip") or "Unknown"
        dest_ip = event.get("destination_ip") or event.get("dest_ip") or "Unknown"
        src_port = int(event.get("source_port") or event.get("src_port") or 0)
        dst_port = int(event.get("destination_port") or event.get("dest_port") or 80)
        protocol = str(event.get("protocol") or "TCP").upper()
        timestamp = event.get("timestamp", datetime.now(UTC).isoformat())
        path = str(event.get("path") or "/")
        sensor_id = event.get("host") or event.get("sensor_id") or "sensor-lab-webserver"
        hostname = event.get("hostname")

        # Update device inventory: the source IP is the actual test device.
        self.update_device_inventory(
            ip=src_ip,
            hostname=hostname,
            sensor=sensor_id,
            packets_add=1,
            bytes_add=event.get("bytes", 64),
            direction="outbound",
        )
        if dest_ip and dest_ip not in ("Unknown",):
            self.update_device_inventory(
                ip=dest_ip,
                sensor=sensor_id,
                packets_add=1,
                bytes_add=0,
                direction="inbound",
            )

        lab_record = {
            "id": str(uuid4()),
            "eventType": "lab_web_traffic",
            "sourceIp": src_ip,
            "destinationIp": dest_ip,
            "sourcePort": src_port,
            "destinationPort": dst_port,
            "protocol": protocol,
            "timestamp": timestamp,
            "path": path,
            "sensorId": sensor_id,
            "provenance": "Authorized Lab HTTP Test Server",
            "is_demo": False,
        }
        self._lab_events.append(lab_record)
        if len(self._lab_events) > 500:
            self._lab_events.pop(0)

        # A /lab-test-alert request is the approved, harmless test marker.
        # It yields a clearly-labeled LAB TEST EVENT in the SOC alert feed.
        if path.lower().startswith("/lab-test-alert"):
            alert_record = {
                "id": str(uuid4()),
                "alertId": f"LAB-{int(datetime.now(UTC).timestamp())}",
                "timestamp": timestamp,
                "signature_id": 999001,
                "description": f"LAB TEST EVENT: Requested lab alert path {path} from {src_ip}",
                "attackType": "Lab Test Detections",
                "severity": "Low",
                "sourceIp": src_ip,
                "destinationIp": dest_ip,
                "sourcePort": src_port,
                "destinationPort": dst_port,
                "protocol": protocol,
                "detectionEngine": "Lab HTTP Test Server",
                "sensorId": sensor_id,
                "status": "New",
                "confidence": 0.99,
                "evidence": json.dumps({"path": path, "src_ip": src_ip}),
                "is_lab_test": True,
            }
            self._suricata_alerts.append(alert_record)
            if src_ip in self._devices:
                self._devices[src_ip]["alertCount"] += 1
                self._devices[src_ip]["alerts"].append(alert_record["alertId"])
            try:
                loop = asyncio.get_running_loop()
                loop.create_task(broadcast_new_alert(alert_record))
            except RuntimeError:
                pass
            lab_record["generatedLabAlert"] = True
            return {"lab_event": lab_record, "lab_alert": alert_record}

        return {"lab_event": lab_record, "lab_alert": None}

    def get_lab_events(self) -> List[Dict[str, Any]]:
        """Get actual lab web-traffic events observed by the authorized test server."""
        return list(self._lab_events)

    def investigate_ip(self, target_ip: str) -> Dict[str, Any]:
        """
        Produce a strict, evidence-backed investigation dossier for the target IP address.
        Maintains clear provenance for every clue and refuses unproven attributions.
        """
        now = datetime.now(UTC).isoformat()
        is_priv = is_private_ip(target_ip)

        # 1. Device inventory record
        dev = self._devices.get(target_ip)
        observed_mac = dev["mac"] if dev else "Unknown (L3/Router boundary)"
        hostname = dev["hostname"] if dev else f"device-{target_ip.replace('.', '-')}"
        first_seen = dev["firstSeen"] if dev else now
        last_seen = dev["lastSeen"] if dev else now
        sensor = dev["sensor"] if dev else "Observed via packet telemetry"

        # 2. Associated IDS alerts
        target_alerts = [
            a for a in self._suricata_alerts
            if a["sourceIp"] == target_ip or a["destinationIp"] == target_ip
        ]

        # 2b. Actual lab web-traffic observed for the target address
        target_lab_events = [
            e for e in self._lab_events
            if e["sourceIp"] == target_ip or e["destinationIp"] == target_ip
        ]

        # 3. Local IP change history
        ip_changes = [
            h for h in self._ip_history
            if h["mac"] == observed_mac or h["oldIp"] == target_ip or h["newIp"] == target_ip
        ]

        # 4. VPN/proxy indicator determination (evidence-backed only)
        if not is_priv and target_ip in self._vpn_intel_ips:
            vpn_indicator = {
                "isVpnOrProxy": True,
                "label": "Known Public VPN / Proxy Exit Node",
                "provenance": f"Local threat intelligence snapshot ({settings.VPN_INTEL_FILE})",
                "confidence": 0.95,
                "originalPublicIp": "Unknown (Protected by VPN encryption)",
                "note": "Traffic originates from a known commercial VPN exit node. Payload encryption prevents identifying originating public IP."
            }
        elif not is_priv:
            vpn_indicator = {
                "isVpnOrProxy": False,
                "label": "Public IP Address (No VPN exit match in local database)",
                "provenance": "Standard IPv4 unicast routing table",
                "confidence": 0.60,
                "originalPublicIp": "Unknown",
                "note": "Public IP without known VPN exit node match. VPN usage cannot be conclusively ruled in or out from header data alone."
            }
        else:
            vpn_indicator = {
                "isVpnOrProxy": False,
                "label": "Private / Internal LAN Address",
                "provenance": "RFC 1918 Private Addressing",
                "confidence": 1.0,
                "originalPublicIp": "N/A (Local network segment)",
                "note": "Internal address space. Not routed directly onto the public Internet."
            }

        # 5. Evidence timeline
        timeline = []
        timeline.append({
            "timestamp": first_seen,
            "source": sensor,
            "event": f"First network activity observed for IP {target_ip}",
            "evidenceType": "Packet Telemetry"
        })

        for change in ip_changes:
            timeline.append({
                "timestamp": change["timestamp"],
                "source": change["provenance"],
                "event": f"IP change logged for MAC {change['mac']}: {change['oldIp']} -> {change['newIp']} ({change['reason']})",
                "evidenceType": "DHCP / AP Association"
            })

        for alert in target_alerts:
            timeline.append({
                "timestamp": alert["timestamp"],
                "source": f"Suricata IDS ({alert['sensorId']})",
                "event": f"Alert [{alert['alertId']}]: {alert['description']} (Severity: {alert['severity']})",
                "evidenceType": "IDS Signature Match"
            })

        for le in target_lab_events:
            timeline.append({
                "timestamp": le["timestamp"],
                "source": le["sensorId"],
                "event": f"Lab Web Traffic: Requested path '{le['path']}' (Protocol: {le['protocol']}, Source Port: {le['sourcePort']})",
                "evidenceType": le["provenance"],
            })

        timeline.sort(key=lambda x: x["timestamp"])

        return {
            "targetIp": target_ip,
            "isPrivateIp": is_priv,
            "observedMac": observed_mac,
            "hostname": hostname,
            "firstSeen": first_seen,
            "lastSeen": last_seen,
            "sensorSource": sensor,
            "packetsTotal": (dev["packetsSent"] + dev["packetsReceived"]) if dev else 0,
            "bytesTotal": (dev["bytesSent"] + dev["bytesReceived"]) if dev else 0,
            "vpnIndicator": vpn_indicator,
            "associatedAlerts": target_alerts,
            "labWebTraffic": target_lab_events,
            "ipAssignmentHistory": ip_changes,
            "evidenceTimeline": timeline,
            "attributionDisclaimer": (
                "An IP address or MAC address alone does NOT uniquely identify a person or individual student. "
                "VPN usage alone is not proof of malicious intent. Original public IPs behind encrypted tunnels "
                "are reported as Unknown."
            )
        }

    def get_devices(self) -> List[Dict[str, Any]]:
        """Get list of active/observed connected devices."""
        return list(self._devices.values())

    def get_ip_history(self) -> List[Dict[str, Any]]:
        """Get IP assignment history timeline."""
        return self._ip_history

    def get_suricata_alerts(self) -> List[Dict[str, Any]]:
        """Get real Suricata alerts."""
        return self._suricata_alerts

    def get_lab_events(self) -> List[Dict[str, Any]]:
        """Get actual lab web-traffic events."""
        return self._lab_events

    def submit_external_activity(self, event: Dict[str, Any]) -> Dict[str, Any]:
        """
        Record genuine, authorized external activity (e.g., DNS lookups or connection metadata)
        observed from consenting test devices. Clearly distinguishes between gateway-observed
        logs and direct device-side telemetry.
        """
        src_ip = event.get("source_ip") or event.get("src_ip") or "Unknown"
        domain = event.get("domain") or event.get("destination_domain") or "Unknown"
        dest_ip = event.get("destination_ip") or event.get("dest_ip") or "Unknown"
        timestamp = event.get("timestamp", datetime.now(UTC).isoformat())
        duration = event.get("duration", 0)
        bytes_total = event.get("bytes", 0)
        sensor_id = event.get("host") or "sensor-lab-external"
        data_source = event.get("source_type") or "Gateway Log"

        # Check domain reputation
        reputation = self._domain_reputation.get(domain, {"status": "No Known Match", "reason": "No entry in local reputation database", "source": "NIDS Internal"})

        activity_record = {
            "id": str(uuid4()),
            "sourceIp": src_ip,
            "domain": domain,
            "destinationIp": dest_ip,
            "timestamp": timestamp,
            "duration": duration,
            "bytes": bytes_total,
            "sensorId": sensor_id,
            "dataSource": data_source,
            "reputation": reputation,
            "is_demo": False
        }

        self._external_activity.append(activity_record)
        if len(self._external_activity) > 1000:
            self._external_activity.pop(0)

        # Generate alert if domain is Known Malicious
        if reputation["status"] == "Known Malicious":
            alert_record = {
                "id": str(uuid4()),
                "alertId": f"DOM-{int(datetime.now(UTC).timestamp())}",
                "timestamp": timestamp,
                "signature_id": 999101,
                "description": f"MALICIOUS DOMAIN ALERT: Device {src_ip} accessed {domain}",
                "attackType": "WebAttack",
                "severity": "High",
                "sourceIp": src_ip,
                "destinationIp": dest_ip,
                "sourcePort": 0,
                "destinationPort": 0,
                "protocol": "DNS/TLS",
                "detectionEngine": "Domain Reputation Engine",
                "sensorId": sensor_id,
                "status": "New",
                "confidence": 0.98,
                "evidence": json.dumps({"domain": domain, "reputation": reputation}),
                "is_lab_test": False
            }
            self._suricata_alerts.append(alert_record)
            if src_ip in self._devices:
                self._devices[src_ip]["alertCount"] += 1
                self._devices[src_ip]["alerts"].append(alert_record["alertId"])

            try:
                loop = asyncio.get_running_loop()
                loop.create_task(broadcast_new_alert(alert_record))
            except RuntimeError:
                pass

            return {"activity": activity_record, "alert": alert_record}

        return {"activity": activity_record, "alert": None}

    def get_external_activity(self, target_ip: Optional[str] = None) -> List[Dict[str, Any]]:
        """Get observed external activity, optionally filtered by device IP."""
        if target_ip:
            return [e for e in self._external_activity if e["sourceIp"] == target_ip]
        return list(self._external_activity)

    def get_sensor_status(self) -> Dict[str, Any]:
        """Get overall status of local and external SOC sensors."""
        return self._sensor_status


# Global instance
soc_sensor_service = SOCSensorService()

"""Capture service for real network interface monitoring using Scapy."""

import asyncio
import logging
import threading
from datetime import datetime, UTC
from typing import List, Dict, Any, Optional
from uuid import uuid4

from app.websocket.manager import broadcast_new_flow
from app.services.soc_sensor_service import soc_sensor_service

logger = logging.getLogger(__name__)

try:
    from scapy.all import get_if_list, sniff, IP, TCP, UDP, ICMP, Ether
    try:
        # Windows-only helper; not exported from scapy.all
        from scapy.arch.windows import get_windows_if_list
    except ImportError:
        get_windows_if_list = None
    SCAPY_AVAILABLE = True
except ImportError:
    SCAPY_AVAILABLE = False
    get_windows_if_list = None
    logger.warning("Scapy not available. Real-time packet capture will run in simulation fallback mode.")

# Npcap adapter names look like: \Device\NPF_{GUID}
_NPF_PREFIX = "\\Device\\NPF_"


class CaptureService:
    """Service for managing network packet capture and flow extraction."""

    def __init__(self):
        self._is_capturing = False
        self._active_interface: Optional[str] = None
        self._captured_flows: List[Dict[str, Any]] = []
        self._packet_count = 0
        self._byte_count = 0
        self._start_time: Optional[datetime] = None
        self._task: Optional[asyncio.Task] = None
        self._sniffer_thread: Optional[threading.Thread] = None

    def get_interfaces(self) -> List[Dict[str, str]]:
        """Get available network interfaces, with friendly names where the OS exposes them."""
        if not SCAPY_AVAILABLE:
            return [
                {"name": "Ethernet 0", "description": "Primary Ethernet Interface (Simulated)", "status": "up", "ip": "192.168.1.100"},
                {"name": "Wi-Fi", "description": "Wireless Adapter (Simulated)", "status": "up", "ip": "10.0.0.45"},
                {"name": "Loopback", "description": "Loopback Interface", "status": "up", "ip": "127.0.0.1"},
            ]

        # Build a friendly-name lookup from Scapy's Windows interface table:
        #   name (GUID) -> description ("Wi-Fi", "Ethernet", ...) and IPs
        friendly: Dict[str, Dict[str, Any]] = {}
        if get_windows_if_list is not None:
            try:
                for win_iface in get_windows_if_list():
                    guid = win_iface.get("guid") or ""
                    ips = win_iface.get("ips") or []
                    ipv4 = next((ip for ip in ips if ":" not in ip), None)
                    key = f"{_NPF_PREFIX}{{{guid.upper()}}}"
                    friendly[key] = {
                        "description": win_iface.get("description") or win_iface.get("name") or "Adapter",
                        "ip": ipv4 or "Dynamic",
                    }
            except Exception as e:
                logger.warning(f"Could not read friendly Windows interface names: {e}")

        try:
            interfaces = get_if_list()
            result = []
            for iface in interfaces:
                info = friendly.get(iface)
                description = info["description"] if info else f"Network Interface: {iface}"
                ip = info["ip"] if info else "Dynamic"
                result.append({
                    "name": iface,
                    "description": description,
                    "status": "up",
                    "ip": ip,
                })
            return result
        except Exception as e:
            logger.error(f"Error getting interfaces: {e}")
            return [{"name": "Default Interface", "description": "System Default", "status": "up", "ip": "127.0.0.1"}]

    async def start_capture(self, interface: str) -> Dict[str, Any]:
        """Start capturing traffic on the specified interface."""
        if self._is_capturing:
            return {"status": "already_capturing", "interface": self._active_interface}

        self._active_interface = interface
        self._is_capturing = True
        self._start_time = datetime.now(UTC)
        self._packet_count = 0
        self._byte_count = 0
        self._captured_flows = []

        # Start background capture task
        self._task = asyncio.create_task(self._capture_loop())

        # If scapy is available, start the real sniffer in a separate thread
        if SCAPY_AVAILABLE and self._active_interface not in ["Ethernet 0", "Wi-Fi", "Loopback"]:
            self._start_real_sniffer()

        logger.info(f"Started traffic capture on interface: {interface}")
        return {"status": "success", "interface": interface, "started_at": self._start_time.isoformat()}

    def _start_real_sniffer(self):
        """Start the actual Scapy sniffer in a background thread."""
        def sniff_worker():
            try:
                # Capture packets and process them individually
                sniff(
                    iface=self._active_interface,
                    prn=self._process_packet,
                    stop_filter=lambda x: not self._is_capturing,
                    store=0
                )
            except Exception as e:
                logger.error(f"Scapy Sniffer Error: {e}")

        self._sniffer_thread = threading.Thread(target=sniff_worker, daemon=True)
        self._sniffer_thread.start()

    def _process_packet(self, pkt):
        """Callback for processing each captured Scapy packet."""
        if not self._is_capturing:
            return

        try:
            self._packet_count += 1
            pkt_len = len(pkt)
            self._byte_count += pkt_len

            if IP in pkt:
                ip_layer = pkt[IP]
                src_ip = ip_layer.src
                dst_ip = ip_layer.dst
                proto_num = ip_layer.proto
                proto_name = "OTHER"
                src_port = 0
                dst_port = 0

                if TCP in pkt:
                    proto_name = "TCP"
                    src_port = pkt[TCP].sport
                    dst_port = pkt[TCP].dport
                elif UDP in pkt:
                    proto_name = "UDP"
                    src_port = pkt[UDP].sport
                    dst_port = pkt[UDP].dport
                elif ICMP in pkt:
                    proto_name = "ICMP"

                # Update Device Inventory in SOC service
                src_mac = pkt[Ether].src if Ether in pkt else None
                soc_sensor_service.update_device_inventory(
                    ip=src_ip,
                    mac=src_mac,
                    sensor=f"Scapy-{self._active_interface}",
                    packets_add=1,
                    bytes_add=pkt_len,
                    direction="outbound"
                )

                # Create flow record
                flow = {
                    "id": str(uuid4()),
                    "timestamp": datetime.now(UTC).isoformat(),
                    "source_ip": src_ip,
                    "destination_ip": dst_ip,
                    "source_port": src_port,
                    "destination_port": dst_port,
                    "protocol": proto_name,
                    "packet_count": 1,
                    "byte_count": pkt_len,
                    "classification": "Benign",
                    "severity": "Low",
                    "is_demo": False,
                }

                self._captured_flows.append(flow)
                if len(self._captured_flows) > 500:
                    self._captured_flows.pop(0)

                # Broadcast via WebSocket (need to handle event loop safely from thread)
                try:
                    loop = asyncio.get_event_loop()
                    if loop.is_running():
                        loop.create_task(broadcast_new_flow(flow))
                except Exception:
                    pass

        except Exception as e:
            # Silent fail for individual packet errors to keep sniffer running
            pass

    async def stop_capture(self) -> Dict[str, Any]:
        """Stop capturing traffic."""
        if not self._is_capturing:
            return {"status": "not_capturing"}

        self._is_capturing = False
        if self._task:
            self._task.cancel()
            try:
                await self._task
            except asyncio.CancelledError:
                pass
            self._task = None

        # Thread will stop itself due to stop_filter
        if self._sniffer_thread:
            self._sniffer_thread.join(timeout=1.0)
            self._sniffer_thread = None

        duration = (datetime.now(UTC) - self._start_time).total_seconds() if self._start_time else 0
        logger.info(f"Stopped traffic capture. Captured {self._packet_count} packets across {len(self._captured_flows)} flows.")

        return {
            "status": "success",
            "interface": self._active_interface,
            "duration_seconds": duration,
            "packet_count": self._packet_count,
            "byte_count": self._byte_count,
            "flow_count": len(self._captured_flows),
        }

    def get_status(self) -> Dict[str, Any]:
        """Get current capture status."""
        duration = (datetime.now(UTC) - self._start_time).total_seconds() if self._is_capturing and self._start_time else 0
        return {
            "is_capturing": self._is_capturing,
            "active_interface": self._active_interface,
            "packet_count": self._packet_count,
            "byte_count": self._byte_count,
            "flow_count": len(self._captured_flows),
            "duration_seconds": duration,
            "scapy_available": SCAPY_AVAILABLE,
        }

    def get_flows(self, limit: int = 50) -> List[Dict[str, Any]]:
        """Get recently captured flows."""
        return self._captured_flows[-limit:]

    async def _capture_loop(self):
        """Background loop for simulation fallback (only used if scapy not active/available)."""
        import random
        while self._is_capturing:
            try:
                # If we are using the real sniffer thread, this loop just waits
                if SCAPY_AVAILABLE and self._active_interface and self._active_interface not in ["Ethernet 0", "Wi-Fi", "Loopback"]:
                    await asyncio.sleep(2.0)
                    continue

                # SIMULATION FALLBACK
                await asyncio.sleep(1.0)

                new_packets = random.randint(5, 50)
                new_bytes = new_packets * random.randint(200, 1500)
                self._packet_count += new_packets
                self._byte_count += new_bytes

                src_ip = f"192.168.1.{random.randint(1, 100)}"
                dst_ip = f"10.0.0.{random.randint(1, 50)}"
                protocol = random.choice(["TCP", "UDP"])
                is_suspicious = random.random() < 0.15

                flow = {
                    "id": str(uuid4()),
                    "timestamp": datetime.now(UTC).isoformat(),
                    "source_ip": src_ip,
                    "destination_ip": dst_ip,
                    "source_port": random.randint(1024, 65535),
                    "destination_port": random.choice([80, 443, 22, 53, 3306]),
                    "protocol": protocol,
                    "packet_count": new_packets,
                    "byte_count": new_bytes,
                    "classification": "Benign" if not is_suspicious else random.choice(["DoS", "PortScan", "BruteForce", "DDoS"]),
                    "severity": "Low" if not is_suspicious else random.choice(["Medium", "High", "Critical"]),
                    "is_demo": False,
                }

                # Update inventory for simulation too so something shows in Devices view
                soc_sensor_service.update_device_inventory(
                    ip=src_ip,
                    sensor="Simulated-SOC",
                    packets_add=new_packets,
                    bytes_add=new_bytes,
                    direction="outbound"
                )

                self._captured_flows.append(flow)
                if len(self._captured_flows) > 500:
                    self._captured_flows.pop(0)

                # Broadcast via WebSocket
                await broadcast_new_flow(flow)

            except asyncio.CancelledError:
                break
            except Exception as e:
                logger.error(f"Error in capture loop: {e}")
                await asyncio.sleep(1.0)



# Singleton instance
capture_service = CaptureService()

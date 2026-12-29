"""Data service for providing demo data matching frontend constants."""

import random
from datetime import datetime, timedelta, UTC
from typing import List, Dict, Any, Optional
from uuid import uuid4

from app.models.network import (
    NetworkFlow,
    TrafficDataPoint,
    ThreatDistribution,
    TopEntity,
    NetworkEvent,
    Protocol,
    FlowClassification,
    Severity,
)
from app.models.alert import (
    SecurityAlert,
    InvestigationNote,
    AlertStats,
    AlertStatus,
    DetectionEngine,
)
from app.models.ml import (
    ModelInfo,
    ModelPerformance,
    DetectionResult,
    FeatureImportance,
    ModelType,
    ModelStatus,
)
from app.models.dataset import (
    Dataset,
    DatasetPreview,
    ValidationStatus,
)
from app.models.topology import (
    NetworkNode,
    NetworkEdge,
    NodeType,
    NodeStatus,
)
from pathlib import Path


class DataService:
    """Service for generating and providing demo data."""

    def __init__(self):
        self._flows_cache: List[NetworkFlow] = []
        self._alerts_cache: List[SecurityAlert] = []
        self._models_cache: List[ModelInfo] = []
        self._datasets_cache: List[Dataset] = []
        self._nodes_cache: List[NetworkNode] = []
        self._edges_cache: List[NetworkEdge] = []
        self._initialized = False

    async def initialize(self) -> None:
        """Initialize demo data."""
        if self._initialized:
            return

        self._flows_cache = self._generate_flows()
        self._alerts_cache = self._generate_alerts()
        self._models_cache = self._generate_models()
        self._datasets_cache = self._generate_datasets()
        self._nodes_cache, self._edges_cache = self._generate_topology()
        self._initialized = True

    # ===================== NETWORK FLOWS =====================

    def _generate_flows(self) -> List[NetworkFlow]:
        """Generate 150 demo network flows matching frontend mock data."""
        flows = []
        classifications = list(FlowClassification)
        protocols = list(Protocol)
        severities = list(Severity)

        # Common IPs for realistic data
        source_ips = [f"192.168.1.{i}" for i in range(1, 50)] + [f"10.0.0.{i}" for i in range(1, 30)]
        dest_ips = [f"172.16.0.{i}" for i in range(1, 40)] + [f"192.168.10.{i}" for i in range(1, 25)]

        now = datetime.now(UTC)

        for i in range(150):
            # Weight benign flows more heavily
            if i < 90:
                classification = FlowClassification.Benign
                severity = Severity.Low
                confidence = random.uniform(0.95, 0.99)
            elif i < 110:
                classification = random.choice([
                    FlowClassification.Dos, FlowClassification.PortScan,
                    FlowClassification.BruteForce, FlowClassification.Botnet
                ])
                severity = random.choice([Severity.Medium, Severity.High])
                confidence = random.uniform(0.75, 0.95)
            else:
                classification = random.choice([
                    FlowClassification.Ddos, FlowClassification.WebAttack,
                    FlowClassification.Infiltration
                ])
                severity = random.choice([Severity.High, Severity.Critical])
                confidence = random.uniform(0.80, 0.98)

            src_ip = random.choice(source_ips)
            dst_ip = random.choice(dest_ips)
            protocol = random.choice(protocols)

            flow = NetworkFlow(
                id=uuid4(),
                created_at=datetime.now(UTC),
                updated_at=datetime.now(UTC),
                timestamp=now - timedelta(minutes=random.randint(0, 1440)),
                source_ip=src_ip,
                destination_ip=dst_ip,
                source_port=random.randint(1024, 65535),
                destination_port=random.choice([80, 443, 22, 21, 25, 53, 3306, 5432, 8080, 8443]),
                protocol=protocol,
                packet_count=random.randint(10, 10000),
                byte_count=random.randint(1000, 10000000),
                flow_duration=random.uniform(0.1, 300.0),
                flow_bytes_per_second=random.uniform(1000, 1000000),
                flow_packets_per_second=random.uniform(10, 10000),
                packet_length_mean=random.uniform(64, 1500),
                packet_length_std=random.uniform(0, 500),
                classification=classification,
                severity=severity,
                confidence=confidence,
                is_demo=True,
            )
            flows.append(flow)

        return flows

    async def get_flows(
        self,
        page: int = 1,
        page_size: int = 20,
        search: Optional[str] = None,
        classification: Optional[FlowClassification] = None,
        severity: Optional[Severity] = None,
        protocol: Optional[Protocol] = None,
        time_range_hours: int = 24,
        sort_by: str = "timestamp",
        sort_order: str = "desc",
    ) -> Dict[str, Any]:
        """Get paginated flows with filters."""
        await self.initialize()

        flows = self._flows_cache

        # Apply filters
        cutoff = datetime.now(UTC) - timedelta(hours=time_range_hours)
        flows = [f for f in flows if f.timestamp >= cutoff]

        if search:
            search_lower = search.lower()
            flows = [f for f in flows if
                     search_lower in f.source_ip.lower() or
                     search_lower in f.destination_ip.lower() or
                     search_lower in f.classification.value.lower()]

        if classification:
            flows = [f for f in flows if f.classification == classification]

        if severity:
            flows = [f for f in flows if f.severity == severity]

        if protocol:
            flows = [f for f in flows if f.protocol == protocol]

        # Sort
        reverse = sort_order == "desc"
        if sort_by == "timestamp":
            flows.sort(key=lambda f: f.timestamp, reverse=reverse)
        elif sort_by == "byte_count":
            flows.sort(key=lambda f: f.byte_count, reverse=reverse)
        elif sort_by == "packet_count":
            flows.sort(key=lambda f: f.packet_count, reverse=reverse)
        elif sort_by == "confidence":
            flows.sort(key=lambda f: f.confidence, reverse=reverse)

        total = len(flows)
        start = (page - 1) * page_size
        end = start + page_size
        paginated = flows[start:end]

        return {
            "data": paginated,
            "total": total,
            "page": page,
            "page_size": page_size,
            "total_pages": (total + page_size - 1) // page_size,
        }

    async def get_flow_by_id(self, flow_id: str) -> Optional[NetworkFlow]:
        """Get flow by ID."""
        await self.initialize()
        for flow in self._flows_cache:
            if str(flow.id) == flow_id:
                return flow
        return None

    async def get_traffic_data(self, time_bucket: str = "1h", hours: int = 24) -> List[TrafficDataPoint]:
        """Get aggregated traffic data for charts."""
        await self.initialize()

        # Generate time series data
        points = []
        bucket_minutes = {"1h": 60, "6h": 360, "24h": 1440, "7d": 10080}.get(time_bucket, 60)
        num_buckets = (hours * 60) // bucket_minutes
        now = datetime.now(UTC)

        for i in range(num_buckets):
            timestamp = now - timedelta(minutes=bucket_minutes * (num_buckets - i))
            incoming = random.randint(1000000, 10000000)
            outgoing = random.randint(1000000, 10000000)
            normal = random.randint(int((incoming + outgoing) * 0.85), int((incoming + outgoing) * 0.95))
            suspicious = (incoming + outgoing) - normal

            points.append(TrafficDataPoint(
                id=uuid4(),
                created_at=datetime.now(UTC),
                updated_at=datetime.now(UTC),
                timestamp=timestamp,
                incoming=incoming,
                outgoing=outgoing,
                normal=normal,
                suspicious=suspicious,
                time_bucket=time_bucket,
                is_demo=True,
            ))

        return points

    async def get_threat_distribution(self, time_bucket: str = "1h") -> List[ThreatDistribution]:
        """Get threat distribution for charts."""
        await self.initialize()

        classifications = [c for c in FlowClassification if c != FlowClassification.Benign]
        total_threats = sum(1 for f in self._flows_cache if f.classification != FlowClassification.Benign)

        distributions = []
        for cls in classifications:
            count = sum(1 for f in self._flows_cache if f.classification == cls)
            percentage = (count / total_threats * 100) if total_threats > 0 else 0

            distributions.append(ThreatDistribution(
                id=uuid4(),
                created_at=datetime.now(UTC),
                updated_at=datetime.now(UTC),
                category=cls,
                count=count,
                percentage=percentage,
                time_bucket=time_bucket,
                is_demo=True,
            ))

        # Sort by count descending
        distributions.sort(key=lambda d: d.count, reverse=True)
        return distributions

    async def get_top_entities(self, entity_type: str, time_bucket: str = "1h", limit: int = 10) -> List[TopEntity]:
        """Get top entities (IPs, ports)."""
        await self.initialize()

        if entity_type == "source_ip":
            entities = {}
            for f in self._flows_cache:
                entities[f.source_ip] = entities.get(f.source_ip, 0) + 1
        elif entity_type == "destination_ip":
            entities = {}
            for f in self._flows_cache:
                entities[f.destination_ip] = entities.get(f.destination_ip, 0) + 1
        elif entity_type == "destination_port":
            entities = {}
            for f in self._flows_cache:
                entities[str(f.destination_port)] = entities.get(str(f.destination_port), 0) + 1
        else:
            entities = {}

        total = sum(entities.values())
        sorted_entities = sorted(entities.items(), key=lambda x: x[1], reverse=True)[:limit]

        results = []
        for value, count in sorted_entities:
            results.append(TopEntity(
                id=uuid4(),
                created_at=datetime.now(UTC),
                updated_at=datetime.now(UTC),
                entity_type=entity_type,
                value=value,
                count=count,
                percentage=(count / total * 100) if total > 0 else 0,
                time_bucket=time_bucket,
                is_demo=True,
            ))

        return results

    async def get_network_events(self, limit: int = 50) -> List[NetworkEvent]:
        """Get recent network events."""
        await self.initialize()

        event_types = ["connection", "alert", "anomaly", "scan", "blocked"]
        events = []

        for i in range(limit):
            flow = random.choice(self._flows_cache)
            events.append(NetworkEvent(
                id=uuid4(),
                created_at=datetime.now(UTC),
                updated_at=datetime.now(UTC),
                timestamp=flow.timestamp,
                event_type=random.choice(event_types),
                source_ip=flow.source_ip,
                destination_ip=flow.destination_ip,
                description=f"{flow.classification.value} detected from {flow.source_ip}",
                severity=flow.severity,
                is_demo=True,
            ))

        events.sort(key=lambda e: e.timestamp, reverse=True)
        return events

    async def get_overview_stats(self, time_bucket: str = "1h") -> Dict[str, Any]:
        """Get overview dashboard statistics."""
        await self.initialize()

        cutoff = datetime.now(UTC) - timedelta(hours={"1h": 1, "6h": 6, "24h": 24, "7d": 168}.get(time_bucket, 1))
        recent_flows = [f for f in self._flows_cache if f.timestamp >= cutoff]
        recent_alerts = [a for a in self._alerts_cache if a.timestamp >= cutoff]

        total_flows = len(recent_flows)
        total_threats = sum(1 for f in recent_flows if f.classification != FlowClassification.Benign)
        critical_alerts = sum(1 for a in recent_alerts if a.severity == Severity.Critical)
        active_models = sum(1 for m in self._models_cache if m.status == ModelStatus.Active)

        incoming = sum(f.byte_count for f in recent_flows)
        outgoing = sum(f.byte_count for f in recent_flows) // 2
        blocked_ips = len(set(a.source_ip for a in recent_alerts if a.status == AlertStatus.RESOLVED))

        return {
            "total_flows": total_flows,
            "total_threats": total_threats,
            "critical_alerts": critical_alerts,
            "active_models": active_models,
            "incoming_traffic": incoming,
            "outgoing_traffic": outgoing,
            "blocked_ips": blocked_ips,
            "system_health": 98.5,
            "time_bucket": time_bucket,
            "is_demo": True,
        }

    # ===================== ALERTS =====================

    def _generate_alerts(self) -> List[SecurityAlert]:
        """Generate demo security alerts matching frontend."""
        alerts = []
        now = datetime.now(UTC)

        alert_data = [
            ("ALT-2024-001234", FlowClassification.Ddos, "192.168.1.100", "172.16.0.10", 54321, 80, Protocol.TCP,
             DetectionEngine.AI_MODEL, Severity.Critical, 0.94, "DDoS attack detected targeting web server"),
            ("ALT-2024-001235", FlowClassification.BruteForce, "10.0.0.55", "192.168.1.50", 445, 22, Protocol.TCP,
             DetectionEngine.SURICATA, Severity.High, 0.89, "SSH brute force attempt from internal host"),
            ("ALT-2024-001236", FlowClassification.PortScan, "192.168.1.200", "172.16.0.5", 12345, 443, Protocol.TCP,
             DetectionEngine.ZEEK, Severity.Medium, 0.76, "Port scan detected across multiple ports"),
            ("ALT-2024-001237", FlowClassification.Botnet, "10.0.0.88", "192.168.10.25", 54321, 6667, Protocol.TCP,
             DetectionEngine.HYBRID, Severity.High, 0.91, "IRC botnet C2 communication detected"),
            ("ALT-2024-001238", FlowClassification.WebAttack, "192.168.1.150", "172.16.0.10", 8080, 80, Protocol.TCP,
             DetectionEngine.AI_MODEL, Severity.Critical, 0.88, "SQL injection attempt on web application"),
            ("ALT-2024-001239", FlowClassification.Infiltration, "10.0.0.12", "192.168.1.100", 445, 445, Protocol.TCP,
             DetectionEngine.SURICATA, Severity.High, 0.82, "SMB exploit attempt - EternalBlue signature"),
            ("ALT-2024-001240", FlowClassification.Dos, "192.168.1.75", "172.16.0.20", 54321, 53, Protocol.UDP,
             DetectionEngine.AI_MODEL, Severity.Medium, 0.79, "DNS amplification attack detected"),
            ("ALT-2024-001241", FlowClassification.Botnet, "10.0.0.200", "192.168.10.10", 12345, 4444, Protocol.TCP,
             DetectionEngine.ZEEK, Severity.High, 0.85, "Metasploit meterpreter callback detected"),
        ]

        for i, (alert_id, attack_type, src_ip, dst_ip, src_port, dst_port, protocol,
                engine, severity, confidence, description) in enumerate(alert_data):

            timestamp = now - timedelta(minutes=random.randint(5, 1440))
            status = random.choice(list(AlertStatus))

            alert = SecurityAlert(
                id=uuid4(),
                created_at=datetime.now(UTC),
                updated_at=datetime.now(UTC),
                alert_id=alert_id,
                severity=severity,
                attack_type=attack_type,
                source_ip=src_ip,
                destination_ip=dst_ip,
                source_port=src_port,
                destination_port=dst_port,
                protocol=protocol,
                detection_engine=engine,
                timestamp=timestamp,
                status=status,
                confidence=confidence,
                flow_id=uuid4() if random.random() > 0.3 else None,
                description=description,
                is_demo=True,
            )
            alerts.append(alert)

            # Add investigation notes for some alerts
            if status in [AlertStatus.Investigating, AlertStatus.Resolved]:
                note = InvestigationNote(
                    id=uuid4(),
                    created_at=datetime.now(UTC),
                    updated_at=datetime.now(UTC),
                    alert_id=alert.id,
                    author="Security Analyst",
                    content=f"Initial investigation started. {description}. Source IP {src_ip} flagged for monitoring.",
                    timestamp=timestamp + timedelta(minutes=random.randint(10, 60)),
                )
                alert.investigation_notes.append(note)

        alerts.sort(key=lambda a: a.timestamp, reverse=True)
        return alerts

    async def get_alerts(
        self,
        page: int = 1,
        page_size: int = 20,
        search: Optional[str] = None,
        severity: Optional[Severity] = None,
        attack_type: Optional[FlowClassification] = None,
        status: Optional[AlertStatus] = None,
        detection_engine: Optional[DetectionEngine] = None,
        time_range_hours: int = 24,
        sort_by: str = "timestamp",
        sort_order: str = "desc",
    ) -> Dict[str, Any]:
        """Get paginated alerts with filters."""
        await self.initialize()

        alerts = self._alerts_cache

        # Apply filters
        cutoff = datetime.now(UTC) - timedelta(hours=time_range_hours)
        alerts = [a for a in alerts if a.timestamp >= cutoff]

        if search:
            search_lower = search.lower()
            alerts = [a for a in alerts if
                      search_lower in a.alert_id.lower() or
                      search_lower in a.source_ip.lower() or
                      search_lower in a.destination_ip.lower() or
                      search_lower in a.description.lower()]

        if severity:
            alerts = [a for a in alerts if a.severity == severity]

        if attack_type:
            alerts = [a for a in alerts if a.attack_type == attack_type]

        if status:
            alerts = [a for a in alerts if a.status == status]

        if detection_engine:
            alerts = [a for a in alerts if a.detection_engine == detection_engine]

        # Sort
        reverse = sort_order == "desc"
        if sort_by == "timestamp":
            alerts.sort(key=lambda a: a.timestamp, reverse=reverse)
        elif sort_by == "severity":
            severity_order = {Severity.Critical: 4, Severity.High: 3, Severity.Medium: 2, Severity.Low: 1}
            alerts.sort(key=lambda a: severity_order.get(a.severity, 0), reverse=reverse)
        elif sort_by == "confidence":
            alerts.sort(key=lambda a: a.confidence, reverse=reverse)

        total = len(alerts)
        start = (page - 1) * page_size
        end = start + page_size
        paginated = alerts[start:end]

        return {
            "data": paginated,
            "total": total,
            "page": page,
            "page_size": page_size,
            "total_pages": (total + page_size - 1) // page_size,
        }

    async def get_alert_by_id(self, alert_id: str) -> Optional[SecurityAlert]:
        """Get alert by ID."""
        await self.initialize()
        for alert in self._alerts_cache:
            if str(alert.id) == alert_id or alert.alert_id == alert_id:
                return alert
        return None

    async def update_alert_status(self, alert_id: str, status: AlertStatus, note: Optional[str] = None) -> Optional[SecurityAlert]:
        """Update alert status and optionally add investigation note."""
        await self.initialize()
        alert = await self.get_alert_by_id(alert_id)
        if alert:
            alert.status = status
            if note:
                investigation_note = InvestigationNote(
                    id=uuid4(),
                    created_at=datetime.now(UTC),
                    updated_at=datetime.now(UTC),
                    alert_id=alert.id,
                    author="Security Analyst",
                    content=note,
                    timestamp=datetime.now(UTC),
                )
                alert.investigation_notes.append(investigation_note)
            return alert
        return None

    async def bulk_update_alerts(self, alert_ids: List[str], action: str, note: Optional[str] = None) -> int:
        """Bulk update alert statuses."""
        await self.initialize()
        updated = 0
        status_map = {
            "resolve": AlertStatus.RESOLVED,
            "dismiss": AlertStatus.DISMISSED,
            "investigate": AlertStatus.INVESTIGATING,
        }
        new_status = status_map.get(action)
        if new_status:
            for alert_id in alert_ids:
                alert = await self.get_alert_by_id(alert_id)
                if alert:
                    alert.status = new_status
                    if note:
                        investigation_note = InvestigationNote(
                            id=uuid4(),
                            alert_id=alert.id,
                            author="Security Analyst",
                            content=note,
                            timestamp=datetime.now(UTC),
                        )
                        alert.investigation_notes.append(investigation_note)
                    updated += 1
        return updated

    async def get_alert_stats(self, time_bucket: str = "1h") -> AlertStats:
        """Get alert statistics."""
        await self.initialize()

        cutoff = datetime.now(UTC) - timedelta(hours={"1h": 1, "6h": 6, "24h": 24, "7d": 168}.get(time_bucket, 1))
        recent_alerts = [a for a in self._alerts_cache if a.timestamp >= cutoff]

        return AlertStats(
            id=uuid4(),
            created_at=datetime.now(UTC),
            updated_at=datetime.now(UTC),
            time_bucket=time_bucket,
            total=len(recent_alerts),
            critical=sum(1 for a in recent_alerts if a.severity == Severity.Critical),
            high=sum(1 for a in recent_alerts if a.severity == Severity.High),
            medium=sum(1 for a in recent_alerts if a.severity == Severity.Medium),
            low=sum(1 for a in recent_alerts if a.severity == Severity.Low),
            resolved=sum(1 for a in recent_alerts if a.status == AlertStatus.RESOLVED),
            is_demo=True,
        )

    # ===================== ML MODELS =====================

    def _generate_models(self) -> List[ModelInfo]:
        """Generate demo ML models matching frontend."""
        models = []

        model_data = [
            (ModelType.RandomForest, "Random Forest Classifier", "2.4.1", ModelStatus.Active,
             0.973, 0.961, 0.958, 0.959, 0.021, 2340),
            (ModelType.XGBoost, "XGBoost Ensemble", "1.8.3", ModelStatus.Active,
             0.981, 0.972, 0.969, 0.970, 0.015, 4560),
            (ModelType.MLP, "Multi-Layer Perceptron", "3.2.0", ModelStatus.Training,
             0.942, 0.928, 0.935, 0.931, 0.034, 12800),
        ]

        for model_type, name, version, status, acc, prec, rec, f1, fpr, duration in model_data:
            model = ModelInfo(
                id=uuid4(),
                created_at=datetime.now(UTC),
                updated_at=datetime.now(UTC),
                model_type=model_type,
                name=name,
                version=version,
                status=status,
                last_updated=datetime.now(UTC) - timedelta(days=random.randint(1, 30)),
                accuracy=acc,
                precision=prec,
                recall=rec,
                f1_score=f1,
                false_positive_rate=fpr,
                training_duration=duration,
                is_demo=True,
            )
            models.append(model)

            # Create performance details
            perf = self._generate_model_performance(model_type, model.id)
            model.performance = perf

        return models

    def _generate_model_performance(self, model_type: ModelType, model_id: str) -> ModelPerformance:
        """Generate detailed model performance metrics."""
        # Confusion matrix (8x8 for 8 classes)
        classes = list(FlowClassification)
        matrix = [[0 for _ in range(8)] for _ in range(8)]

        # Fill diagonal with high values, off-diagonal with low values
        for i in range(8):
            for j in range(8):
                if i == j:
                    matrix[i][j] = random.randint(85, 100)
                elif abs(i - j) == 1:
                    matrix[i][j] = random.randint(2, 8)
                else:
                    matrix[i][j] = random.randint(0, 3)

        # Per-class metrics
        per_class = {}
        for cls in classes:
            per_class[cls.value] = {
                "precision": random.uniform(0.85, 0.99),
                "recall": random.uniform(0.80, 0.98),
                "f1_score": random.uniform(0.82, 0.98),
                "support": random.randint(50, 500),
            }

        # Training history
        epochs = 20
        training_history = []
        for epoch in range(1, epochs + 1):
            base_loss = 2.0 * (0.9 ** epoch) + random.uniform(-0.1, 0.1)
            base_acc = 0.95 * (1 - 0.5 ** epoch) + random.uniform(-0.02, 0.02)
            training_history.append({
                "epoch": epoch,
                "loss": max(0.01, base_loss),
                "accuracy": min(0.99, base_acc),
                "val_loss": max(0.01, base_loss * 1.1 + random.uniform(-0.05, 0.05)),
                "val_accuracy": min(0.99, base_acc * 0.98 + random.uniform(-0.02, 0.02)),
            })

        return ModelPerformance(
            id=uuid4(),
            model_id=model_id,
            accuracy=random.uniform(0.94, 0.98),
            precision=random.uniform(0.92, 0.97),
            recall=random.uniform(0.90, 0.97),
            f1_score=random.uniform(0.91, 0.97),
            false_positive_rate=random.uniform(0.01, 0.04),
            training_duration=random.randint(1000, 15000),
            confusion_matrix={"matrix": matrix, "classes": [c.value for c in classes]},
            per_class_metrics=per_class,
            training_history={"history": training_history},
        )

    async def get_models(self) -> List[ModelInfo]:
        """Get all models."""
        await self.initialize()
        return self._models_cache

    async def get_model_by_type(self, model_type: ModelType) -> Optional[ModelInfo]:
        """Get model by type."""
        await self.initialize()
        for model in self._models_cache:
            if model.model_type == model_type:
                return model
        return None

    async def get_model_performance(self, model_type: ModelType) -> Optional[ModelPerformance]:
        """Get model performance details."""
        model = await self.get_model_by_type(model_type)
        return model.performance if model else None

    async def get_model_comparison(self) -> List[Dict[str, Any]]:
        """Get model comparison data."""
        await self.initialize()
        comparison = []
        for model in self._models_cache:
            comparison.append({
                "model": model.name,
                "model_type": model.model_type.value,
                "accuracy": model.accuracy * 100,
                "precision": model.precision * 100,
                "recall": model.recall * 100,
                "f1_score": model.f1_score * 100,
                "false_positive_rate": model.false_positive_rate * 100,
                "training_time": model.training_duration,
            })
        return comparison

    async def get_detection_results(
        self,
        model_type: Optional[ModelType] = None,
        limit: int = 100,
    ) -> List[DetectionResult]:
        """Get recent detection results."""
        await self.initialize()

        results = []
        now = datetime.now(UTC)
        models = self._models_cache if not model_type else [m for m in self._models_cache if m.model_type == model_type]

        for i in range(limit):
            model = random.choice(models)
            flow = random.choice(self._flows_cache)

            # Feature importance
            features = [
                FeatureImportance(
                    id=uuid4(),
                    created_at=datetime.now(UTC),
                    updated_at=datetime.now(UTC),
                    model_id=model.id,
                    feature_name=name,
                    importance=imp,
                    rank=idx + 1,
                )
                for idx, (name, imp) in enumerate([
                    ("flow_duration", 0.23),
                    ("packet_count", 0.18),
                    ("byte_count", 0.15),
                    ("flow_bytes_per_second", 0.12),
                    ("packet_length_mean", 0.10),
                    ("destination_port", 0.08),
                    ("protocol", 0.07),
                    ("packet_length_std", 0.07),
                ])
            ]

            result = DetectionResult(
                id=uuid4(),
                created_at=datetime.now(UTC),
                updated_at=datetime.now(UTC),
                model_id=model.id,
                flow_id=flow.id,
                timestamp=now - timedelta(minutes=random.randint(0, 1440)),
                prediction=flow.classification,
                confidence=flow.confidence,
                severity=flow.severity,
                is_demo=True,
                features=features,
                flow_features={
                    "flow_duration": flow.flow_duration,
                    "packet_count": flow.packet_count,
                    "byte_count": flow.byte_count,
                },
            )
            results.append(result)

        results.sort(key=lambda r: r.timestamp, reverse=True)
        return results

    # ===================== DATASETS =====================

    def _generate_datasets(self) -> List[Dataset]:
        """Generate demo datasets."""
        datasets = []

        dataset_data = [
            ("CICIDS2017", "cicids2017.csv", 156_000_000, 2_830_743, 78, ValidationStatus.Valid,
             "Comprehensive intrusion detection dataset with multiple attack types"),
            ("UNSW-NB15", "unsw_nb15.csv", 89_000_000, 2_540_044, 49, ValidationStatus.Valid,
             "Hybrid dataset with normal and attack traffic"),
            ("Custom Training Set", "custom_training.csv", 45_000_000, 1_200_000, 78, ValidationStatus.Processing,
             "Internal network traffic capture for model retraining"),
            ("Test Dataset", "test_flows.csv", 12_000_000, 350_000, 78, ValidationStatus.Pending,
             "Small test dataset for validation"),
        ]

        for name, file_name, file_size, row_count, feature_count, status, description in dataset_data:
            # Use the actual file path relative to backend directory (go up 3 levels: services -> app -> backend)
            file_path = str(Path(__file__).parent.parent.parent / "data" / "uploads" / file_name)
            dataset = Dataset(
                id=uuid4(),
                created_at=datetime.now(UTC),
                updated_at=datetime.now(UTC),
                name=name,
                file_name=file_name,
                file_size=file_size,
                row_count=row_count,
                feature_count=feature_count,
                upload_date=datetime.now(UTC) - timedelta(days=random.randint(1, 60)),
                validation_status=status,
                validation_errors=None if status == ValidationStatus.Valid else ["Missing required columns", "Invalid data types"],
                description=description,
                file_path=file_path,
                is_demo=True,
            )
            datasets.append(dataset)

        return datasets

    async def get_datasets(self) -> List[Dataset]:
        """Get all datasets."""
        await self.initialize()
        return self._datasets_cache

    async def get_dataset_by_id(self, dataset_id: str) -> Optional[Dataset]:
        """Get dataset by ID."""
        await self.initialize()
        for dataset in self._datasets_cache:
            if str(dataset.id) == dataset_id:
                return dataset
        return None

    async def create_dataset(self, name: str, file_name: str, file_size: int, description: Optional[str] = None) -> Dataset:
        """Create new dataset record."""
        await self.initialize()

        file_path = str(Path(__file__).parent.parent.parent / "data" / "uploads" / file_name)
        dataset = Dataset(
            id=uuid4(),
            created_at=datetime.now(UTC),
            updated_at=datetime.now(UTC),
            name=name,
            file_name=file_name,
            file_size=file_size,
            row_count=0,
            feature_count=0,
            upload_date=datetime.now(UTC),
            validation_status=ValidationStatus.Pending,
            validation_errors=None,
            description=description,
            file_path=file_path,
            is_demo=True,
        )
        self._datasets_cache.append(dataset)
        return dataset

    async def update_dataset_validation(self, dataset_id: str, status: ValidationStatus,
                                         row_count: int = 0, feature_count: int = 0,
                                         errors: Optional[List[str]] = None) -> Optional[Dataset]:
        """Update dataset validation status."""
        dataset = await self.get_dataset_by_id(dataset_id)
        if dataset:
            dataset.validation_status = status
            dataset.row_count = row_count
            dataset.feature_count = feature_count
            dataset.validation_errors = errors
            return dataset
        return None

    async def get_dataset_preview(self, dataset_id: str) -> Optional[DatasetPreview]:
        """Get dataset preview."""
        dataset = await self.get_dataset_by_id(dataset_id)
        if not dataset:
            return None

        # Generate preview data
        columns = [
            "source_ip", "destination_ip", "source_port", "destination_port",
            "protocol", "packet_count", "byte_count", "flow_duration",
            "flow_bytes_per_second", "flow_packets_per_second", "label"
        ]

        sample_rows = []
        for i in range(min(10, dataset.row_count)):
            sample_rows.append({
                "source_ip": f"192.168.1.{random.randint(1, 254)}",
                "destination_ip": f"10.0.0.{random.randint(1, 254)}",
                "source_port": random.randint(1024, 65535),
                "destination_port": random.choice([80, 443, 22, 53]),
                "protocol": random.choice(["TCP", "UDP"]),
                "packet_count": random.randint(10, 1000),
                "byte_count": random.randint(1000, 100000),
                "flow_duration": round(random.uniform(0.1, 300), 2),
                "flow_bytes_per_second": round(random.uniform(1000, 100000), 2),
                "flow_packets_per_second": round(random.uniform(10, 1000), 2),
                "label": random.choice(["Benign", "DoS", "PortScan"]),
            })

        missing_values = {col: random.randint(0, 5) for col in columns}
        feature_summary = {}
        for col in columns:
            if col in ["source_port", "destination_port", "packet_count", "byte_count"]:
                feature_summary[col] = {"type": "numeric", "unique_count": random.randint(10, 1000),
                                        "min": 0, "max": 100000, "mean": 5000, "std": 2000}
            elif col == "protocol":
                feature_summary[col] = {"type": "categorical", "unique_count": 3}
            else:
                feature_summary[col] = {"type": "categorical" if col in ["source_ip", "destination_ip", "label"] else "numeric",
                                        "unique_count": random.randint(10, 1000)}

        return DatasetPreview(
            id=uuid4(),
            dataset_id=dataset.id,
            columns=columns,
            sample_rows=sample_rows,
            row_count=dataset.row_count,
            missing_values=missing_values,
            feature_summary=feature_summary,
        )

    async def delete_dataset(self, dataset_id: str) -> bool:
        """Delete dataset."""
        await self.initialize()
        for i, dataset in enumerate(self._datasets_cache):
            if str(dataset.id) == dataset_id:
                self._datasets_cache.pop(i)
                return True
        return False

    # ===================== TOPOLOGY =====================

    def _generate_topology(self) -> tuple[List[NetworkNode], List[NetworkEdge]]:
        """Generate demo topology data matching frontend."""
        nodes = []
        edges = []

        # Node data matching frontend mock
        node_data = [
            ("node-1", "Main Gateway", NodeType.GATEWAY, NodeStatus.NORMAL, "192.168.1.1", "gateway-main", 1500000000, 0),
            ("node-2", "Core Router", NodeType.ROUTER, NodeStatus.NORMAL, "192.168.1.2", "router-core", 800000000, 0),
            ("node-3", "Firewall", NodeType.FIREWALL, NodeStatus.WARNING, "192.168.1.3", "fw-primary", 2100000000, 3),
            ("node-4", "Web Server", NodeType.SERVER, NodeStatus.NORMAL, "172.16.0.10", "web-prod-01", 450000000, 0),
            ("node-5", "Database", NodeType.DATABASE, NodeStatus.NORMAL, "172.16.0.20", "db-primary", 1200000000, 0),
            ("node-6", "DNS Server", NodeType.DNS, NodeStatus.NORMAL, "172.16.0.5", "dns-internal", 50000000, 0),
            ("node-7", "Workstation 1", NodeType.WORKSTATION, NodeStatus.NORMAL, "192.168.1.100", "ws-admin-01", 25000000, 0),
            ("node-8", "Workstation 2", NodeType.WORKSTATION, NodeStatus.NORMAL, "192.168.1.101", "ws-dev-02", 18000000, 0),
            ("node-9", "Workstation 3", NodeType.WORKSTATION, NodeStatus.SUSPICIOUS, "192.168.1.102", "ws-hr-03", 42000000, 2),
            ("node-10", "Suspicious Host", NodeType.SUSPICIOUS, NodeStatus.CRITICAL, "192.168.1.200", "unknown-host", 85000000, 5),
            ("node-11", "Backup Server", NodeType.SERVER, NodeStatus.NORMAL, "172.16.0.30", "backup-01", 300000000, 0),
        ]

        positions = {
            "node-1": (400, 100), "node-2": (400, 250), "node-3": (400, 400),
            "node-4": (200, 550), "node-5": (600, 550), "node-6": (100, 400),
            "node-7": (100, 700), "node-8": (300, 700), "node-9": (500, 700),
            "node-10": (700, 700), "node-11": (700, 550),
        }

        for node_id, label, node_type, status, ip, hostname, traffic, threats in node_data:
            x, y = positions.get(node_id, (random.randint(100, 700), random.randint(100, 700)))
            node = NetworkNode(
                id=uuid4(),
                created_at=datetime.now(UTC),
                updated_at=datetime.now(UTC),
                label=label,
                node_type=node_type,
                status=status,
                ip=ip,
                hostname=hostname,
                traffic_volume=traffic,
                threat_count=threats,
                last_activity=datetime.now(UTC) - timedelta(minutes=random.randint(1, 1440)),
                position_x=x,
                position_y=y,
                is_demo=True,
                node_metadata={},
            )
            # Override ID for consistent references
            node.id = uuid4() if node_id == "node-1" else uuid4()
            nodes.append(node)

        # Edge data matching frontend mock
        edge_data = [
            ("node-1", "node-2", "TCP", 800000000, False, "Core Link"),
            ("node-2", "node-3", "TCP", 2100000000, False, "Firewall Link"),
            ("node-3", "node-4", "TCP", 450000000, False, "Web Traffic"),
            ("node-3", "node-5", "TCP", 1200000000, False, "DB Traffic"),
            ("node-2", "node-6", "UDP", 50000000, False, "DNS Queries"),
            ("node-2", "node-7", "TCP", 25000000, False, "User Traffic"),
            ("node-2", "node-8", "TCP", 18000000, False, "User Traffic"),
            ("node-2", "node-9", "TCP", 42000000, True, "Suspicious Traffic"),
            ("node-2", "node-10", "TCP", 85000000, True, "Malicious Traffic"),
            ("node-2", "node-11", "TCP", 300000000, False, "Backup Traffic"),
            ("node-4", "node-5", "TCP", 800000000, False, "App-DB"),
        ]

        # Create node ID mapping
        node_id_map = {data[0]: node.id for data, node in zip(node_data, nodes)}

        for src_id, tgt_id, protocol, traffic, suspicious, label in edge_data:
            edge = NetworkEdge(
                id=uuid4(),
                created_at=datetime.now(UTC),
                updated_at=datetime.now(UTC),
                source_id=node_id_map[src_id],
                target_id=node_id_map[tgt_id],
                protocol=protocol,
                traffic_volume=traffic,
                is_suspicious=suspicious,
                edge_label=label,
                is_demo=True,
                edge_metadata={},
            )
            edges.append(edge)

        return nodes, edges

    async def get_topology(self) -> Dict[str, Any]:
        """Get complete topology data."""
        await self.initialize()
        return {
            "nodes": self._nodes_cache,
            "edges": self._edges_cache,
        }

    async def get_node_by_id(self, node_id: str) -> Optional[NetworkNode]:
        """Get node by ID."""
        await self.initialize()
        for node in self._nodes_cache:
            if str(node.id) == node_id:
                return node
        return None

    async def get_node_details(self, node_id: str) -> Optional[Dict[str, Any]]:
        """Get detailed node information."""
        node = await self.get_node_by_id(node_id)
        if not node:
            return None

        # Get connected edges
        connections = [e for e in self._edges_cache if e.source_id == node.id or e.target_id == node.id]

        # Get recent alerts for this node's IP
        recent_alerts = [a for a in self._alerts_cache
                         if a.source_ip == node.ip or a.destination_ip == node.ip]
        recent_alerts.sort(key=lambda a: a.timestamp, reverse=True)
        recent_alerts = recent_alerts[:10]

        # Generate traffic history
        traffic_history = []
        for i in range(24):
            traffic_history.append({
                "timestamp": (datetime.now(UTC) - timedelta(hours=23-i)).isoformat(),
                "incoming": random.randint(1000000, 10000000),
                "outgoing": random.randint(1000000, 10000000),
            })

        return {
            "node": node,
            "connections": connections,
            "recent_alerts": [
                {
                    "id": str(a.id),
                    "alert_id": a.alert_id,
                    "severity": a.severity.value,
                    "attack_type": a.attack_type.value,
                    "timestamp": a.timestamp.isoformat(),
                    "status": a.status.value,
                }
                for a in recent_alerts
            ],
            "traffic_history": traffic_history,
        }

    # ===================== REPORTS =====================

    async def get_report_configs(self) -> List[Dict[str, Any]]:
        """Get report configurations."""
        now = datetime.now(UTC)
        return [
            {
                "id": str(uuid4()),
                "created_at": now,
                "updated_at": now,
                "name": "Daily Network Activity",
                "report_type": "NetworkActivity",
                "description": "Daily summary of network traffic and threats",
                "is_default": True,
                "config": {"include_traffic": True, "include_threats": True, "include_top_entities": True},
            },
            {
                "id": str(uuid4()),
                "created_at": now,
                "updated_at": now,
                "name": "Weekly Threat Detection",
                "report_type": "ThreatDetection",
                "description": "Weekly threat detection and analysis report",
                "is_default": False,
                "config": {"include_model_performance": True, "include_alerts": True},
            },
            {
                "id": str(uuid4()),
                "created_at": now,
                "updated_at": now,
                "name": "Security Alerts Summary",
                "report_type": "SecurityAlerts",
                "description": "Summary of security alerts by severity and type",
                "is_default": False,
                "config": {"group_by_severity": True, "group_by_type": True, "include_resolved": True},
            },
            {
                "id": str(uuid4()),
                "created_at": now,
                "updated_at": now,
                "name": "Model Performance Report",
                "report_type": "ModelPerformance",
                "description": "ML model performance comparison and trends",
                "is_default": False,
                "config": {"include_confusion_matrix": True, "include_training_history": True},
            },
            {
                "id": str(uuid4()),
                "created_at": now,
                "updated_at": now,
                "name": "Incident Investigation",
                "report_type": "IncidentInvestigation",
                "description": "Detailed incident investigation report",
                "is_default": False,
                "config": {"include_timeline": True, "include_evidence": True, "include_recommendations": True},
            },
        ]

    async def generate_report(
        self,
        name: str,
        report_type: str,
        date_range_start: datetime,
        date_range_end: datetime,
        config: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        """Generate a report."""
        await self.initialize()

        # Simulate report generation
        data = {
            "summary": {
                "total_flows": random.randint(10000, 100000),
                "total_threats": random.randint(50, 500),
                "critical_incidents": random.randint(0, 10),
                "resolved_incidents": random.randint(20, 200),
            },
            "threat_distribution": [
                {"category": c.value, "count": random.randint(10, 200), "percentage": random.uniform(5, 35)}
                for c in FlowClassification if c != FlowClassification.Benign
            ],
            "traffic_summary": [
                {
                    "timestamp": (date_range_start + timedelta(hours=i)).isoformat(),
                    "incoming": random.randint(1000000, 10000000),
                    "outgoing": random.randint(1000000, 10000000),
                    "normal": random.randint(8000000, 15000000),
                    "suspicious": random.randint(100000, 2000000),
                }
                for i in range(int((date_range_end - date_range_start).total_seconds() / 3600) + 1)
            ],
            "model_performance_summary": [
                {
                    "type": m.model_type.value,
                    "name": m.name,
                    "accuracy": m.accuracy,
                    "precision": m.precision,
                    "recall": m.recall,
                    "f1_score": m.f1_score,
                }
                for m in self._models_cache
            ],
            "alerts": [
                {
                    "alert_id": a.alert_id,
                    "severity": a.severity.value,
                    "attack_type": a.attack_type.value,
                    "source_ip": a.source_ip,
                    "timestamp": a.timestamp.isoformat(),
                    "status": a.status.value,
                }
                for a in self._alerts_cache[:50]
            ],
            "generated_at": datetime.now(UTC).isoformat(),
        }

        return {
            "id": str(uuid4()),
            "name": name,
            "report_type": report_type,
            "status": "Completed",
            "date_range_start": date_range_start.isoformat(),
            "date_range_end": date_range_end.isoformat(),
            "data": data,
            "file_path": f"/reports/{name.replace(' ', '_').lower()}_{date_range_start.strftime('%Y%m%d')}.json",
            "file_size": len(str(data)),
            "generated_at": datetime.now(UTC).isoformat(),
        }

    # ===================== SETTINGS =====================

    async def get_app_settings(self) -> Dict[str, Any]:
        """Get application settings matching frontend defaults."""
        return {
            "general": {
                "appName": "NEXUS NIDS",
                "timeZone": "UTC",
                "dateFormat": "YYYY-MM-DD HH:mm:ss",
                "language": "en",
            },
            "appearance": {
                "theme": "dark",
                "sidebarCollapsed": False,
                "tableDensity": "comfortable",
            },
            "monitoring": {
                "autoRefresh": True,
                "refreshInterval": 5000,
                "demoSimulation": True,
            },
            "alerts": {
                "criticalNotifications": True,
                "highNotifications": True,
                "mediumNotifications": True,
                "lowNotifications": False,
            },
            "detection": {
                "defaultModel": "RandomForest",
                "showConfidence": True,
                "showFeatureImportance": True,
            },
        }

    async def update_app_settings(self, settings: Dict[str, Any]) -> Dict[str, Any]:
        """Update application settings."""
        # In a real implementation, this would persist to database
        return settings


# Singleton instance
data_service = DataService()
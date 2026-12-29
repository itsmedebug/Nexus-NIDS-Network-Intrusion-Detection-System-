"""ML service for training, evaluation, and prediction."""

import os
import json
import joblib
import numpy as np
import pandas as pd
from datetime import datetime, UTC
from typing import Optional, List, Dict, Any, Tuple
from pathlib import Path
from uuid import uuid4

from sklearn.model_selection import train_test_split, StratifiedKFold, cross_val_score
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.ensemble import RandomForestClassifier, IsolationForest
from sklearn.tree import DecisionTreeClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    confusion_matrix, roc_auc_score, classification_report
)
from xgboost import XGBClassifier

from app.models.ml import (
    ModelInfo, ModelPerformance, DetectionResult, FeatureImportance,
    ModelType, ModelStatus
)
from app.models.network import FlowClassification, Severity, NetworkFlow, Protocol
from app.models.dataset import Dataset
from app.core.database import get_async_session
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func


class MLService:
    """Service for ML model training, evaluation, and prediction."""

    MODEL_DIR = Path("models")
    MODEL_DIR.mkdir(exist_ok=True)

    # Feature columns used for training (matching the CSV structure)
    FEATURE_COLUMNS = [
        "flow_duration", "packet_count", "byte_count",
        "flow_bytes_per_second", "flow_packets_per_second",
        "packet_length_mean", "packet_length_std",
        "source_port", "destination_port", "protocol"
    ]

    TARGET_COLUMN = "label"

    # Label mapping for attack categories
    LABEL_MAPPING = {
        "Benign": FlowClassification.Benign,
        "DoS": FlowClassification.Dos,
        "DDoS": FlowClassification.Ddos,
        "PortScan": FlowClassification.PortScan,
        "BruteForce": FlowClassification.BruteForce,
        "Botnet": FlowClassification.Botnet,
        "WebAttack": FlowClassification.WebAttack,
        "Infiltration": FlowClassification.Infiltration,
    }

    # Reverse mapping using lowercase enum names
    REVERSE_LABELS_MAPPING = {
        "benign": FlowClassification.Benign,
        "dos": FlowClassification.Dos,
        "ddos": FlowClassification.Ddos,
        "portscan": FlowClassification.PortScan,
        "bruteforce": FlowClassification.BruteForce,
        "botnet": FlowClassification.Botnet,
        "webattack": FlowClassification.WebAttack,
        "infiltration": FlowClassification.Infiltration,
    }

    REVERSE_LABEL_MAPPING = {v: k for k, v in LABEL_MAPPING.items()}

    def __init__(self):
        self._models: Dict[ModelType, Any] = {}
        self._scalers: Dict[ModelType, StandardScaler] = {}
        self._label_encoders: Dict[ModelType, LabelEncoder] = {}

    async def initialize(self):
        """Load trained models from disk if available."""
        for model_type in ModelType:
            model_path = self.MODEL_DIR / f"{model_type.value.lower()}.joblib"
            scaler_path = self.MODEL_DIR / f"{model_type.value.lower()}_scaler.joblib"
            encoder_path = self.MODEL_DIR / f"{model_type.value.lower()}_encoder.joblib"

            if model_path.exists():
                self._models[model_type] = joblib.load(model_path)
                print(f"Loaded model: {model_type.value}")

            if scaler_path.exists():
                self._scalers[model_type] = joblib.load(scaler_path)

            if encoder_path.exists():
                self._label_encoders[model_type] = joblib.load(encoder_path)

    def _preprocess_data(self, df: pd.DataFrame, fit_scaler: bool = False,
                        model_type: Optional[ModelType] = None) -> Tuple[np.ndarray, np.ndarray]:
        """Preprocess dataset for training or prediction."""
        df = df.copy()

        # Handle missing values
        df = df.dropna(subset=self.FEATURE_COLUMNS + [self.TARGET_COLUMN])

        # Handle duplicates
        df = df.drop_duplicates()

        # Encode protocol column (categorical)
        if "protocol" in df.columns:
            protocol_map = {"TCP": 0, "UDP": 1, "ICMP": 2, "OTHER": 3}
            df["protocol"] = df["protocol"].map(protocol_map).fillna(3).astype(int)

        # Extract features
        X = df[self.FEATURE_COLUMNS].values
        y = df[self.TARGET_COLUMN].values

        # Scale features
        if model_type and model_type in self._scalers:
            scaler = self._scalers[model_type]
            X = scaler.transform(X)
        elif fit_scaler:
            scaler = StandardScaler()
            X = scaler.fit_transform(X)
            if model_type:
                self._scalers[model_type] = scaler
        else:
            scaler = StandardScaler()
            X = scaler.fit_transform(X)

        # Encode labels
        if model_type and model_type in self._label_encoders:
            encoder = self._label_encoders[model_type]
            y = encoder.transform(y)
        else:
            encoder = LabelEncoder()
            y = encoder.fit_transform(y)
            if model_type:
                self._label_encoders[model_type] = encoder

        return X, y

    def _create_model(self, model_type: ModelType):
        """Create a new model instance based on type."""
        if model_type == ModelType.RandomForest:
            return RandomForestClassifier(
                n_estimators=200,
                max_depth=20,
                min_samples_split=5,
                min_samples_leaf=2,
                class_weight="balanced",
                random_state=42,
                n_jobs=-1
            )
        elif model_type == ModelType.XGBoost:
            return XGBClassifier(
                n_estimators=200,
                max_depth=10,
                learning_rate=0.1,
                subsample=0.8,
                colsample_bytree=0.8,
                objective="multi:softprob",
                eval_metric="mlogloss",
                random_state=42,
                n_jobs=-1,
                verbosity=0
            )
        elif model_type == ModelType.MLP:
            from sklearn.neural_network import MLPClassifier
            return MLPClassifier(
                hidden_layer_sizes=(128, 64, 32),
                activation="relu",
                solver="adam",
                alpha=0.001,
                batch_size=256,
                learning_rate="adaptive",
                max_iter=500,
                early_stopping=True,
                validation_fraction=0.1,
                random_state=42
            )
        else:
            raise ValueError(f"Unknown model type: {model_type}")

    async def train_model(
        self,
        model_type: ModelType,
        dataset: Dataset,
        session: AsyncSession,
        test_size: float = 0.2,
        cross_validate: bool = True
    ) -> Dict[str, Any]:
        """Train a model on the given dataset."""
        from app.models.ml import ModelInfo as ModelInfoModel, ModelPerformance as ModelPerformanceModel
        from app.models.ml import ModelStatus
        import sys

        # Load dataset file
        df = pd.read_csv(dataset.file_path)

        # DEBUG
        print(f"DEBUG ml_service: model_type = {model_type}, type = {type(model_type)}, value = {model_type.value}", file=sys.stderr)
        sys.stderr.flush()

        # Update model status to training - use model_type.value for proper enum comparison
        # Note: SQLAlchemy with native_enum=False uses enum member name for storage, but our DB has different names
        # We need to use raw string comparison for the query
        stmt = select(ModelInfoModel)
        result = await session.execute(stmt)
        model_info = result.scalar_one_or_none()

        # Filter in Python since we need to match by value
        if model_info and model_info.model_type != model_type:
            model_info = None

        if not model_info:
            model_info = ModelInfoModel(
                model_type=model_type.value,
                name=model_type.value,
                version="1.0.0",
                status=ModelStatus.Training,
            )
            session.add(model_info)
            await session.commit()
            await session.refresh(model_info)
        else:
            model_info.status = ModelStatus.Training
            model_info.last_updated = datetime.now(UTC)
            await session.commit()

        start_time = datetime.now(UTC)

        try:
            # Preprocess data
            X, y = self._preprocess_data(df, fit_scaler=True, model_type=model_type)

            # Train/test split
            X_train, X_test, y_train, y_test = train_test_split(
                X, y, test_size=test_size, random_state=42, stratify=y
            )

            # Create and train model
            model = self._create_model(model_type)
            model.fit(X_train, y_train)

            # Save model and preprocessors
            model_path = self.MODEL_DIR / f"{model_type.value.lower()}.joblib"
            scaler_path = self.MODEL_DIR / f"{model_type.value.lower()}_scaler.joblib"
            encoder_path = self.MODEL_DIR / f"{model_type.value.lower()}_encoder.joblib"

            joblib.dump(model, model_path)
            joblib.dump(self._scalers[model_type], scaler_path)
            joblib.dump(self._label_encoders[model_type], encoder_path)

            self._models[model_type] = model

            # Evaluate
            y_pred = model.predict(X_test)
            y_proba = model.predict_proba(X_test) if hasattr(model, "predict_proba") else None

            # Calculate metrics
            accuracy = accuracy_score(y_test, y_pred)
            precision = precision_score(y_test, y_pred, average="weighted", zero_division=0)
            recall = recall_score(y_test, y_pred, average="weighted", zero_division=0)
            f1 = f1_score(y_test, y_pred, average="weighted", zero_division=0)

            # Confusion matrix
            cm = confusion_matrix(y_test, y_pred)

            # Per-class metrics
            encoder = self._label_encoders[model_type]
            class_names = encoder.classes_
            per_class = {}
            report = classification_report(y_test, y_pred, target_names=class_names, output_dict=True, zero_division=0)
            for cls in class_names:
                per_class[cls] = {
                    "precision": report[cls]["precision"],
                    "recall": report[cls]["recall"],
                    "f1_score": report[cls]["f1-score"],
                    "support": int(report[cls]["support"]),
                }

            # Training duration
            training_duration = int((datetime.now(UTC) - start_time).total_seconds())

            # Feature importance
            feature_importance = []
            if hasattr(model, "feature_importances_"):
                for idx, (name, imp) in enumerate(zip(self.FEATURE_COLUMNS, model.feature_importances_)):
                    feature_importance.append({
                        "feature_name": name,
                        "importance": float(imp),
                        "rank": idx + 1
                    })
                # Sort by importance
                feature_importance.sort(key=lambda x: x["importance"], reverse=True)
                for idx, fi in enumerate(feature_importance):
                    fi["rank"] = idx + 1

            # Update model info
            model_info.status = ModelStatus.Active
            model_info.accuracy = float(accuracy)
            model_info.precision = float(precision)
            model_info.recall = float(recall)
            model_info.f1_score = float(f1)
            model_info.false_positive_rate = 1.0 - float(recall)  # Approximation
            model_info.training_duration = training_duration
            model_info.last_updated = datetime.now(UTC)
            model_info.version = f"1.0.{training_duration}"

            # Save model performance
            perf = ModelPerformanceModel(
                model_id=model_info.id,
                accuracy=float(accuracy),
                precision=float(precision),
                recall=float(recall),
                f1_score=float(f1),
                false_positive_rate=1.0 - float(recall),
                training_duration=training_duration,
                confusion_matrix={"matrix": cm.tolist(), "classes": class_names.tolist()},
                per_class_metrics=per_class,
                training_history={"epochs": training_duration},
            )
            session.add(perf)

            # Save feature importance
            for fi in feature_importance:
                fi_obj = FeatureImportance(
                    model_id=model_info.id,
                    feature_name=fi["feature_name"],
                    importance=fi["importance"],
                    rank=fi["rank"],
                )
                session.add(fi_obj)

            await session.commit()

            return {
                "success": True,
                "model_id": str(model_info.id),
                "accuracy": float(accuracy),
                "precision": float(precision),
                "recall": float(recall),
                "f1_score": float(f1),
                "training_duration": training_duration,
                "feature_importance": feature_importance,
            }

        except Exception as e:
            model_info.status = ModelStatus.Error
            await session.commit()
            raise e

    def predict(
        self,
        model_type: ModelType,
        flow_features: Dict[str, Any]
    ) -> Dict[str, Any]:
        """Predict on a single flow."""
        if model_type not in self._models:
            raise ValueError(f"Model {model_type.value} not loaded")

        model = self._models[model_type]
        scaler = self._scalers.get(model_type)
        encoder = self._label_encoders.get(model_type)

        if not scaler or not encoder:
            raise ValueError(f"Preprocessors not available for {model_type.value}")

        # Prepare features
        features = []
        for col in self.FEATURE_COLUMNS:
            val = flow_features.get(col, 0)
            if col == "protocol" and isinstance(val, str):
                protocol_map = {"TCP": 0, "UDP": 1, "ICMP": 2, "OTHER": 3}
                val = protocol_map.get(val, 3)
            features.append(float(val))

        X = np.array(features).reshape(1, -1)
        X = scaler.transform(X)

        # Predict
        prediction_idx = model.predict(X)[0]
        prediction = encoder.inverse_transform([prediction_idx])[0]

        # Get confidence
        confidence = 0.0
        if hasattr(model, "predict_proba"):
            proba = model.predict_proba(X)[0]
            confidence = float(np.max(proba))

        # Map to FlowClassification
        classification = self.LABEL_MAPPING.get(prediction, FlowClassification.Benign)

        # Determine severity
        severity_map = {
            FlowClassification.Benign: Severity.Low,
            FlowClassification.Dos: Severity.Medium,
            FlowClassification.Ddos: Severity.High,
            FlowClassification.PortScan: Severity.Medium,
            FlowClassification.BruteForce: Severity.High,
            FlowClassification.Botnet: Severity.High,
            FlowClassification.WebAttack: Severity.Critical,
            FlowClassification.Infiltration: Severity.Critical,
        }
        severity = severity_map.get(classification, Severity.Low)

        # Feature importance for this prediction
        features_list = []
        if hasattr(model, "feature_importances_"):
            for idx, (name, imp) in enumerate(zip(self.FEATURE_COLUMNS, model.feature_importances_)):
                features_list.append({
                    "feature_name": name,
                    "importance": float(imp),
                    "rank": idx + 1
                })
            features_list.sort(key=lambda x: x["importance"], reverse=True)

        return {
            "prediction": classification,
            "confidence": confidence,
            "severity": severity,
            "features": features_list,
        }

    async def predict_batch(
        self,
        model_type: ModelType,
        flows: List[Dict[str, Any]],
        session: AsyncSession
    ) -> List[DetectionResult]:
        """Predict on multiple flows and save results."""
        from app.models.ml import ModelInfo as ModelInfoModel
        from app.models.network import NetworkFlow as NetworkFlowModel
        import sys

        if model_type not in self._models:
            raise ValueError(f"Model {model_type.value} not loaded")

        # DEBUG
        print(f"DEBUG predict_batch: model_type = {model_type}, type = {type(model_type)}, value = {model_type.value}", file=sys.stderr)
        sys.stderr.flush()

        # Get model info - use model_type enum directly for proper comparison
        # Note: SQLAlchemy with native_enum=False compares by enum member name, not value
        stmt = select(ModelInfoModel).where(ModelInfoModel.model_type == model_type)
        result = await session.execute(stmt)
        model_info = result.scalar_one_or_none()

        if not model_info:
            raise ValueError(f"Model {model_type.value} not found in database")

        results = []
        for flow in flows:
            pred_result = self.predict(model_type, flow)

            # Create detection result
            detection = DetectionResult(
                model_id=model_info.id,
                flow_id=None,  # Could be linked if flow_id provided
                timestamp=datetime.now(UTC),
                prediction=pred_result["prediction"],
                confidence=pred_result["confidence"],
                severity=pred_result["severity"],
                is_demo=False,
                features=pred_result["features"],
                flow_features=flow,
            )
            session.add(detection)
            results.append(detection)

        await session.commit()
        return results

    def get_available_models(self) -> List[ModelType]:
        """Get list of trained/available models."""
        return list(self._models.keys())


# Global ML service instance
ml_service = MLService()
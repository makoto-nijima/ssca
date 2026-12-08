import json
import os
from typing import Any, Dict, List, Tuple

import numpy as np
import mindspore as ms
from mindspore import Tensor, ops

from .models import (
    DocumentChecklistClassifier,
    LinearityAnomalyAutoencoder,
    TaxReadinessScorer,
)
from .train import WEIGHTS_DIR, train_all_models

MRV_CLASSES = [
    "coal_fuel_invoice",
    "lab_calorific_certificate",
    "cems_emission_log",
    "electricity_grid_bill",
    "production_output_sheet",
    "idxcarbon_offset_cert",
]

KEYWORD_SLOTS = [
    "batubara", "coal", "ton", "bbm",
    "calorific", "ncv", "gcv", "kalori",
    "cems", "emisi", "flue", "tco2e",
    "pln", "kwh", "listrik", "grid",
    "mwh", "produksi", "clinker", "apple-gatrik",
    "idxcarbon", "spe-grk", "ptbae", "offset",
]

CLASS_TO_CHECKLIST = {
    "coal_fuel_invoice": ["scope1_coal_tonnes"],
    "lab_calorific_certificate": ["lab_calorific_ncv_gj_t"],
    "cems_emission_log": ["cems_verified_tco2e"],
    "electricity_grid_bill": ["scope2_grid_mwh"],
    "production_output_sheet": ["power_output_mwh", "ptbae_pu_cap_tco2e"],
    "idxcarbon_offset_cert": ["idxcarbon_offset_tco2e"],
}

class MindSporeBrain:
    def __init__(self) -> None:
        ms.set_context(mode=ms.PYNATIVE_MODE, device_target="CPU")
        metrics_path = os.path.join(WEIGHTS_DIR, "training_metrics.json")
        if not os.path.exists(metrics_path):
            self.metrics = train_all_models()
        else:
            with open(metrics_path, "r", encoding="utf-8") as f:
                self.metrics = json.load(f)

        self.doc_net = DocumentChecklistClassifier(input_dim=24, num_classes=6)
        ms.load_param_into_net(self.doc_net, ms.load_checkpoint(os.path.join(WEIGHTS_DIR, "doc_classifier.ckpt")))
        self.doc_net.set_train(False)

        self.anom_net = LinearityAnomalyAutoencoder(input_dim=8)
        ms.load_param_into_net(self.anom_net, ms.load_checkpoint(os.path.join(WEIGHTS_DIR, "anomaly_detector.ckpt")))
        self.anom_net.set_train(False)

        self.ready_net = TaxReadinessScorer(input_dim=6)
        ms.load_param_into_net(self.ready_net, ms.load_checkpoint(os.path.join(WEIGHTS_DIR, "readiness_scorer.ckpt")))
        self.ready_net.set_train(False)

        self.p95_threshold = float(self.metrics.get("anomaly_detector", {}).get("p95_threshold", 0.02))

    def _featurize_doc(self, text: str, attrs: Dict[str, Any]) -> np.ndarray:
        low = text.lower()
        vec = np.array([min(1.0, low.count(kw) * 0.45) for kw in KEYWORD_SLOTS], dtype=np.float32)
        if attrs.get("scope1_coal_tonnes", 0) > 0:
            vec[0:4] = np.maximum(vec[0:4], 0.9)
        if attrs.get("lab_calorific_ncv_gj_t", 0) > 0:
            vec[4:8] = np.maximum(vec[4:8], 0.9)
        if attrs.get("cems_verified_tco2e", 0) > 0:
            vec[8:12] = np.maximum(vec[8:12], 0.9)
        if attrs.get("scope2_grid_mwh", 0) > 0:
            vec[12:16] = np.maximum(vec[12:16], 0.9)
        if attrs.get("power_output_mwh", 0) > 0 or attrs.get("ptbae_pu_cap_tco2e", 0) > 0:
            vec[16:20] = np.maximum(vec[16:20], 0.9)
        if attrs.get("idxcarbon_offset_tco2e", 0) > 0:
            vec[20:24] = np.maximum(vec[20:24], 0.9)
        return vec

    def classify_document(self, text: str, attrs: Dict[str, Any]) -> Tuple[str, float, List[str]]:
        vec = self._featurize_doc(text, attrs)
        logits = self.doc_net(Tensor(vec.reshape(1, -1)))
        probs = ops.softmax(logits, axis=1).asnumpy()[0]
        idx = int(np.argmax(probs))
        category = MRV_CLASSES[idx]
        confidence = float(probs[idx])
        matched = list(CLASS_TO_CHECKLIST.get(category, []))
        for field_key in [
            "scope1_coal_tonnes",
            "lab_calorific_ncv_gj_t",
            "cems_verified_tco2e",
            "scope2_grid_mwh",
            "power_output_mwh",
            "ptbae_pu_cap_tco2e",
            "idxcarbon_offset_tco2e",
        ]:
            if attrs.get(field_key, 0) > 0 and field_key not in matched:
                matched.append(field_key)
        return category, round(confidence, 4), matched

    def score_linearity_mse(self, ratio_vec: List[float]) -> Tuple[float, str]:
        arr = np.array(ratio_vec, dtype=np.float32).reshape(1, 8)
        recon = self.anom_net(Tensor(arr)).asnumpy()
        mse = float(np.mean((recon - arr) ** 2))
        if mse > self.p95_threshold * 2.5:
            return round(mse, 6), "critical"
        if mse > self.p95_threshold * 1.4:
            return round(mse, 6), "warning"
        return round(mse, 6), "normal"

    def compute_readiness_score(
        self,
        checklist_pct: float,
        linearity_score: float,
        cems_sync: float,
        offset_coverage: float,
        anomaly_penalty: float,
        human_verified: float,
    ) -> float:
        vec = np.array(
            [[checklist_pct, linearity_score, cems_sync, offset_coverage, anomaly_penalty, human_verified]],
            dtype=np.float32,
        )
        score = float(self.ready_net(Tensor(vec)).asnumpy()[0][0]) * 100.0
        return round(max(0.0, min(100.0, score)), 1)

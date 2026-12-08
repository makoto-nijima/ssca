import json
import os
import numpy as np
import mindspore as ms
from mindspore import Tensor, nn, ops

from .models import (
    DocumentChecklistClassifier,
    LinearityAnomalyAutoencoder,
    TaxReadinessScorer,
)

WEIGHTS_DIR = os.path.join(os.path.dirname(__file__), "weights")
os.makedirs(WEIGHTS_DIR, exist_ok=True)

def _train_doc_classifier(rng: np.random.Generator) -> dict:
    x_list, y_list = [], []
    for cls_idx in range(6):
        for _ in range(110):
            vec = rng.uniform(0.0, 0.14, size=24).astype(np.float32)
            base = cls_idx * 4
            vec[base : base + 4] = rng.uniform(0.65, 1.0, size=4)
            x_list.append(vec)
            y_list.append(cls_idx)

    X = Tensor(np.array(x_list, dtype=np.float32))
    Y = Tensor(np.array(y_list, dtype=np.int32))

    net = DocumentChecklistClassifier(input_dim=24, num_classes=6)
    loss_fn = nn.SoftmaxCrossEntropyWithLogits(sparse=True, reduction="mean")
    opt = nn.Adam(net.trainable_params(), learning_rate=0.01)

    def forward_fn(data, label):
        return loss_fn(net(data), label)

    grad_fn = ms.value_and_grad(forward_fn, None, opt.parameters)
    net.set_train(True)
    last_loss = 0.0
    for _ in range(120):
        loss, grads = grad_fn(X, Y)
        opt(grads)
        last_loss = float(loss.asnumpy())

    net.set_train(False)
    preds = np.argmax(net(X).asnumpy(), axis=1)
    acc = float(np.mean(preds == np.array(y_list)))
    ms.save_checkpoint(net, os.path.join(WEIGHTS_DIR, "doc_classifier.ckpt"))
    return {"accuracy": round(acc, 4), "final_loss": round(last_loss, 5)}

def _train_linearity_autoencoder(rng: np.random.Generator) -> dict:
    n = 600
    mwh_norm = rng.uniform(0.30, 0.85, size=n)
    ncv_norm = rng.normal(0.63, 0.04, size=n).clip(0.45, 0.85)
    coal_norm = (mwh_norm * rng.normal(0.95, 0.04, size=n)).clip(0.15, 0.95)
    cems_norm = (coal_norm * rng.normal(0.98, 0.04, size=n)).clip(0.15, 0.95)
    cap_ratio = rng.normal(0.92, 0.06, size=n).clip(0.65, 1.05)
    offset_ratio = rng.uniform(0.05, 0.45, size=n)
    tco2e_per_mwh = rng.normal(0.88, 0.05, size=n).clip(0.70, 1.02)
    coal_per_mwh = rng.normal(0.52, 0.03, size=n).clip(0.40, 0.62)

    X_np = np.stack(
        [coal_norm, ncv_norm, mwh_norm, cems_norm, cap_ratio, offset_ratio, tco2e_per_mwh, coal_per_mwh],
        axis=1,
    ).astype(np.float32)
    X = Tensor(X_np)

    net = LinearityAnomalyAutoencoder(input_dim=8)
    loss_fn = nn.MSELoss()
    opt = nn.Adam(net.trainable_params(), learning_rate=0.01)

    def forward_fn(data):
        return loss_fn(net(data), data)

    grad_fn = ms.value_and_grad(forward_fn, None, opt.parameters)
    net.set_train(True)
    last_loss = 0.0
    for _ in range(180):
        loss, grads = grad_fn(X)
        opt(grads)
        last_loss = float(loss.asnumpy())

    net.set_train(False)
    recon = net(X).asnumpy()
    mse_per_sample = np.mean((recon - X_np) ** 2, axis=1)
    p95 = float(np.percentile(mse_per_sample, 95))
    ms.save_checkpoint(net, os.path.join(WEIGHTS_DIR, "anomaly_detector.ckpt"))
    return {"final_mse": round(last_loss, 5), "p95_threshold": round(p95, 6)}

def _train_readiness_scorer(rng: np.random.Generator) -> dict:
    n = 600
    f = rng.uniform(0.0, 1.0, size=(n, 6)).astype(np.float32)
    target = (
        0.30 * f[:, 0]
        + 0.25 * f[:, 1]
        + 0.15 * f[:, 2]
        + 0.15 * f[:, 3]
        - 0.20 * f[:, 4]
        + 0.15 * f[:, 5]
    ).clip(0.05, 0.99).astype(np.float32).reshape(-1, 1)

    X = Tensor(f)
    Y = Tensor(target)

    net = TaxReadinessScorer(input_dim=6)
    loss_fn = nn.MSELoss()
    opt = nn.Adam(net.trainable_params(), learning_rate=0.01)

    def forward_fn(data, label):
        return loss_fn(net(data), label)

    grad_fn = ms.value_and_grad(forward_fn, None, opt.parameters)
    net.set_train(True)
    last_loss = 0.0
    for _ in range(150):
        loss, grads = grad_fn(X, Y)
        opt(grads)
        last_loss = float(loss.asnumpy())

    net.set_train(False)
    ms.save_checkpoint(net, os.path.join(WEIGHTS_DIR, "readiness_scorer.ckpt"))
    return {"final_mse": round(last_loss, 5)}

def train_all_models() -> dict:
    ms.set_context(mode=ms.PYNATIVE_MODE, device_target="CPU")
    rng = np.random.default_rng(2025)
    metrics = {
        "doc_classifier": _train_doc_classifier(rng),
        "anomaly_detector": _train_linearity_autoencoder(rng),
        "readiness_scorer": _train_readiness_scorer(rng),
    }
    with open(os.path.join(WEIGHTS_DIR, "training_metrics.json"), "w", encoding="utf-8") as f:
        json.dump(metrics, f, indent=2)
    return metrics

if __name__ == "__main__":
    print(json.dumps(train_all_models(), indent=2))

import mindspore as ms
from mindspore import nn

class DocumentChecklistClassifier(nn.Cell):
    def __init__(self, input_dim: int = 24, num_classes: int = 6):
        super().__init__()
        self.net = nn.SequentialCell(
            nn.Dense(input_dim, 64),
            nn.ReLU(),
            nn.Dropout(p=0.15),
            nn.Dense(64, 32),
            nn.ReLU(),
            nn.Dense(32, num_classes),
        )

    def construct(self, x):
        return self.net(x)

class LinearityAnomalyAutoencoder(nn.Cell):
    def __init__(self, input_dim: int = 8):
        super().__init__()
        self.encoder = nn.SequentialCell(
            nn.Dense(input_dim, 16),
            nn.ReLU(),
            nn.Dense(16, 4),
            nn.ReLU(),
        )
        self.decoder = nn.SequentialCell(
            nn.Dense(4, 16),
            nn.ReLU(),
            nn.Dense(16, input_dim),
        )

    def construct(self, x):
        return self.decoder(self.encoder(x))

class TaxReadinessScorer(nn.Cell):
    def __init__(self, input_dim: int = 6):
        super().__init__()
        self.net = nn.SequentialCell(
            nn.Dense(input_dim, 32),
            nn.ReLU(),
            nn.Dense(32, 16),
            nn.ReLU(),
            nn.Dense(16, 1),
            nn.Sigmoid(),
        )

    def construct(self, x):
        return self.net(x)

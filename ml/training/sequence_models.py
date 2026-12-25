"""
PyTorch LSTM & GRU sequence architectures for multi-horizon pollution forecasting.
Install optional dependency: pip install torch
"""
try:
    import torch
    import torch.nn as nn

    class SequenceForecaster(nn.Module):
        def __init__(self, input_dim: int, hidden_dim: int = 64, num_layers: int = 2, horizon: int = 24, cell: str = "lstm"):
            super().__init__()
            rnn_cls = nn.LSTM if cell.lower() == "lstm" else nn.GRU
            self.rnn = rnn_cls(input_dim, hidden_dim, num_layers=num_layers, batch_first=True, dropout=0.2)
            self.head = nn.Sequential(
                nn.Linear(hidden_dim, hidden_dim // 2),
                nn.ReLU(),
                nn.Linear(hidden_dim // 2, horizon),
            )

        def forward(self, x):
            out, _ = self.rnn(x)
            return self.head(out[:, -1, :])

except ImportError:
    SequenceForecaster = None  # Install PyTorch to train sequence models

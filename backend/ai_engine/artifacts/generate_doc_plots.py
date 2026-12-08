"""Generate clean publication-grade matplotlib charts for SSCA documentation."""
import numpy as np
import matplotlib.pyplot as plt

plt.rcParams.update({
    "figure.facecolor": "#FFFFFF",
    "axes.facecolor": "#FFFFFF",
    "axes.edgecolor": "#1F2937",
    "axes.linewidth": 0.9,
    "font.family": "sans-serif",
    "font.sans-serif": ["DejaVu Sans", "Arial"],
    "font.size": 9.5,
    "text.color": "#111827",
    "axes.labelcolor": "#1F2937",
    "xtick.color": "#1F2937",
    "ytick.color": "#1F2937",
})

NAVY = "#1E3A5F"
TEAL = "#0F766E"
AMBER = "#D97706"
CRIMSON = "#DC2626"
SLATE = "#64748B"

def style_axes(ax):
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    ax.grid(axis="y", linestyle=":", linewidth=0.65, color="#D1D5DB")
    ax.set_axisbelow(True)

def generate_ai_plot():
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(10.6, 4.1), dpi=220)
    fig.patch.set_facecolor("#FFFFFF")

    x = np.linspace(0.0005, 0.042, 400)
    mu, sigma = np.log(0.00535), 0.52
    y = (1 / (x * sigma * np.sqrt(2 * np.pi))) * np.exp(-((np.log(x) - mu) ** 2) / (2 * sigma ** 2))
    y = y / y.max()

    p95 = 0.01151
    warn_th = 1.4 * p95
    crit_th = 2.5 * p95

    ax1.plot(x, y, color=NAVY, linewidth=2.0)
    ax1.fill_between(x, 0, y, where=(x < warn_th), color=TEAL, alpha=0.14)
    ax1.fill_between(x, 0, y, where=(x >= warn_th) & (x < crit_th), color=AMBER, alpha=0.25)
    ax1.fill_between(x, 0, y, where=(x >= crit_th), color=CRIMSON, alpha=0.25)

    ax1.axvline(warn_th, color=AMBER, linestyle="--", linewidth=1.3)
    ax1.axvline(crit_th, color=CRIMSON, linestyle="-", linewidth=1.4)
    ax1.text(warn_th + 0.0008, 0.84, "1.4x p95\nWarning", fontsize=8.5, fontweight="bold", color=AMBER)
    ax1.text(crit_th + 0.0008, 0.84, "2.5x p95\nCritical", fontsize=8.5, fontweight="bold", color=CRIMSON)

    ax1.scatter([0.0049], [0.95], s=48, facecolors="#FFFFFF", edgecolors=TEAL, linewidths=1.8, zorder=5)
    ax1.scatter([0.034], [0.04], s=52, facecolors=CRIMSON, edgecolors="#FFFFFF", linewidths=1.2, zorder=5)
    ax1.annotate("FY30\nBaseline", xy=(0.0049, 0.95), xytext=(0.0082, 0.92), fontsize=8.3, color=TEAL, fontweight="bold")
    ax1.annotate("FY31 +8.9% Drift", xy=(0.034, 0.06), xytext=(0.0292, 0.29), fontsize=8.3, fontweight="bold", color=CRIMSON,
                 arrowprops=dict(arrowstyle="->", color=CRIMSON, lw=1.1))

    ax1.set_title("MindSpore Autoencoder Error Thresholds", fontsize=10.5, fontweight="bold", pad=10)
    ax1.set_xlabel("Reconstruction Error (MSE)")
    ax1.set_ylabel("Normalized Density")
    ax1.set_ylim(0, 1.12)
    style_axes(ax1)

    modes = ["Naive Cloud\nLLM", "SSCA +\nMCP Slice", "SSCA Local\nCPU Only"]
    tokens = [18400, 2450, 0]
    colors = [SLATE, NAVY, TEAL]
    bars = ax2.bar(modes, tokens, width=0.48, color=colors, edgecolor="#1F2937", linewidth=0.9)

    labels = ["18,400", "2,450\n(-86.7%)", "0\n(100% private)"]
    label_colors = [SLATE, NAVY, TEAL]
    for b, lbl, col in zip(bars, labels, label_colors):
        ax2.text(b.get_x() + b.get_width() / 2, b.get_height() + 550, lbl, ha="center", va="bottom",
                 fontsize=8.8, fontweight="bold", color=col)

    ax2.set_title("Cloud Context Tokens per Multi-File Audit", fontsize=10.5, fontweight="bold", pad=10)
    ax2.set_ylabel("Tokens Sent to External LLM")
    ax2.set_ylim(0, 22500)
    style_axes(ax2)

    plt.tight_layout(pad=2.0)
    plt.savefig("d:/ssca/docs/images/plot-token-benchmark.png", dpi=220, facecolor="#FFFFFF")
    plt.close()

def generate_carbon_plot():
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(10.6, 4.1), dpi=220)
    fig.patch.set_facecolor("#FFFFFF")

    periods = ["FY 2030\n(Pass)", "FY 2031\n(Fail)"]
    emissions = [38420, 43650]
    bars = ax1.bar(periods, emissions, width=0.42, color=[TEAL, CRIMSON], edgecolor="#1F2937", linewidth=0.9)

    ax1.axhline(39500, color=NAVY, linestyle="--", linewidth=1.4)
    ax1.text(0.48, 40650, "Cap: 39,500 t", ha="center", fontsize=8.5, fontweight="bold", color=NAVY,
             bbox=dict(facecolor="#FFFFFF", edgecolor="none", pad=1.5))

    ax1.text(bars[0].get_x() + bars[0].get_width() / 2, 34200, "38,420 t", ha="center", va="center",
             fontsize=9.2, fontweight="bold", color="#FFFFFF")
    ax1.text(bars[1].get_x() + bars[1].get_width() / 2, 43650 + 1100, "43,650 t", ha="center", va="bottom",
             fontsize=9.2, fontweight="bold", color=CRIMSON)

    ax1.set_title("Scope 1 & 2 Emissions vs. Emission Cap", fontsize=10.5, fontweight="bold", pad=10)
    ax1.set_ylabel("Emissions (tCO2e)")
    ax1.set_ylim(0, 52000)
    style_axes(ax1)

    options = ["Direct Carbon Tax\n(Rp 30,000/t)", "IDXCarbon SPE-GRK\n(Rp 24,500/t)"]
    costs = [64.5, 52.7]
    bars2 = ax2.bar(options, costs, width=0.42, color=[AMBER, TEAL], edgecolor="#1F2937", linewidth=0.9)

    for b, val, col in zip(bars2, costs, [AMBER, TEAL]):
        ax2.text(b.get_x() + b.get_width() / 2, val + 1.5, f"Rp {val:.1f}M", ha="center", va="bottom",
                 fontsize=9.2, fontweight="bold", color=col)

    ax2.annotate("Save Rp 11.8M\n(8-Yr NPV: Rp 54.2M)", xy=(0.79, 53.0), xytext=(0.45, 72.5),
                 ha="center", fontsize=8.6, fontweight="bold", color=TEAL,
                 arrowprops=dict(arrowstyle="->", color=TEAL, lw=1.2))

    ax2.set_title("FY 2031 Settlement Cost (2,150 t Uncovered)", fontsize=10.5, fontweight="bold", pad=10)
    ax2.set_ylabel("Cash Outlay (IDR Millions)")
    ax2.set_ylim(0, 82)
    style_axes(ax2)

    plt.tight_layout(pad=2.0)
    plt.savefig("d:/ssca/docs/images/plot-emissions-cap.png", dpi=220, facecolor="#FFFFFF")
    plt.close()

if __name__ == "__main__":
    generate_ai_plot()
    generate_carbon_plot()
    print("Generated publication color matplotlib plots cleanly.")

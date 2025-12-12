#!/usr/bin/env python3
# ultratrader_tui.py
# BASIT ULTRATRADER TERMINAL UI (ÇALIŞAN)

from rich.console import Console
from rich.layout import Layout
from rich.panel import Panel
from rich.table import Table
from rich.live import Live
from rich.align import Align
import time

console = Console()

def make_sidebar(selected="dashboard"):
    menu_items = [
        ("dashboard", "📊 Dashboard"),
        ("trades", "💹 Trades"),
        ("logs", "📜 Logs"),
        ("status", "⚙️ Bot Status"),
        ("quit", "❌ Exit")
    ]
    text = ""
    for key, label in menu_items:
        if key == selected:
            text += f"[bold green]> {label}[/bold green]\n"
        else:
            text += f"  {label}\n"
    return Panel(text, title="UltraTrader", border_style="yellow")

def view_dashboard():
    return Panel(
        """[bold cyan]Dashboard[/bold cyan]

Equity: $10,523.22 (+4.2%)
Win Rate: 61%
Open Positions: 2

Grafikler sonra buraya gelecek...""",
        title="📊 Strategy Overview",
        border_style="cyan"
    )

def view_trades():
    table = Table(title="Executed Trades", border_style="green")
    table.add_column("Time")
    table.add_column("Pair")
    table.add_column("Side")
    table.add_column("PnL")

    table.add_row("12:01", "BTCUSDT", "LONG", "+23.1$")
    table.add_row("12:11", "ETHUSDT", "SHORT", "-12.4$")
    table.add_row("12:34", "SOLUSDT", "LONG", "+5.7$")

    return table

def view_logs():
    logs = """[yellow]12:01[/yellow] Opened LONG BTCUSDT
[yellow]12:10[/yellow] Closed LONG BTCUSDT (+23.1$)
[yellow]12:20[/yellow] Error: API rate limit...
[yellow]12:30[/yellow] Restarting bot..."""

    return Panel(logs, title="📜 Logs", border_style="magenta")

def view_status():
    status = """Bot: [green]Running[/green]
Active Threads: 4
API Status: OK
Last Heartbeat: 2s ago
"""

    return Panel(status, title="⚙️ Bot Status", border_style="blue")

def render(selected):
    layout = Layout()
    layout.split_row(
        Layout(name="sidebar", size=24),
        Layout(name="content")
    )

    layout["sidebar"].update(make_sidebar(selected))

    if selected == "dashboard":
        layout["content"].update(view_dashboard())
    elif selected == "trades":
        layout["content"].update(view_trades())
    elif selected == "logs":
        layout["content"].update(view_logs())
    elif selected == "status":
        layout["content"].update(view_status())
    elif selected == "quit":
        console.clear()
        console.print("[bold red]Exiting UltraTrader...[/bold red]")
        exit()

    return layout

def main():
    selected = "dashboard"

    with Live(render(selected), refresh_per_second=10, screen=True):
        while True:
            key = console.input("[bold yellow]Select:[/bold yellow] ")

            if key == "1" or key.lower() == "d":
                selected = "dashboard"
            elif key == "2" or key.lower() == "t":
                selected = "trades"
            elif key == "3" or key.lower() == "l":
                selected = "logs"
            elif key == "4" or key.lower() == "s":
                selected = "status"
            elif key == "q":
                selected = "quit"

            console.clear()
            with Live(render(selected), refresh_per_second=20, screen=True):
                time.sleep(0.1)

if __name__ == "__main__":
    main()


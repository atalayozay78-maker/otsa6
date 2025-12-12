import os
from engine.strategies.auto_generator import generate_strategy_files
from engine.strategies.pinescripts.generator import generate_pine_script
from engine.strategies.zipper import create_strategy_zip

# PRO Exporter
from engine.strategies.generator.tv_exporter_pro import export_pro_pine, logic_block


def build_unified_strategy_package(results):
    """
    results → optimizer.py top_results listesi

    Bu fonksiyon artık 3 şeyi birden üretir:
      1) Python AutoStrategy_X.py
      2) Normal Pine AutoStrategy_X.pine
      3) PRO Pine AutoStrategy_PRO_X.pine
      4) Hepsini tek ZIP dosyasına koyar
    """

    # En iyi 5 skora göre sıralama
    top5 = sorted(results, key=lambda x: x["score"], reverse=True)[:5]

    strategies = []
    all_files = []

    for i, r in enumerate(top5):
        name = f"AutoStrategy_{i+1}"
        params = r["params"]

        # --------------------------------------
        # 1) Python AutoStrategy üret
        # --------------------------------------
        py_generated = generate_strategy_files([r])
        py_file = py_generated[0]

        # --------------------------------------
        # 2) Normal Pine strategy üret
        # --------------------------------------
        pine_file_normal = generate_pine_script(name, params)

        # --------------------------------------
        # 3) PRO Pine Strategy (BEAST uyumlu)
        # --------------------------------------
        pro_name = f"AutoStrategy_PRO_{i+1}"
        pine_file_pro = export_pro_pine(pro_name, params, logic_block)

        # Listeye ekle
        strategies.append({
            "name": name,
            "params": params,
            "python": py_file,
            "pine_normal": pine_file_normal,
            "pine_pro": pine_file_pro,
        })

        all_files.append(py_file)
        all_files.append(pine_file_normal)
        all_files.append(pine_file_pro)

    # ZIP oluştur
    zip_path = create_strategy_zip(all_files)

    return {
        "strategies": strategies,
        "zip": zip_path
    }

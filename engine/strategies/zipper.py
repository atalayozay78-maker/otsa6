import os
import zipfile

def create_strategy_zip(files, zip_name="strategy_package.zip"):
    """
    files = [
        "engine/strategies/generated/AutoStrategy_1.py",
        "engine/strategies/pinescripts/AutoStrategy_1.pine",
        ...
    ]
    """
    zip_path = os.path.join("engine/strategies", zip_name)

    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as z:
        for f in files:
            if os.path.exists(f):
                z.write(f, arcname=os.path.basename(f))

    return zip_path

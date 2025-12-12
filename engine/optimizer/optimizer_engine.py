import subprocess
import json
import sys
import os

# optimizer.py dosyasının yolunu otomatik bul
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
OPTIMIZER_SCRIPT = os.path.join(BASE_DIR, "optimizer.py")

def run_optimizer_engine(body: dict):
    """
    Next.js backend'den gelen JSON body'yi Python optimizer.py'ye iletir
    ve stdout üzerinden çıkan JSON sonucu geri döndürür.
    """

    try:
        # Python sürecini başlat
        process = subprocess.Popen(
            ["python3", OPTIMIZER_SCRIPT],
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True
        )

        # JSON body Python optimizer.py'ye yaz
        json_input = json.dumps(body)
        stdout, stderr = process.communicate(json_input)

        # Hata varsa
        if stderr:
            print("Optimizer stderr:", stderr, file=sys.stderr)

        # Çıktıyı JSON olarak çöz
        output = json.loads(stdout)

        return {
            "success": True,
            "data": output
        }

    except Exception as e:
        return {
            "success": False,
            "error": str(e)
        }

"""Builds your space suit in Blender and writes it down for the web page.

    pip install bpy numpy scipy scikit-image pillow      Blender without its window, and four helpers
    python make.py                                       writes ../data/suit.pet

What happens: the cloth is sewn longer than the body in it, then the body shrinks to its real size and the cloth falls into folds
by itself (cloth.py). The backpack, the oxygen on top of it and the pockets get covers whose seams stay where they are, while the
cloth between them swells a little (cover.py). Everything that is not cloth is a formula (hard.py). At the end every piece gets
fewer points and keeps the look of its folds (export.py). Each step is a program of its own, and leaves its work in ../out/suit."""
import os
import subprocess
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
T = time.time()
for step in [
    "cloth.py 11 cloth 30 0.15",
    "cover.py pack",
    "cover.py tank",
    "cover.py pocketL",
    "cover.py pocketR",
    f"export.py {sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '../data/suit.pet')}",
]:
    print(f"{time.time() - T:6.1f} s  {step}", flush=True)
    file, *more = step.split(" ")
    subprocess.run([sys.executable, os.path.join(HERE, file), *more], check=True, stdout=subprocess.DEVNULL)
print(f"{time.time() - T:6.1f} s  done")

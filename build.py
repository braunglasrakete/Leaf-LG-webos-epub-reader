#!/usr/bin/env python3
# Leaf TV Reader v0.3.0
from pathlib import Path
import subprocess
root=Path(__file__).resolve().parent
subprocess.run(['ares-config','--profile','tv'],check=True)
subprocess.run(['ares-package','--no-minify','-o',str(root),str(root/'app'),str(root/'service')],check=True)

# Re-run release after correcting the browser test harness.

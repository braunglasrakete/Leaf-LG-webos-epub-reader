#!/usr/bin/env python3
from pathlib import Path
import subprocess
root=Path(__file__).resolve().parent
subprocess.run(['ares-config','--profile','tv'],check=True)
subprocess.run(['ares-package','--no-minify','-o',str(root),str(root/'app'),str(root/'service')],check=True)

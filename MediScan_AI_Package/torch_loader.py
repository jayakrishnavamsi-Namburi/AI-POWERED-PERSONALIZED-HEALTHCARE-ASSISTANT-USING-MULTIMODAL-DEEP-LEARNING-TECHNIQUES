"""
Universal PyTorch initializer and loader for cross-platform compatibility.
"""
import os
import sys
import ctypes

def init_torch():
    # Only Windows might need DLL preloading if c10.dll has path issues
    if sys.platform == "win32":
        # Check standard site-packages and local AppData
        possible_paths = [
            os.path.join(os.path.dirname(sys.executable), "Lib", "site-packages", "torch", "lib"),
            r"C:\Users\aradh\AppData\Roaming\Python\Python312\site-packages\torch\lib",
        ]
        
        # Add dynamic python site-packages path
        for p in sys.path:
            candidate = os.path.join(p, "torch", "lib")
            if os.path.isdir(candidate):
                possible_paths.insert(0, candidate)
                
        for torch_lib in possible_paths:
            if os.path.exists(torch_lib):
                try:
                    os.add_dll_directory(torch_lib)
                    os.environ['PATH'] = torch_lib + ';' + os.environ.get('PATH', '')
                except Exception:
                    pass
                dll_order = [
                    'libiomp5md.dll',
                    'c10.dll',
                    'torch_cpu.dll',
                    'torch_global_deps.dll',
                    'torch.dll',
                    'torch_python.dll'
                ]
                for dll in dll_order:
                    dll_p = os.path.join(torch_lib, dll)
                    if os.path.exists(dll_p):
                        try:
                            ctypes.CDLL(dll_p)
                        except Exception:
                            pass
                break

init_torch()

import torch
import torchvision


#!/usr/bin/env python3
"""Retired 1.62.5 synthesis builder. Use harrison_recordings.py instead."""
import runpy
from pathlib import Path
runpy.run_path(str(Path(__file__).with_name('harrison_recordings.py')),run_name='__main__')

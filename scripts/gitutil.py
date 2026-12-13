# -*- coding: utf-8 -*-
"""Resolve a working `git` executable for subprocess calls.

On this Windows workstation the PATH starts with a Git build under
C:\\Program Files\\WindowsApps (Hermes' bundled tool payload). Git Bash and
cmd.exe can run that binary, but Python's CreateProcess rejects it with
WinError 5 "Access is denied". This helper tries the environment override,
then any Git outside WindowsApps, then the standard Git for Windows install,
and finally the ordinary `git` name. On Linux/macOS the first candidate is
the normal PATH git and behaviour is unchanged.
"""
import os
import shutil
import subprocess


def _candidates():
    override = os.environ.get('GIT_BIN')
    if override:
        yield override

    seen = set()

    def add(path):
        if not path:
            return
        key = os.path.normcase(os.path.abspath(path))
        if key in seen:
            return
        seen.add(key)
        yield path

    # Prefer a Git that is not inside WindowsApps (execution is blocked there).
    for name in ('git.exe', 'git'):
        path = shutil.which(name)
        if path and 'windowsapps' not in path.lower():
            yield from add(path)

    for folder in os.environ.get('PATH', '').split(os.pathsep):
        if not folder:
            continue
        for name in ('git.exe', 'git'):
            path = os.path.join(folder, name)
            if os.path.isfile(path) and 'windowsapps' not in path.lower():
                yield from add(path)

    # Standard Git for Windows installs.
    for path in (
        r'C:\Program Files\Git\cmd\git.exe',
        r'C:\Program Files\Git\bin\git.exe',
        r'C:\Program Files (x86)\Git\cmd\git.exe',
        r'C:\Program Files (x86)\Git\bin\git.exe',
    ):
        yield from add(path)

    yield 'git'


def git(*args, **kwargs):
    """Run git with the first executable that can actually be spawned."""
    last_error = None
    for exe in _candidates():
        try:
            return subprocess.run([exe, *args], **kwargs)
        except PermissionError as exc:
            last_error = exc
            continue
        except FileNotFoundError:
            last_error = None
            continue
    if last_error is not None:
        raise last_error
    raise RuntimeError('no working git executable found')


__all__ = ['git']
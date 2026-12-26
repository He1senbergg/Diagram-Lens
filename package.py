"""Package runtime files and license notices, with no machine-specific archive metadata."""
import hashlib
import io
from pathlib import Path
import sys
import zipfile

ROOT = Path(__file__).resolve().parent / 'extension'


def package():
    archive = io.BytesIO()
    with zipfile.ZipFile(archive, 'w') as bundle:
        for src in (ROOT / 'manifest.json', ROOT / 'lens.js', ROOT.parent / 'LICENSE', ROOT.parent / 'LICENSE.zh-CN.md'):
            entry = zipfile.ZipInfo(src.name)
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            bundle.writestr(entry, src.read_bytes().replace(b'\r\n', b'\n'), zipfile.ZIP_DEFLATED)
    return 'Diagram-Lens.zip', archive.getvalue()


if __name__ == '__main__':
    name, data = package()
    dest = Path(sys.argv[1]) / name
    with dest.open('xb') as f:
        f.write(data)
    print(hashlib.sha256(data).hexdigest(), name)

"""Build and test the release ZIP. No account or network access is needed."""
import json
import re
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZIP_DEFLATED

from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'
PREFIX = 'PiRaiders_v2_package/'


def main():
    version = re.search(r"^var APP_VERSION = '(\d+\.\d+\.\d+)';", (ROOT / 'gas/Code.gs').read_text(encoding='utf-8'), re.M).group(1)
    name = f'PiRaiders_v2_package_{version}.zip'
    app_files = {f.name for f in (ROOT / 'gas').glob('*.gs')}
    app_files.update(['Index.html', 'SeasonReview.html', 'appsscript.json', 'Core.gs', 'Schema.gs'])
    with TemporaryDirectory(dir=DIST) as folder:
        workbook = Path(folder) / 'PiRaiders_v2.xlsx'
        subprocess.run([sys.executable, '-I', 'tools/build_workbook.py', workbook],
                       cwd=ROOT, check=True, stdout=subprocess.DEVNULL)
        target = Path(folder) / name
        with ZipFile(target, 'w', ZIP_DEFLATED) as archive:
            for name in sorted(app_files):
                archive.write(DIST / 'gas' / name, PREFIX + 'apps-script/' + name)
            for name in ['Code.gs', 'appsscript.json']:
                archive.write(DIST / 'starter' / name, PREFIX + 'starter/' + name)
            archive.write(workbook, PREFIX + workbook.name)
            archive.write(ROOT / 'DEPLOYMENT.md', PREFIX + 'START_HERE.md')
            archive.write(ROOT / 'docs/CHANGELOG.md', PREFIX + 'CHANGELOG.md')
        with ZipFile(target) as archive:
            if archive.testzip():
                raise ValueError('Corrupt package')
            book = load_workbook(archive.open(PREFIX + workbook.name), read_only=True)
            try:
                for table in json.loads((ROOT / 'schema.json').read_text(encoding='utf-8'))['tables']:
                    rows = book[table['name']].values
                    if list(next(rows)) != [c['name'] for c in table['columns']]:
                        raise ValueError('Workbook header mismatch')
                    if any(v is not None for row in rows for v in row):
                        raise ValueError('Expected a blank sheet in ' + table['name'])
            finally:
                book.close()
            scripts = {p: archive.read(p).decode('utf-8') for p in archive.namelist()
                       if '/apps-script/' in p or '/starter/' in p}
            subprocess.run(['node', 'tools/package-check.cjs'], cwd=ROOT,
                           input=json.dumps(scripts).encode(), check=True)
        target.replace(DIST / target.name)
    print('Verified dist/' + target.name)


if __name__ == '__main__':
    main()

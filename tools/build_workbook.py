"""Build a blank reference workbook from the public schema alone."""
from pathlib import Path
import json, sys
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.utils import get_column_letter
from openpyxl.comments import Comment

root = Path(__file__).resolve().parents[1]
schema = json.loads((root / 'schema.json').read_text(encoding='utf-8'))
if len(sys.argv) != 2:
    sys.exit('usage: python3 -I tools/build_workbook.py out.xlsx')
out = sys.argv[1]


HEAD_FILL = PatternFill('solid', fgColor='23272E')
HEAD_FONT = Font(name='Arial', bold=True, color='FFFFFF', size=10)
BODY_FONT = Font(name='Arial', size=10)
TITLE_FONT = Font(name='Arial', bold=True, size=16, color='15171A')
FORMATS = {'date': 'yyyy-mm-dd', 'datetime': 'yyyy-mm-dd h:mm AM/PM', 'time': 'h:mm AM/PM', 'int': '0', 'number': '0.##', 'text': '@', 'json': '@', 'enum': '@'}
WIDTH = {'date': 12, 'datetime': 19, 'time': 10, 'bool': 9, 'int': 9, 'number': 10, 'json': 40}


wb = Workbook()
readme = wb.active
readme.title = 'README'
lines = [
    ('PiRaiders Scheduler · workbook layout v' + schema['schemaVersion'], TITLE_FONT),
    ('Empty workbook for offline testing. Keep this workbook separate from live student records.', BODY_FONT),
    ('', BODY_FONT),
    ('Rules that keep it healthy', Font(name='Arial', bold=True, size=12)),
    ('• Row 1 of every tab holds the column names. Don\'t rename them. Adding your own extra columns to the right is fine; the app keeps them.', BODY_FONT),
    ('• No formulas inside the tables. Grades, work times, broadcast windows, status and hours are calculated by the app (rules live in Event Types).', BODY_FONT),
    ('• Keys (PI0001, EV0001, SH0001, AS0001…) are permanent. Never reuse or renumber them.', BODY_FONT),
    ('• Every year-specific row carries its School Year, so past seasons stay here and can be viewed (read-only) from the app.', BODY_FONT),
    ('• Removed assignments stay as Status = Removed for history. The Change Log tab records every save the app makes.', BODY_FONT),
    ('• Phone and personal email never leave the Sheet. The district student ID shows in the app only as "on file"; field trip files are built on the server.', BODY_FONT),
    ('', BODY_FONT),
    ('Tabs', Font(name='Arial', bold=True, size=12)),
]
for t in schema['tables']:
    lines.append(('• ' + t['name'] + ' — ' + t.get('doc', ''), BODY_FONT))
for i, (text, font) in enumerate(lines, start=1):
    c = readme.cell(row=i, column=1, value=text)
    c.font = font
    c.alignment = Alignment(wrap_text=True, vertical='top')
readme.column_dimensions['A'].width = 140
readme.sheet_view.showGridLines = False

for t in schema['tables']:
    ws = wb.create_sheet(t['name'])
    cols = t['columns']
    for j, c in enumerate(cols, start=1):
        cell = ws.cell(row=1, column=j, value=c['name'])
        cell.fill, cell.font = HEAD_FILL, HEAD_FONT
        cell.alignment = Alignment(vertical='center', wrap_text=True)
        w = WIDTH.get(c['type'], max(12, min(34, len(c['name']) + 4)))
        if c['name'] in ('Event Name', 'Shift Label', 'Question Title', 'Summary', 'Notes', 'Description', 'Task', 'Broadcast Description', 'Edit URL', 'Responder URL', 'Archive URL', 'Street Address', 'Campus Name', 'Value'):
            w = 34
        ws.column_dimensions[get_column_letter(j)].width = w
    ws.cell(row=1, column=1).comment = Comment(t.get('doc', ''), 'PiRaiders')
    ws.freeze_panes = 'A2'
    ws.row_dimensions[1].height = 30
    last = 200
    for j, c in enumerate(cols, start=1):
        col = get_column_letter(j)
        rng = f'{col}2:{col}{last}'
        opts = None
        if c['type'] == 'bool':
            opts = ['TRUE', 'FALSE']
        elif c.get('options'):
            opts = [o for o in c['options'] if o]
        if opts:
            dv = DataValidation(type='list', formula1='"' + ','.join(opts) + '"', allow_blank=True, showErrorMessage=False)
            dv.add(rng)
            ws.add_data_validation(dv)
        if c['type'] in FORMATS:
            for rr in range(2, 61):
                ws.cell(row=rr, column=j).number_format = FORMATS[c['type']]
    ws.sheet_properties.tabColor = {'Settings': '575D67', 'School Years': '575D67', 'Change Log': 'AEB3BA', 'Lists': 'AEB3BA'}.get(t['name'], '1D3B6F' if t.get('year') else 'C8312B')

wb.save(out)
print('wrote', out, [ws.title for ws in wb.worksheets])

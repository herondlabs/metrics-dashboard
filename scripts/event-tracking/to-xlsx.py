#!/usr/bin/env python3
"""Write event-tracking.xlsx (Desktop + Mobile sheets) from catalog.json.

Reads scripts/event-tracking/catalog.json (produced by build.mjs) and writes a real .xlsx via
zipfile + OOXML. Normally run via `npm run build:event-catalog` which does build.mjs first.
Standalone: python3 scripts/event-tracking/to-xlsx.py
"""
import os, json, html, zipfile

HERE = os.path.dirname(__file__)
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
DATA = json.load(open(os.path.join(HERE, 'catalog.json'), encoding='utf-8'))
OUT = os.path.join(ROOT, 'event-tracking.xlsx')

COLS = DATA['columns']
VOL = COLS.index('Vol (90d)')  # numeric column

def to_cells(rows):
    out = []
    for i, r in enumerate(rows, start=1):
        out.append([i, '', '', '', r['category'], r['event'], r['behavior'],
                    r['params'], r['successFail'], r['trigger'], r['vol'], r['lastSeen'], r['both']])
    return out

def colref(i):
    s = ''; i += 1
    while i:
        i, m = divmod(i - 1, 26); s = chr(65 + m) + s
    return s

def cell(row, col, val):
    ref = f'{colref(col)}{row}'
    style = ' s="1"' if row == 1 else ''
    if isinstance(val, (int, float)) and not isinstance(val, bool):
        return f'<c r="{ref}"{style}><v>{val}</v></c>'
    t = html.escape(str(val))
    return f'<c r="{ref}"{style} t="inlineStr"><is><t xml:space="preserve">{t}</t></is></c>'

def sheet_xml(headers, rows):
    out = ['<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
           '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">',
           '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>',
           '<sheetData>']
    out.append('<row r="1">' + ''.join(cell(1, c, h) for c, h in enumerate(headers)) + '</row>')
    for ri, row in enumerate(rows, start=2):
        out.append(f'<row r="{ri}">' + ''.join(cell(ri, c, v) for c, v in enumerate(row)) + '</row>')
    out.append('</sheetData></worksheet>')
    return ''.join(out)

CT = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
      '<Default Extension="xml" ContentType="application/xml"/>'
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
      '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
      '<Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>')
RELS = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>')
WB = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
      '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
      '<sheets><sheet name="Desktop" sheetId="1" r:id="rId1"/><sheet name="Mobile" sheetId="2" r:id="rId2"/></sheets></workbook>')
WB_RELS = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
           '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
           '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>'
           '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/>'
           '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>')
STYLES = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
          '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
          '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts>'
          '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>'
          '<fill><patternFill patternType="solid"><fgColor rgb="FF3373F6"/></patternFill></fill></fills>'
          '<borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs>'
          '<cellXfs count="2"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/></cellXfs></styleSheet>')

with zipfile.ZipFile(OUT, 'w', zipfile.ZIP_DEFLATED) as z:
    z.writestr('[Content_Types].xml', CT)
    z.writestr('_rels/.rels', RELS)
    z.writestr('xl/workbook.xml', WB)
    z.writestr('xl/_rels/workbook.xml.rels', WB_RELS)
    z.writestr('xl/styles.xml', STYLES)
    z.writestr('xl/worksheets/sheet1.xml', sheet_xml(COLS, to_cells(DATA['desktop'])))
    z.writestr('xl/worksheets/sheet2.xml', sheet_xml(COLS, to_cells(DATA['mobile'])))

print(f"wrote {os.path.relpath(OUT, ROOT)}  —  Desktop {len(DATA['desktop'])} rows, Mobile {len(DATA['mobile'])} rows, data through {DATA['through']}")

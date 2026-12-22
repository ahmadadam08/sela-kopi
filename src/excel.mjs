import { strToU8, zipSync } from 'three/addons/libs/fflate.module.js'
export function excel(rows, date) {
  const ns = 'http://schemas.openxmlformats.org/'
  const doc = ns + 'officeDocument/2006/relationships'
  const book = ns + 'spreadsheetml/2006/main'
  const rel = (type, target) =>
    strToU8(
      `<Relationships xmlns="${ns}package/2006/relationships"><Relationship Id="rId1" Type="${doc}/${type}" Target="${target}"/></Relationships>`,
    )
  const sheet = rows
    .map(
      (row) =>
        '<row>' +
        row
          .map((v) =>
            typeof v === 'number'
              ? '<c><v>' + v + '</v></c>'
              : '<c t="inlineStr"><is><t>' +
                String(v).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;') +
                '</t></is></c>',
          )
          .join('') +
        '</row>',
    )
    .join('')
  const zip = zipSync({
    '[Content_Types].xml': strToU8(
      `<Types xmlns="${ns}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`,
    ),
    '_rels/.rels': rel('officeDocument', 'xl/workbook.xml'),
    'xl/_rels/workbook.xml.rels': rel('worksheet', 'worksheets/sheet1.xml'),
    'xl/workbook.xml': strToU8(
      `<workbook xmlns="${book}" xmlns:r="${doc}"><sheets><sheet name="Penjualan" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    ),
    'xl/worksheets/sheet1.xml': strToU8(
      `<worksheet xmlns="${book}"><cols><col min="1" max="6" width="23" customWidth="1"/></cols><sheetData>${sheet}</sheetData></worksheet>`,
    ),
  })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(
    new Blob([zip], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
  )
  a.download = 'Sela-Kopi-' + date + '.xlsx'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

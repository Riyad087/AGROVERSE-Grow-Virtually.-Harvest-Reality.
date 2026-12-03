import { useId } from 'react'

// Semantic responsive table adhering to modern-web-guidance (responsive-table)
export default function ResponsiveTable({ caption, columns, rows, emptyMessage = 'No records found.' }) {
  const captionId = useId()

  if (!rows?.length) {
    return (
      <div className="rounded-xl border border-dashed border-stone-300 bg-white p-8 text-center text-stone-500">
        {emptyMessage}
      </div>
    )
  }

  return (
    <div tabIndex={0} role="region" aria-labelledby={captionId} className="table-wrapper">
      <table className="agro-table">
        <caption id={captionId} className="sr-only">
          {caption}
        </caption>
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key} scope="col">
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => (
            <tr key={row.id || idx} className="hover:bg-forest-50/40 transition-colors">
              {columns.map((col, colIdx) => {
                const content = col.render ? col.render(row) : row[col.key]
                if (colIdx === 0) {
                  return (
                    <th key={col.key} scope="row">
                      {content}
                    </th>
                  )
                }
                return (
                  <td key={col.key} data-label={col.label}>
                    {content}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

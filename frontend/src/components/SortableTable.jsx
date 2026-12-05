import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';

export function SortableTable({
  columns,
  data,
  sortBy,
  sortOrder,
  onSort,
  emptyMessage = 'No records found.',
  loading = false,
  keyField = 'id',
}) {
  const handleHeaderClick = (colKey) => {
    if (sortBy === colKey) {
      onSort(colKey, sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      onSort(colKey, 'asc');
    }
  };

  return (
    <div className="table-wrapper">
      <table>
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key}>
                {col.sortable ? (
                  <button
                    type="button"
                    className="sort-btn"
                    onClick={() => handleHeaderClick(col.key)}
                  >
                    <span>{col.label}</span>
                    {sortBy === col.key ? (
                      sortOrder === 'asc' ? (
                        <ArrowUp size={14} />
                      ) : (
                        <ArrowDown size={14} />
                      )
                    ) : (
                      <ArrowUpDown size={13} style={{ opacity: 0.45 }} />
                    )}
                  </button>
                ) : (
                  col.label
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr>
              <td colSpan={columns.length} className="empty-state">
                Loading...
              </td>
            </tr>
          ) : data.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="empty-state">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            data.map((row) => (
              <tr key={row[keyField]}>
                {columns.map((col) => (
                  <td key={col.key}>{col.render ? col.render(row) : row[col.key]}</td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

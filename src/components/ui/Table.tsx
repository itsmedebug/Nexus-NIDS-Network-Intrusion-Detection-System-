// NEXUS NIDS - Simple Table Component
// Enterprise workstation design — professional data density, readable rows, subtle borders

import * as React from 'react';
import { ChevronUp, ChevronDown, ChevronsUpDown } from 'lucide-react';
import { cn } from '../../utils';
import { Button } from './Button';
import { Input } from './Input';
import { Select } from './Select';
import type { SelectOption } from './Select';

interface Column<TData> {
  accessorKey?: keyof TData;
  header?: string | React.ReactNode;
  cell?: (info: { row: TData; getValue: () => any; index: number }) => React.ReactNode;
  id?: string;
  meta?: {
    headerClassName?: string;
    cellClassName?: string;
  };
}

interface DataTableProps<TData extends Record<string, any>> {
  columns: Column<TData>[];
  data: TData[];
  searchable?: boolean;
  searchFields?: (keyof TData)[];
  searchPlaceholder?: string;
  filterable?: boolean;
  filterOptions?: Record<string, SelectOption[]>;
  sortable?: boolean;
  pagination?: boolean;
  pageSize?: number;
  pageSizeOptions?: number[];
  selectable?: boolean;
  onRowClick?: (row: TData) => void;
  onSelectionChange?: (selection: Record<string, boolean>) => void;
  className?: string;
  emptyMessage?: string;
  loading?: boolean;
}

export function DataTable<TData extends Record<string, any>>({
  columns,
  data,
  searchable = true,
  searchFields,
  searchPlaceholder = 'Search...',
  filterable = false,
  filterOptions = {},
  sortable = true,
  pagination = true,
  pageSize: initialPageSize = 10,
  pageSizeOptions = [10, 25, 50, 100],
  selectable = false,
  onRowClick,
  onSelectionChange,
  className,
  emptyMessage = 'No data available',
  loading = false,
}: DataTableProps<TData>) {
  const [sorting, setSorting] = React.useState<{ id: string; desc: boolean } | null>(null);
  const [columnFilters, setColumnFilters] = React.useState<Record<string, string>>({});
  const [paginationState, setPaginationState] = React.useState({ pageIndex: 0, pageSize: initialPageSize });
  const [rowSelection, setRowSelection] = React.useState<Set<string>>(new Set());
  const [globalFilter, setGlobalFilter] = React.useState('');

  // Filter data
  let filteredData = data;

  if (globalFilter && searchFields) {
    const searchLower = globalFilter.toLowerCase();
    filteredData = filteredData.filter(row =>
      searchFields.some(field => String(row[field]).toLowerCase().includes(searchLower))
    );
  }

  Object.entries(columnFilters).forEach(([key, value]) => {
    if (value) {
      filteredData = filteredData.filter(row => String(row[key]) === value);
    }
  });

  // Sort data
  if (sorting) {
    filteredData = [...filteredData].sort((a, b) => {
      const aVal = a[sorting.id];
      const bVal = b[sorting.id];
      if (aVal < bVal) return sorting.desc ? 1 : -1;
      if (aVal > bVal) return sorting.desc ? -1 : 1;
      return 0;
    });
  }

  // Pagination
  const totalPages = Math.ceil(filteredData.length / paginationState.pageSize);
  const paginatedData = pagination
    ? filteredData.slice(paginationState.pageIndex * paginationState.pageSize, (paginationState.pageIndex + 1) * paginationState.pageSize)
    : filteredData;

  const handleSort = (columnId: string) => {
    setSorting(prev => {
      if (prev && prev.id === columnId) {
        return { id: columnId, desc: !prev.desc };
      }
      return { id: columnId, desc: false };
    });
  };

  const selectAllRows = React.useMemo(() => ({
    checked: rowSelection.size === paginatedData.length && paginatedData.length > 0,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.checked) {
        const newSelection = new Set(paginatedData.map(row => String(row.id)));
        setRowSelection(newSelection);
        if (onSelectionChange) {
          const selectionObj: Record<string, boolean> = {};
          newSelection.forEach(key => { selectionObj[key] = true; });
          onSelectionChange(selectionObj);
        }
      } else {
        setRowSelection(new Set());
        if (onSelectionChange) {
          onSelectionChange({});
        }
      }
    }
  }), [rowSelection, paginatedData, onSelectionChange]);

  const renderSortIcon = (column: Column<TData>) => {
    if (!sortable || !column.accessorKey) return <ChevronsUpDown className="w-4 h-4 text-nexus-textMuted" />;
    if (sorting?.id === column.accessorKey) {
      return sorting.desc ? <ChevronDown className="w-4 h-4 text-nexus-primary" /> : <ChevronUp className="w-4 h-4 text-nexus-primary" />;
    }
    return <ChevronsUpDown className="w-4 h-4 text-nexus-textMuted" />;
  };

  if (loading) {
    return (
      <div className={cn('table-container', className)}>
        <table className="table w-full">
          <thead>
            <tr>
              {columns.map((column, colIndex) => (
                <th key={colIndex} className={cn('px-4 py-3 text-xs font-semibold text-nexus-textMuted uppercase tracking-wider bg-nexus-elevated/50 border-b border-nexus-border', column.meta?.headerClassName)}>
                  {column.header ? (typeof column.header === 'string' ? column.header : String(column.header)) : (column.accessorKey ? String(column.accessorKey) : '')}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td colSpan={columns.length} className="px-4 py-8 text-center text-nexus-textMuted">
                <div className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-5 w-5 text-nexus-primary" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Loading...
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className={cn('space-y-4', className)}>
      {(searchable || filterable || pagination) && (
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 bg-nexus-card border border-nexus-border rounded-md">
          {searchable && (
            <div className="relative flex-1 max-w-md">
              <Input
                placeholder={searchPlaceholder}
                value={globalFilter}
                onChange={(e) => setGlobalFilter(e.target.value)}
                leftIcon={<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>}
                className="w-full"
              />
            </div>
          )}

          {filterable && Object.keys(filterOptions).length > 0 && (
            <div className="flex flex-wrap gap-3">
              {Object.entries(filterOptions).map(([key, options]) => (
                <Select
                  key={key}
                  options={[{ value: '', label: `All ${key}` }, ...options]}
                  value={columnFilters[key] || ''}
                  onValueChange={(value) => setColumnFilters(prev =>
                    value ? { ...prev, [key] : value } : Object.fromEntries(Object.entries(prev).filter(([k]) => k !== key))
                  )}
                  className="w-[180px]"
                />
              ))}
            </div>
          )}

          {pagination && (
            <div className="flex items-center gap-4 ml-auto">
              <Select
                options={pageSizeOptions.map(size => ({ value: String(size), label: `${size} rows` }))}
                value={String(paginationState.pageSize)}
                onValueChange={(value) => setPaginationState(prev => ({ ...prev, pageSize: Number(value), pageIndex: 0 }))}
                className="w-[140px]"
              />
            </div>
          )}
        </div>
      )}

      <div className="table-container overflow-x-auto rounded-md">
        <table className="table w-full" role="grid">
          <thead>
            <tr>
              {selectable && (
                <th className="px-4 py-3 w-12">
                  <input
                    type="checkbox"
                    {...selectAllRows}
                    className="w-4 h-4 rounded border-nexus-border text-nexus-primary focus:ring-nexus-primary"
                    aria-label="Select all rows"
                  />
                </th>
              )}
              {columns.map((column, colIndex) => (
                <th
                  key={colIndex}
                  onClick={() => sortable && column.accessorKey && handleSort(String(column.accessorKey))}
                  className={cn(
                    'px-4 py-3 text-xs font-semibold text-nexus-textMuted uppercase tracking-wider bg-nexus-elevated/50 border-b border-nexus-border select-none',
                    sortable && column.accessorKey && 'cursor-pointer hover:bg-nexus-elevated',
                    column.meta?.headerClassName
                  )}
                >
                  <div className="flex items-center gap-2">
                    {column.header ? (typeof column.header === 'string' ? column.header : String(column.header)) : ''}
                    {sortable && column.accessorKey && renderSortIcon(column)}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paginatedData.length === 0 ? (
              <tr>
                <td colSpan={columns.length + (selectable ? 1 : 0)} className="px-4 py-12 text-center text-nexus-textMuted">
                  {globalFilter ? 'No results found' : emptyMessage}
                </td>
              </tr>
            ) : (
              paginatedData.map((row, rowIndex) => (
                <tr
                  key={String(row.id ?? rowIndex)}
                  className={cn(
                    'transition-colors duration-150 hover:bg-nexus-elevated/50',
                    onRowClick && 'cursor-pointer',
                    rowSelection.has(String(row.id)) && 'bg-nexus-primary/10'
                  )}
                  onClick={() => onRowClick?.(row)}
                >
                  {selectable && (
                    <td className="px-4 py-3 w-12">
                      <input
                        type="checkbox"
                        checked={rowSelection.has(String(row.id ?? rowIndex))}
                        onChange={(e) => {
                          const newSelection = new Set(rowSelection);
                          const rowKey = String(row.id ?? rowIndex);
                          if (e.target.checked) newSelection.add(rowKey);
                          else newSelection.delete(rowKey);
                          setRowSelection(newSelection);
                          if (onSelectionChange) {
                            const selectionObj: Record<string, boolean> = {};
                            newSelection.forEach(key => { selectionObj[key] = true; });
                            onSelectionChange(selectionObj);
                          }
                        }}
                        className="w-4 h-4 rounded border-nexus-border text-nexus-primary focus:ring-nexus-primary"
                        aria-label={`Select row ${rowIndex + 1}`}
                      />
                    </td>
                  )}
                  {columns.map((column, colIndex) => (
                    <td
                      key={colIndex}
                      className={cn('px-4 py-3 border-b border-nexus-border/50 text-nexus-textSecondary', column.meta?.cellClassName)}
                    >
                      {column.cell ? column.cell({ row, getValue: () => column.accessorKey ? row[column.accessorKey] : undefined, index: rowIndex }) : column.accessorKey ? row[column.accessorKey] : ''}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {pagination && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4 bg-nexus-card border border-nexus-border rounded-md">
          <div className="text-sm text-nexus-textSecondary">
            Showing <span className="font-medium">{(paginationState.pageIndex * paginationState.pageSize) + 1}</span> to{' '}
            <span className="font-medium">
              {Math.min((paginationState.pageIndex + 1) * paginationState.pageSize, filteredData.length)}
            </span>{' '}
            of <span className="font-medium">{filteredData.length}</span> results
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setPaginationState(prev => ({ ...prev, pageIndex: prev.pageIndex - 1 }))}
              disabled={paginationState.pageIndex === 0}
              aria-label="Previous page"
            >
              <ChevronUp className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setPaginationState(prev => ({ ...prev, pageIndex: prev.pageIndex + 1 }))}
              disabled={paginationState.pageIndex >= totalPages - 1}
              aria-label="Next page"
            >
              <ChevronDown className="w-4 h-4" />
            </Button>
            <span className="text-sm text-nexus-textSecondary px-2">
              Page <span className="font-medium">{paginationState.pageIndex + 1}</span> of{' '}
              <span className="font-medium">{totalPages}</span>
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

export function createColumnHelper<TData>() {
  return {
    accessor: (
      key: keyof TData,
      options?: Partial<Column<TData>> & { cell?: (info: { getValue: () => any; row: TData; index: number }) => React.ReactNode }
    ): Column<TData> => {
      const { cell, ...restOptions } = options || {};
      return {
        accessorKey: key,
        header: String(key).replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()),
        cell: cell ? (info) => cell({ getValue: () => info.getValue(), row: info.row, index: info.index }) : undefined,
        ...restOptions,
      };
    },
    display: (
      id: string,
      cell: (info: { getValue: () => any; row: TData; index: number }) => React.ReactNode,
      options?: Partial<Column<TData>>
    ): Column<TData> => ({
      id,
      header: id,
      cell: (info: { row: TData; getValue: () => any; index: number }) => cell({ ...info, index: info.index }),
      ...options,
    }),
  };
}

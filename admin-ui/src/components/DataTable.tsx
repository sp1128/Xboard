import { type ReactNode } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { Checkbox, Empty, Select } from './ui';
import { classNames } from '../lib/format';

export interface Column<T> {
  key: string;
  title: ReactNode;
  render: (row: T) => ReactNode;
  /** 后端排序字段名；不填则不可排序 */
  sortKey?: string;
  width?: number | string;
  align?: 'left' | 'right' | 'center';
  /** 手机卡片视图里隐藏 */
  hideOnMobile?: boolean;
  /** 固定在右侧的操作列 */
  sticky?: boolean;
  /** 手机卡片视图里作为卡片标题（不显示列名、左对齐） */
  primary?: boolean;
}

export interface SortState {
  id: string;
  desc: boolean;
}

interface Props<T> {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string | number;
  loading?: boolean;
  sort?: SortState | null;
  onSortChange?: (s: SortState | null) => void;
  selectable?: boolean;
  selected?: Set<string | number>;
  onSelectedChange?: (s: Set<string | number>) => void;
  onRowClick?: (row: T) => void;
  empty?: ReactNode;
  rowClassName?: (row: T) => string | undefined;
}

export function DataTable<T>(props: Props<T>) {
  const { columns, rows, rowKey, loading, sort, onSortChange, selectable, selected, onSelectedChange, onRowClick, empty, rowClassName } = props;
  const keys = rows.map(rowKey);
  const selectedCount = selected ? keys.filter((k) => selected.has(k)).length : 0;
  const allChecked = rows.length > 0 && selectedCount === rows.length;

  const toggleAll = (v: boolean) => {
    if (!selected || !onSelectedChange) return;
    const next = new Set(selected);
    keys.forEach((k) => (v ? next.add(k) : next.delete(k)));
    onSelectedChange(next);
  };
  const toggleOne = (k: string | number, v: boolean) => {
    if (!selected || !onSelectedChange) return;
    const next = new Set(selected);
    if (v) next.add(k);
    else next.delete(k);
    onSelectedChange(next);
  };

  const clickSort = (c: Column<T>) => {
    if (!c.sortKey || !onSortChange) return;
    if (!sort || sort.id !== c.sortKey) onSortChange({ id: c.sortKey, desc: true });
    else if (sort.desc) onSortChange({ id: c.sortKey, desc: false });
    else onSortChange(null);
  };

  return (
    <div className={classNames('table-wrap', loading && 'is-loading')}>
      <table className="table">
        <thead>
          <tr>
            {selectable && (
              <th className="col-check">
                <Checkbox label="全选本页" checked={allChecked} indeterminate={selectedCount > 0 && !allChecked} onChange={toggleAll} />
              </th>
            )}
            {columns.map((c) => {
              const active = sort && c.sortKey && sort.id === c.sortKey;
              return (
                <th
                  key={c.key}
                  style={{ width: c.width, textAlign: c.align }}
                  className={classNames(c.sortKey && 'sortable', c.sticky && 'col-sticky')}
                  aria-sort={active ? (sort!.desc ? 'descending' : 'ascending') : undefined}
                >
                  {c.sortKey ? (
                    <button type="button" className="th-sort" onClick={() => clickSort(c)}>
                      {c.title}
                      {active ? sort!.desc ? <ArrowDown size={13} /> : <ArrowUp size={13} /> : <ArrowUpDown size={13} className="muted-icon" />}
                    </button>
                  ) : (
                    c.title
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const k = rowKey(row);
            const isSel = selected?.has(k);
            return (
              <tr
                key={k}
                className={classNames(onRowClick && 'clickable', isSel && 'is-selected', rowClassName?.(row))}
                onClick={onRowClick ? (e) => {
                  // 点击行内的按钮/链接/输入框时不触发行点击
                  if ((e.target as HTMLElement).closest('button, a, input, select, label')) return;
                  onRowClick(row);
                } : undefined}
              >
                {selectable && (
                  <td className="col-check">
                    <Checkbox label="选择" checked={!!isSel} onChange={(v) => toggleOne(k, v)} />
                  </td>
                )}
                {columns.map((c) => (
                  <td
                    key={c.key}
                    style={{ textAlign: c.align }}
                    data-label={typeof c.title === 'string' && !c.primary ? c.title : undefined}
                    className={classNames(c.hideOnMobile && 'hide-mobile', c.sticky && 'col-sticky', c.primary && 'col-primary')}
                  >
                    {c.render(row)}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
      {!loading && rows.length === 0 && (empty ?? <Empty />)}
      {loading && rows.length === 0 && <div className="table-skeleton">{Array.from({ length: 6 }, (_, i) => <div key={i} className="skeleton-row" />)}</div>}
    </div>
  );
}

export function Pagination({ page, pageSize, total, onChange, pageSizes = [10, 20, 50, 100] }: { page: number; pageSize: number; total: number; onChange: (page: number, pageSize: number) => void; pageSizes?: number[] }) {
  const last = Math.max(1, Math.ceil(total / pageSize));
  const pages: Array<number | '…'> = [];
  const push = (p: number | '…') => pages.push(p);
  if (last <= 7) {
    for (let i = 1; i <= last; i++) push(i);
  } else {
    push(1);
    if (page > 3) push('…');
    for (let i = Math.max(2, page - 1); i <= Math.min(last - 1, page + 1); i++) push(i);
    if (page < last - 2) push('…');
    push(last);
  }
  return (
    <div className="pagination">
      <span className="pagination-total">共 {total.toLocaleString()} 条</span>
      <div className="pagination-pages">
        <button type="button" className="page-btn" disabled={page <= 1} onClick={() => onChange(page - 1, pageSize)} aria-label="上一页">
          <ChevronLeft size={16} />
        </button>
        {pages.map((p, i) =>
          p === '…' ? (
            <span key={`e${i}`} className="page-ellipsis">…</span>
          ) : (
            <button key={p} type="button" className={classNames('page-btn', p === page && 'is-active')} onClick={() => onChange(p, pageSize)} aria-current={p === page ? 'page' : undefined}>
              {p}
            </button>
          ),
        )}
        <button type="button" className="page-btn" disabled={page >= last} onClick={() => onChange(page + 1, pageSize)} aria-label="下一页">
          <ChevronRight size={16} />
        </button>
      </div>
      <Select className="pagination-size" value={pageSize} onChange={(e) => onChange(1, Number(e.target.value))} aria-label="每页条数">
        {pageSizes.map((s) => (
          <option key={s} value={s}>
            {s} 条/页
          </option>
        ))}
      </Select>
    </div>
  );
}

import { useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, ChevronsDown, ChevronsUp } from 'lucide-react';
import { Button, Card } from './ui';

/** 上移/下移调整顺序的面板。保存时把新顺序交给 onSave。 */
export function SortList<T>({ title, items, rowKey, render, onClose, onSave }: {
  title: string;
  items: T[];
  rowKey: (x: T) => string | number;
  render: (x: T) => ReactNode;
  onClose: () => void;
  onSave: (list: T[]) => Promise<void>;
}) {
  const [list, setList] = useState(items);
  const [busy, setBusy] = useState(false);
  const move = (i: number, to: number) => {
    if (to < 0 || to >= list.length || to === i) return;
    const next = [...list];
    const [x] = next.splice(i, 1);
    next.splice(to, 0, x);
    setList(next);
  };
  const save = async () => {
    setBusy(true);
    try {
      await onSave(list);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card title={title} extra={<><Button variant="ghost" onClick={onClose}>取消</Button><Button variant="primary" loading={busy} onClick={save}>保存排序</Button></>} padded={false}>
      <ol className="sort-list">
        {list.map((x, i) => (
          <li key={rowKey(x)}>
            <span className="sort-index">{i + 1}</span>
            {render(x)}
            <span className="toolbar-spacer" />
            <Button size="sm" variant="ghost" icon={<ChevronsUp size={14} />} disabled={i === 0} onClick={() => move(i, 0)} aria-label="移到最前" />
            <Button size="sm" variant="ghost" icon={<ArrowUp size={14} />} disabled={i === 0} onClick={() => move(i, i - 1)} aria-label="上移" />
            <Button size="sm" variant="ghost" icon={<ArrowDown size={14} />} disabled={i === list.length - 1} onClick={() => move(i, i + 1)} aria-label="下移" />
            <Button size="sm" variant="ghost" icon={<ChevronsDown size={14} />} disabled={i === list.length - 1} onClick={() => move(i, list.length - 1)} aria-label="移到最后" />
          </li>
        ))}
      </ol>
    </Card>
  );
}

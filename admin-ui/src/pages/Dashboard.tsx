import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, AlertCircle, ArrowDownRight, ArrowUpRight, CircleDollarSign, Coins, HardDrive, MessageSquare, RefreshCw, UserPlus, Users, Wifi } from 'lucide-react';
import { api } from '../lib/api';
import { useAsync } from '../lib/hooks';
import { formatBytes, formatCents } from '../lib/format';
import { Badge, Button, Card, Empty, PageHeader, Segmented, Spinner } from '../components/ui';
import { LineChart } from '../components/LineChart';
import { legacyUrl } from '../nav';

interface Traffic { upload: number; download: number; total: number }
interface Stats {
  todayIncome: number; dayIncomeGrowth: number;
  currentMonthIncome: number; lastMonthIncome: number; monthIncomeGrowth: number; lastMonthIncomeGrowth: number;
  currentMonthCommissionPayout: number; lastMonthCommissionPayout: number; commissionGrowth: number; commissionPendingTotal: number;
  currentMonthNewUsers: number; totalUsers: number; activeUsers: number; userGrowth: number;
  onlineUsers: number; onlineDevices: number; ticketPendingTotal: number; onlineNodes: number;
  todayTraffic: Traffic; monthTraffic: Traffic; totalTraffic: Traffic;
}

function Growth({ value, label }: { value: number; label: string }) {
  if (!value) return <span className="stat-sub">{label}持平</span>;
  const up = value > 0;
  return (
    <span className="stat-sub">
      {label}
      <span className={up ? 'trend-up' : 'trend-down'} style={{ marginLeft: 4, display: 'inline-flex', alignItems: 'center' }}>
        {up ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
        {Math.abs(value)}%
      </span>
    </span>
  );
}

function ymd(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function IncomeChart() {
  const [days, setDays] = useState(30);
  const [metric, setMetric] = useState<'amount' | 'count'>('amount');
  const range = useMemo(() => {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - days + 1);
    return { start_date: ymd(start), end_date: ymd(end) };
  }, [days]);
  const { data, loading } = useAsync(
    (signal) => api.get<{ data: { list: any[]; summary: any } }>('/stat/getOrder', { params: range, signal }),
    [range.start_date, range.end_date],
  );
  const list = data?.data.list ?? [];
  const summary = data?.data.summary;
  const labels = list.map((d) => d.date);
  const series =
    metric === 'amount'
      ? [
          { name: '收款金额', color: 'var(--accent)', values: list.map((d) => d.paid_total / 100) },
          { name: '佣金（已发放）', color: 'var(--success)', values: list.map((d) => d.commission_total / 100) },
        ]
      : [
          { name: '收款笔数', color: 'var(--accent)', values: list.map((d) => d.paid_count) },
          { name: '佣金笔数', color: 'var(--success)', values: list.map((d) => d.commission_count) },
        ];

  return (
    <Card
      title="收入趋势"
      extra={
        <>
          <Segmented size="sm" value={metric} onChange={setMetric} options={[{ value: 'amount', label: '金额' }, { value: 'count', label: '笔数' }]} />
          <Segmented size="sm" value={days} onChange={setDays} options={[{ value: 7, label: '7天' }, { value: 30, label: '30天' }, { value: 90, label: '90天' }, { value: 180, label: '180天' }, { value: 365, label: '1年' }]} />
        </>
      }
    >
      {summary && (
        <div className="row" style={{ gap: 24, marginBottom: 8, flexWrap: 'wrap' }}>
          <div className="stack"><span className="muted small">区间收款</span><b>{formatCents(summary.paid_total)}</b></div>
          <div className="stack"><span className="muted small">笔数</span><b>{summary.paid_count}</b></div>
          <div className="stack"><span className="muted small">客单价</span><b>{formatCents(summary.avg_paid_amount)}</b></div>
          <div className="stack"><span className="muted small">佣金</span><b>{formatCents(summary.commission_total)}</b></div>
          <div className="stack"><span className="muted small">佣金占比</span><b>{summary.commission_rate ?? 0}%</b></div>
        </div>
      )}
      <div className="chart-legend" style={{ marginBottom: 4 }}>
        {series.map((s) => (
          <span key={s.name}><span className="legend-dot" style={{ background: s.color }} />{s.name}</span>
        ))}
      </div>
      {loading && !data ? <Spinner /> : list.length === 0 ? <Empty title="该时间段没有统计数据" /> : (
        <LineChart labels={labels} series={series} format={metric === 'amount' ? (v) => (v >= 10000 ? `${(v / 10000).toFixed(1)}万` : v.toFixed(0)) : (v) => v.toFixed(0)} />
      )}
    </Card>
  );
}

function TrafficRank({ type, title }: { type: 'node' | 'user'; title: string }) {
  const [days, setDays] = useState(7);
  const params = useMemo(() => {
    const end = Math.floor(Date.now() / 1000);
    const start = days === 1 ? Math.floor(new Date(new Date().toDateString()).getTime() / 1000) : end - days * 86400;
    return { type, start_time: start, end_time: end };
  }, [type, days]);
  const { data, loading } = useAsync(
    (signal) => api.get<{ data: Array<{ id: string; name: string; value: number; previousValue?: number; change: number }> }>('/stat/getTrafficRank', { params, signal }),
    [params.start_time, params.end_time, type],
  );
  const list = data?.data ?? [];
  const max = Math.max(1, ...list.map((x) => Number(x.value)));
  return (
    <Card title={title} extra={<Segmented size="sm" value={days} onChange={setDays} options={[{ value: 1, label: '今天' }, { value: 7, label: '7天' }, { value: 30, label: '30天' }]} />}>
      {loading && !data ? <Spinner /> : list.length === 0 ? <Empty title="暂无流量记录" /> : (
        <ol className="rank-list">
          {list.map((x, i) => (
            <li key={x.id} className="rank-item">
              <span className="rank-no">{i + 1}</span>
              <div style={{ minWidth: 0 }}>
                <div className="ellipsis" title={x.name}>{x.name}</div>
                <div className="rank-bar"><div style={{ width: `${(Number(x.value) / max) * 100}%` }} /></div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div className="nowrap">{formatBytes(Number(x.value))}</div>
                {x.change ? (
                  <div className={`small ${x.change > 0 ? 'trend-up' : 'trend-down'}`}>{x.change > 0 ? '+' : ''}{x.change}%</div>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}

function QueueStatus() {
  const { data, loading, reload } = useAsync((signal) => api.get<{ data: any }>('/system/getQueueStats', { signal }), []);
  const q = data?.data;
  const ok = q?.status === true || q?.status === 'running';
  return (
    <Card title="队列状态" extra={<Button size="sm" variant="ghost" icon={<RefreshCw size={14} />} onClick={reload} loading={loading}>刷新</Button>}>
      {!q ? (loading ? <Spinner /> : <Empty title="无法获取队列状态" />) : (
        <div className="stack" style={{ gap: 10 }}>
          <div className="row">
            <span className="muted">运行状态</span>
            <span className="grow" />
            <Badge tone={ok ? 'success' : 'danger'} dot>{ok ? '正常' : '异常'}</Badge>
          </div>
          <div className="row"><span className="muted">每分钟处理</span><span className="grow" /><b>{q.jobsPerMinute ?? 0}</b></div>
          <div className="row"><span className="muted">近期任务（{q.periods?.recentJobs ?? '-'} 小时）</span><span className="grow" /><b>{q.recentJobs ?? 0}</b></div>
          <div className="row">
            <span className="muted">失败任务（{q.periods?.failedJobs ?? '-'} 小时）</span><span className="grow" />
            <b className={q.failedJobs > 0 ? 'text-danger' : undefined}>{q.failedJobs ?? 0}</b>
          </div>
          <div className="row"><span className="muted">进程数</span><span className="grow" /><b>{q.processes ?? 0}</b></div>
          {q.failedJobs > 0 && <a href={legacyUrl('/')} className="small">在旧版仪表盘查看失败详情 →</a>}
        </div>
      )}
    </Card>
  );
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const { data, loading, reload } = useAsync((signal) => api.get<{ data: Stats }>('/stat/getStats', { signal }), []);
  const s = data?.data;

  return (
    <>
      <PageHeader
        title="仪表盘"
        description="收入、用户和节点的整体情况（统计数据有几分钟缓存）"
        actions={<Button icon={<RefreshCw size={15} />} onClick={reload} loading={loading}>刷新</Button>}
      />
      {!s ? (
        loading ? <Spinner /> : <Empty title="统计数据加载失败" action={<Button onClick={reload}>重试</Button>} />
      ) : (
        <>
          <div className="stat-grid">
            <div className="stat">
              <span className="stat-label"><CircleDollarSign size={15} />今日收入</span>
              <span className="stat-value">{formatCents(s.todayIncome)}</span>
              <Growth value={s.dayIncomeGrowth} label="较昨日" />
            </div>
            <div className="stat">
              <span className="stat-label"><CircleDollarSign size={15} />本月收入</span>
              <span className="stat-value">{formatCents(s.currentMonthIncome)}</span>
              <span className="stat-sub">上月 {formatCents(s.lastMonthIncome)}</span>
            </div>
            <div className="stat">
              <span className="stat-label"><UserPlus size={15} />本月新增用户</span>
              <span className="stat-value">{s.currentMonthNewUsers}</span>
              <Growth value={s.userGrowth} label="较上月" />
            </div>
            <div className="stat">
              <span className="stat-label"><Users size={15} />总用户</span>
              <span className="stat-value">{s.totalUsers.toLocaleString()}</span>
              <span className="stat-sub">有效订阅 {s.activeUsers.toLocaleString()}</span>
            </div>
            <div className="stat">
              <span className="stat-label"><Wifi size={15} />在线</span>
              <span className="stat-value">{s.onlineUsers} <span className="muted small">用户</span></span>
              <span className="stat-sub">{s.onlineDevices} 台设备 · {s.onlineNodes} 个节点在线</span>
            </div>
            <div className="stat">
              <span className="stat-label"><HardDrive size={15} />流量</span>
              <span className="stat-value">{formatBytes(s.todayTraffic.total)}</span>
              <span className="stat-sub">今日 · 本月 {formatBytes(s.monthTraffic.total)}</span>
            </div>
            <button type="button" className={`stat is-link ${s.ticketPendingTotal > 0 ? 'is-highlight' : ''}`} onClick={() => (window.location.href = legacyUrl('/user/ticket'))}>
              <span className="stat-label"><MessageSquare size={15} />待处理工单 {s.ticketPendingTotal > 0 && <AlertCircle size={14} className="text-warning" />}</span>
              <span className="stat-value">{s.ticketPendingTotal}</span>
              <span className="stat-sub">{s.ticketPendingTotal > 0 ? '有工单需要处理 →' : '没有待处理工单'}</span>
            </button>
            <button type="button" className={`stat is-link ${s.commissionPendingTotal > 0 ? 'is-highlight' : ''}`} onClick={() => navigate('/orders?commission=pending')}>
              <span className="stat-label"><Coins size={15} />待确认佣金</span>
              <span className="stat-value">{s.commissionPendingTotal}</span>
              <span className="stat-sub">本月已发 {formatCents(s.currentMonthCommissionPayout)} →</span>
            </button>
          </div>
          <div className="dash-grid">
            <IncomeChart />
            <QueueStatus />
          </div>
          <div className="dash-grid-2">
            <TrafficRank type="node" title="节点流量排行" />
            <TrafficRank type="user" title="用户流量排行" />
          </div>
          <div className="muted small row" style={{ justifyContent: 'center', gap: 6 }}>
            <Activity size={13} />累计流量 {formatBytes(s.totalTraffic.total)}（上行 {formatBytes(s.totalTraffic.upload)} / 下行 {formatBytes(s.totalTraffic.download)}）
          </div>
        </>
      )}
    </>
  );
}

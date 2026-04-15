/**
 * 监控概览仪表盘
 */
import React, { useEffect, useState } from 'react';
import { Row, Col, Card, Tag, Table, MessagePlugin } from 'tdesign-react';
import {
  CheckCircleIcon,
  CloseCircleIcon,
  RefreshIcon,
  TimeIcon,
  ErrorCircleIcon,
  ChartLineDataIcon,
  RollbackIcon,
  DataBaseIcon,
} from 'tdesign-icons-react';
import ReactECharts from 'echarts-for-react';
import dayjs from 'dayjs';
import { useNavigate } from 'react-router-dom';
import StatusCard from '../../../components/StatusCard';
import useSSE from '../../../hooks/useSSE';
import * as monitorApi from '../../../services/monitor';
import type {
  ServiceStatus,
  TargetStatus,
  EventStats,
} from '../../../types/monitor';
import './index.less';

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const [status, setStatus] = useState<ServiceStatus | null>(null);
  const [targets, setTargets] = useState<TargetStatus[]>([]);
  const [eventStats, setEventStats] = useState<EventStats | null>(null);
  const [loading, setLoading] = useState(true);

  // SSE 实时状态推送
  const { data: sseData, isConnected } = useSSE<ServiceStatus>({
    url: '/api/monitor/stream',
    reconnect: true,
    reconnectInterval: 5000,
  });

  // 更新实时状态
  useEffect(() => {
    if (sseData) {
      setStatus(sseData);
      // SSE 返回的数据可能包含 targets
      if ((sseData as any).targets) {
        setTargets((sseData as any).targets);
      }
    }
  }, [sseData]);

  // 加载初始数据
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        // 使用 Promise.allSettled 避免单个请求失败影响整体
        const [statusRes, targetsRes, eventStatsRes, latencyRes] = await Promise.allSettled([
          monitorApi.getStatus(),
          monitorApi.getTargets(),
          monitorApi.getEventStats(),
          monitorApi.getLatency({}),
        ]);

        // 处理 status
        if (statusRes.status === 'fulfilled' && statusRes.value?.data) {
          setStatus(statusRes.value.data);
        }
        // 处理 targets
        if (targetsRes.status === 'fulfilled' && targetsRes.value?.data) {
          // 后端返回的是 { list: [] } 或直接是数组
          const targetsData = targetsRes.value.data;
          setTargets(Array.isArray(targetsData) ? targetsData : (targetsData as any).list || []);
        }
        // 处理 eventStats
        if (eventStatsRes.status === 'fulfilled' && eventStatsRes.value?.data) {
          setEventStats(eventStatsRes.value.data);
        }
        // 处理延迟数据，用于图表
        if (latencyRes.status === 'fulfilled' && latencyRes.value?.data) {
          // 延迟数据已加载，图表使用 eventStats 数据
        }
      } catch (error) {
        MessagePlugin.error('加载数据失败');
        console.error('Failed to fetch dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
    // 定时刷新数据
    const interval = setInterval(fetchData, 30000); // 每30秒刷新
    return () => clearInterval(interval);
  }, []);

  // 跳转到详情页
  const navigateTo = (path: string) => {
    navigate(path);
  };

  // QPS/TPS 趋势图配置
  const getMetricsChartOption = () => {
    // 从 eventStats 获取数据
    const totalInsert = eventStats?.totalInsert || 0;
    const totalUpdate = eventStats?.totalUpdate || 0;
    const totalDelete = eventStats?.totalDelete || 0;

    if (totalInsert === 0 && totalUpdate === 0 && totalDelete === 0) {
      return {
        title: {
          text: '暂无数据',
          left: 'center',
          top: 'center',
          textStyle: { color: '#999', fontSize: 14 },
        },
      };
    }

    return {
      tooltip: {
        trigger: 'item',
        formatter: '{b}: {c} ({d}%)',
      },
      legend: {
        data: ['INSERT', 'UPDATE', 'DELETE'],
        bottom: 0,
      },
      series: [
        {
          name: '事件类型',
          type: 'pie',
          radius: ['40%', '70%'],
          avoidLabelOverlap: false,
          itemStyle: {
            borderRadius: 10,
            borderColor: '#fff',
            borderWidth: 2,
          },
          label: {
            show: true,
            formatter: '{b}: {c}',
          },
          data: [
            { value: totalInsert, name: 'INSERT', itemStyle: { color: '#0052D9' } },
            { value: totalUpdate, name: 'UPDATE', itemStyle: { color: '#2BA4D9' } },
            { value: totalDelete, name: 'DELETE', itemStyle: { color: '#E37D18' } },
          ],
        },
      ],
    };
  };

  // 延迟分布图配置
  const getLatencyChartOption = () => {
    if (!eventStats || (!eventStats.avgDuration && !eventStats.maxDuration)) {
      return {
        title: {
          text: '暂无数据',
          left: 'center',
          top: 'center',
          textStyle: { color: '#999', fontSize: 14 },
        },
      };
    }

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        containLabel: true,
      },
      xAxis: {
        type: 'category',
        data: ['平均耗时', '最大耗时', '最小耗时'],
      },
      yAxis: {
        type: 'value',
        name: '毫秒',
      },
      series: [
        {
          name: '耗时',
          type: 'bar',
          data: [
            eventStats.avgDuration || 0,
            eventStats.maxDuration || 0,
            eventStats.minDuration || 0,
          ],
          itemStyle: {
            color: '#0052D9',
          },
        },
      ],
    };
  };

  // 目标列表列定义
  const targetColumns = [
    {
      title: '目标名称',
      colKey: 'name',
      width: 150,
    },
    {
      title: '类型',
      colKey: 'type',
      width: 100,
    },
    {
      title: '状态',
      colKey: 'status',
      width: 100,
      cell: ({ row }: any) => {
        const statusMap: Record<string, { color: string; text: string }> = {
          connected: { color: 'success', text: '已连接' },
          disconnected: { color: 'warning', text: '已断开' },
          error: { color: 'danger', text: '异常' },
          disabled: { color: 'default', text: '已禁用' },
        };
        const s = statusMap[row.status] || { color: 'default', text: row.status };
        return <Tag theme={s.color as any}>{s.text}</Tag>;
      },
    },
    {
      title: '事件数',
      colKey: 'totalEvents',
      width: 100,
    },
    {
      title: '错误数',
      colKey: 'totalErrors',
      width: 100,
      cell: ({ row }: any) => (
        <span style={{ color: row.totalErrors > 0 ? 'var(--td-error-color)' : undefined }}>
          {row.totalErrors}
        </span>
      ),
    },
    {
      title: '最后同步',
      colKey: 'lastSyncTime',
      width: 180,
      cell: ({ row }: any) => row.lastSyncTime ? dayjs(row.lastSyncTime).format('YYYY-MM-DD HH:mm:ss') : '-',
    },
  ];

  // 格式化运行时间
  const formatUptime = (seconds: number) => {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${days}天 ${hours}时 ${minutes}分`;
  };

  return (
    <div className="monitor-dashboard">
      {/* 服务状态概览 */}
      <Row gutter={[16, 16]}>
        <Col span={3}>
          <StatusCard
            title="服务状态"
            value={status?.status === 'running' ? '运行中' : '异常'}
            icon={status?.status === 'running' ? <CheckCircleIcon /> : <CloseCircleIcon />}
            status={status?.status === 'running' ? 'success' : 'error'}
            loading={loading}
          />
        </Col>
        <Col span={3}>
          <StatusCard
            title="QPS"
            value={status?.qps || 0}
            icon={<ChartLineDataIcon />}
            suffix="/秒"
            loading={loading}
          />
        </Col>
        <Col span={3}>
          <StatusCard
            title="TPS"
            value={status?.tps || 0}
            icon={<RollbackIcon />}
            suffix="/秒"
            loading={loading}
          />
        </Col>
        <Col span={3}>
          <StatusCard
            title="活跃目标"
            value={targets.length}
            icon={<DataBaseIcon />}
            loading={loading}
          />
        </Col>
        <Col span={3}>
          <StatusCard
            title="总事件数（近7天）"
            value={eventStats?.totalRows || 0}
            icon={<RefreshIcon />}
            loading={loading}
          />
        </Col>
        <Col span={3}>
          <StatusCard
            title="总错误数（近7天）"
            value={eventStats?.totalErrors || 0}
            icon={<ErrorCircleIcon />}
            status={(eventStats?.totalErrors || 0) > 0 ? 'error' : 'default'}
            loading={loading}
          />
        </Col>
        <Col span={3}>
          <StatusCard
            title="运行时间"
            value={formatUptime(status?.uptime || 0)}
            icon={<TimeIcon />}
            loading={loading}
          />
        </Col>
        <Col span={3}>
          <StatusCard
            title="SSE 连接"
            value={isConnected ? '已连接' : '断开'}
            icon={isConnected ? <CheckCircleIcon /> : <CloseCircleIcon />}
            status={isConnected ? 'success' : 'error'}
          />
        </Col>
      </Row>

      {/* 图表区域 */}
      <Row gutter={[16, 16]} className="chart-row">
        <Col span={8}>
          <Card title="QPS/TPS 趋势" className="chart-card">
            <ReactECharts
              option={getMetricsChartOption()}
              style={{ height: 280 }}
              notMerge
            />
          </Card>
        </Col>
        <Col span={4}>
          <Card title="事件统计（近7天）" className="chart-card">
            <ReactECharts
              option={getLatencyChartOption()}
              style={{ height: 200 }}
              notMerge
            />
            <div className="stats-summary">
              <div className="stat-item">
                <span className="label">INSERT</span>
                <span className="value">{eventStats?.totalInsert || 0}</span>
              </div>
              <div className="stat-item success">
                <span className="label">UPDATE</span>
                <span className="value">{eventStats?.totalUpdate || 0}</span>
              </div>
              <div className="stat-item error">
                <span className="label">DELETE</span>
                <span className="value">{eventStats?.totalDelete || 0}</span>
              </div>
            </div>
          </Card>
        </Col>
      </Row>

      {/* 目标列表 */}
      <Row gutter={[16, 16]}>
        <Col span={12}>
          <Card title="同步目标状态（近7天）" className="table-card">
            <Table
              data={targets}
              columns={targetColumns}
              rowKey="name"
              loading={loading}
              pagination={undefined}
              size="small"
            />
          </Card>
        </Col>
      </Row>

      {/* 快捷入口 */}
      <Row gutter={[16, 16]} className="quick-actions">
        <Col span={12}>
          <Card title="快捷入口">
            <div className="action-buttons">
              <div
                className="action-item"
                onClick={() => navigateTo('/monitor/events')}
              >
                <RefreshIcon size={24} />
                <span>事件监控</span>
              </div>
              <div
                className="action-item"
                onClick={() => navigateTo('/monitor/latency')}
              >
                <TimeIcon size={24} />
                <span>延迟分析</span>
              </div>
              <div
                className="action-item"
                onClick={() => navigateTo('/monitor/errors')}
              >
                <ErrorCircleIcon size={24} />
                <span>错误排查</span>
              </div>
              <div
                className="action-item"
                onClick={() => navigateTo('/monitor/history')}
              >
                <ChartLineDataIcon size={24} />
                <span>历史轨迹</span>
              </div>
            </div>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Dashboard;

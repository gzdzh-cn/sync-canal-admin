/**
 * 延迟分析页面
 */
import React, { useEffect, useState, useRef } from 'react';
import {
  Card,
  DateRangePicker,
  Select,
  Button,
  MessagePlugin,
  Row,
  Col,
  Statistic,
} from 'tdesign-react';
import type { DateRangeValue } from 'tdesign-react/es/date-picker/type';
import type { SelectValue } from 'tdesign-react/es/select';
import { SearchIcon, RefreshIcon } from 'tdesign-icons-react';
import ReactECharts from 'echarts-for-react';
import dayjs from 'dayjs';
import * as monitorApi from '../../../services/monitor';
import type { LatencyStats, TargetStatus, MetricHistory } from '../../../types/monitor';
import './index.less';

const Latency: React.FC = () => {
  const [stats, setStats] = useState<LatencyStats | null>(null);
  const [targets, setTargets] = useState<TargetStatus[]>([]);
  const [latencyHistory, setLatencyHistory] = useState<MetricHistory[]>([]);
  const [loading, setLoading] = useState(false);

  // 筛选条件 - 默认当天到明天
  const [dateRange, setDateRange] = useState<DateRangeValue>(() => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 23, 59, 59);
    return [start, end];
  });
  const [targetName, setTargetName] = useState<string>('');

  // 使用 ref 保存筛选条件
  const filtersRef = useRef({ dateRange: [] as DateRangeValue, targetName: '' });

  // 更新 ref
  useEffect(() => {
    filtersRef.current = { dateRange, targetName };
  }, [dateRange, targetName]);

  // 加载数据
  const fetchData = async () => {
    try {
      setLoading(true);
      const filters = filtersRef.current;
      const params: any = {};

      if (filters.dateRange && Array.isArray(filters.dateRange) && filters.dateRange.length === 2) {
        const start = dayjs(filters.dateRange[0] as any);
        const end = dayjs(filters.dateRange[1] as any);
        if (start.isValid() && end.isValid()) {
          params.startTime = Math.floor(start.unix());
          params.endTime = Math.floor(end.unix());
        }
      }
      if (filters.targetName) {
        params.targetName = filters.targetName;
      }

      const [latencyRes, targetsRes, historyRes] = await Promise.allSettled([
        monitorApi.getLatency(params),
        monitorApi.getTargets(),
        monitorApi.getLatencyHistory(params.startTime ? { startTime: params.startTime, endTime: params.endTime } : {}),
      ]);

      if (latencyRes.status === 'fulfilled' && latencyRes.value?.data) {
        setStats(latencyRes.value.data);
      }
      if (targetsRes.status === 'fulfilled' && targetsRes.value?.data) {
        const targetsData = targetsRes.value.data;
        setTargets(Array.isArray(targetsData) ? targetsData : (targetsData as any).list || []);
      }
      if (historyRes.status === 'fulfilled' && historyRes.value?.data) {
        const historyData = historyRes.value.data;
        setLatencyHistory(Array.isArray(historyData) ? historyData : (historyData as any).list || []);
      }
    } catch (error) {
      MessagePlugin.error('加载数据失败');
      console.error('Failed to fetch latency data:', error);
    } finally {
      setLoading(false);
    }
  };

  // 页面加载时获取数据
  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 延迟趋势图配置
  const getLatencyTrendOption = () => {
    if (latencyHistory.length > 0) {
      // 有历史数据时显示趋势图
      const times = latencyHistory.map((h) => dayjs(h.timestamp).format('HH:mm:ss'));
      const values = latencyHistory.map((h) => h.metricValue);

      return {
        tooltip: {
          trigger: 'axis',
        },
        grid: {
          left: '3%',
          right: '4%',
          bottom: '3%',
          containLabel: true,
        },
        xAxis: {
          type: 'category',
          boundaryGap: false,
          data: times,
        },
        yAxis: {
          type: 'value',
          name: '延迟 (秒)',
        },
        series: [
          {
            name: '延迟',
            type: 'line',
            smooth: true,
            data: values,
            areaStyle: { opacity: 0.3 },
            itemStyle: { color: '#0052D9' },
          },
        ],
      };
    }

    if (!stats) {
      return {
        title: {
          text: '暂无数据',
          left: 'center',
          top: 'center',
          textStyle: { color: '#999', fontSize: 14 },
        },
      };
    }

    // 使用统计数据生成简单的展示
    return {
      tooltip: {
        trigger: 'axis',
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        containLabel: true,
      },
      xAxis: {
        type: 'category',
        data: ['当前', '平均', '最小', '最大', 'P95', 'P99'],
      },
      yAxis: {
        type: 'value',
        name: '延迟 (秒)',
      },
      series: [
        {
          type: 'bar',
          data: [
            stats.currentDelay,
            stats.avgDelay,
            stats.minDelay,
            stats.maxDelay,
            stats.p95Delay,
            stats.p99Delay,
          ],
          itemStyle: {
            color: '#0052D9',
          },
        },
      ],
    };
  };

  // 刷新
  const handleRefresh = () => {
    fetchData();
  };

  // 重置
  const handleReset = () => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 23, 59, 59);
    setDateRange([start, end]);
    setTargetName('');
    filtersRef.current = { dateRange: [start, end], targetName: '' };
    setTimeout(() => fetchData(), 0);
  };

  return (
    <div className="monitor-latency">
      {/* 筛选区域 */}
      <Card className="filter-card">
        <div className="filter-row">
          <div className="filter-item">
            <span className="label">时间范围：</span>
            <DateRangePicker
              value={dateRange}
              onChange={setDateRange}
              placeholder="选择时间范围"
              style={{ width: 280 }}
            />
          </div>
          <div className="filter-item">
            <span className="label">目标：</span>
            <Select
              value={targetName}
              onChange={(val: SelectValue) => setTargetName(val as string)}
              placeholder="全部"
              clearable
              style={{ width: 200 }}
              options={targets.map((t) => ({
                label: t.name,
                value: t.name,
              }))}
            />
          </div>
          <div className="filter-actions">
            <Button theme="primary" onClick={handleRefresh}>
              <SearchIcon /> 查询
            </Button>
            <Button variant="outline" onClick={handleReset}>
              重置
            </Button>
          </div>
        </div>
      </Card>

      {/* 统计概览 */}
      <Card className="stats-card">
        <Row gutter={24}>
          <Col span={4}>
            <Statistic
              title="当前延迟"
              value={stats?.currentDelay || 0}
              suffix="秒"
            />
          </Col>
          <Col span={4}>
            <Statistic title="平均延迟" value={stats?.avgDelay || 0} suffix="秒" />
          </Col>
          <Col span={4}>
            <Statistic title="最小延迟" value={stats?.minDelay || 0} suffix="秒" />
          </Col>
          <Col span={4}>
            <Statistic title="最大延迟" value={stats?.maxDelay || 0} suffix="秒" />
          </Col>
          <Col span={4}>
            <Statistic title="P95" value={stats?.p95Delay || 0} suffix="秒" />
          </Col>
          <Col span={4}>
            <Statistic title="P99" value={stats?.p99Delay || 0} suffix="秒" />
          </Col>
        </Row>
      </Card>

      {/* 图表区域 */}
      <Row gutter={16} className="chart-row">
        <Col span={12}>
          <Card title="延迟统计" className="chart-card">
            <ReactECharts
              option={getLatencyTrendOption()}
              style={{ height: 350 }}
              notMerge
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Latency;

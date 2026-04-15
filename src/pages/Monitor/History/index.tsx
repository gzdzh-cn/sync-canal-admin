/**
 * 历史轨迹页面
 */
import React, { useEffect, useState, useRef } from 'react';
import {
  Card,
  Table,
  Tag,
  DateRangePicker,
  Select,
  Button,
  Input,
  MessagePlugin,
  Row,
  Col,
} from 'tdesign-react';
import type { DateRangeValue } from 'tdesign-react/es/date-picker/type';
import type { SelectValue } from 'tdesign-react/es/select';
import type { PageInfo } from 'tdesign-react/es/pagination';
import { SearchIcon, RefreshIcon } from 'tdesign-icons-react';
import dayjs from 'dayjs';
import * as monitorApi from '../../../services/monitor';
import type { SyncEvent, SyncPosition, TargetStatus, EventQuery, PositionHistory } from '../../../types/monitor';
import './index.less';

const History: React.FC = () => {
  const [events, setEvents] = useState<SyncEvent[]>([]);
  const [positions, setPositions] = useState<SyncPosition[]>([]);
  const [positionHistory, setPositionHistory] = useState<PositionHistory[]>([]);
  const [targets, setTargets] = useState<TargetStatus[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [current, setCurrent] = useState(1);
  const [pageSize, setPageSize] = useState(50);

  // 筛选条件 - 默认最近7天
  const [dateRange, setDateRange] = useState<DateRangeValue>(() => {
    const end = new Date();
    const start = new Date(end.getTime() - 7 * 86400000); // 最近7天
    return [start, end];
  });
  const [eventType, setEventType] = useState<string>('');
  const [tableName, setTableName] = useState<string>('');

  // 使用 ref 保存筛选条件，用于查询时获取最新值
  const filtersRef = useRef({ dateRange: [] as DateRangeValue, eventType: '', tableName: '' });

  // 初始化 ref 的默认日期
  useEffect(() => {
    const end = new Date();
    const start = new Date(end.getTime() - 7 * 86400000);
    filtersRef.current = { dateRange: [start, end], eventType: '', tableName: '' };
  }, []);

  // 更新 ref
  useEffect(() => {
    filtersRef.current = { dateRange, eventType, tableName };
  }, [dateRange, eventType, tableName]);

  // 加载数据
  const fetchData = async (resetPage = false) => {
    try {
      setLoading(true);
      const page = resetPage ? 1 : current;
      if (resetPage) setCurrent(1);

      const query: EventQuery = {
        page,
        pageSize,
      };

      const filters = filtersRef.current;
      if (filters.dateRange && Array.isArray(filters.dateRange) && filters.dateRange.length === 2) {
        const start = dayjs(filters.dateRange[0] as any);
        const end = dayjs(filters.dateRange[1] as any);
        if (start.isValid() && end.isValid()) {
          query.startTime = Math.floor(start.unix());
          query.endTime = Math.floor(end.unix());
        }
      }
      if (filters.eventType) query.eventType = filters.eventType;
      if (filters.tableName) query.tableName = filters.tableName;

      const [eventsRes, positionRes, targetsRes, positionHistoryRes] = await Promise.allSettled([
        monitorApi.getEvents(query),
        monitorApi.getPosition(),
        monitorApi.getTargets(),
        monitorApi.getPositionHistory(query.startTime ? { start: query.startTime, end: query.endTime } : {}),
      ]);

      if (eventsRes.status === 'fulfilled' && eventsRes.value?.data) {
        const data = eventsRes.value.data;
        setEvents(data.list || []);
        setTotal(data.total || 0);
      }
      if (positionRes.status === 'fulfilled' && positionRes.value?.data) {
        const posData = positionRes.value.data;
        // position 返回 ServiceStatus 对象，提取位置信息
        if (posData.binlogFile) {
          setPositions([{
            timestamp: new Date().toISOString(),
            targetName: 'main',
            binlogFile: posData.binlogFile,
            binlogPos: posData.binlogPos,
            gtid: posData.gtid || '',
            delaySeconds: posData.delaySeconds || 0,
          }]);
        } else {
          setPositions([]);
        }
      }
      if (targetsRes.status === 'fulfilled' && targetsRes.value?.data) {
        const targetsData = targetsRes.value.data;
        setTargets(Array.isArray(targetsData) ? targetsData : (targetsData as any).list || []);
      }
      if (positionHistoryRes.status === 'fulfilled' && positionHistoryRes.value?.data) {
        const historyData = positionHistoryRes.value.data;
        setPositionHistory(Array.isArray(historyData) ? historyData : (historyData as any).list || []);
      }
    } catch (error) {
      MessagePlugin.error('加载数据失败');
      console.error('Failed to fetch history data:', error);
    } finally {
      setLoading(false);
    }
  };

  // 页面加载时获取数据
  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 查询
  const handleSearch = () => {
    fetchData(true);
  };

  // 刷新
  const handleRefresh = () => {
    fetchData();
  };

  // 重置
  const handleReset = () => {
    const end = new Date();
    const start = new Date(end.getTime() - 7 * 86400000);
    setDateRange([start, end]);
    setEventType('');
    setTableName('');
    setCurrent(1);
    // 重置后更新 ref，并在下一个 tick 查询
    filtersRef.current = { dateRange: [start, end], eventType: '', tableName: '' };
    setTimeout(() => fetchData(true), 0);
  };

  // 表格列定义
  const columns = [
    {
      title: '时间',
      colKey: 'timestamp',
      width: 180,
      cell: ({ row }: any) => dayjs(row.timestamp).format('YYYY-MM-DD HH:mm:ss'),
    },
    {
      title: '类型',
      colKey: 'eventType',
      width: 80,
      cell: ({ row }: any) => {
        const typeMap: Record<string, { color: string; text: string }> = {
          INSERT: { color: 'success', text: '插入' },
          UPDATE: { color: 'warning', text: '更新' },
          DELETE: { color: 'error', text: '删除' },
        };
        const t = typeMap[row.eventType] || { color: 'default', text: row.eventType };
        return <Tag size="small" theme={t.color as any}>{t.text}</Tag>;
      },
    },
    {
      title: '目标.表',
      colKey: 'tableName',
      width: 200,
      cell: ({ row }: any) => `${row.targetName}.${row.tableName}`,
    },
    {
      title: 'Binlog',
      colKey: 'binlogFile',
      width: 180,
      cell: ({ row }: any) => `${row.binlogFile}:${row.binlogPos}`,
    },
    {
      title: '行数',
      colKey: 'rowsCount',
      width: 80,
    },
    {
      title: '耗时',
      colKey: 'durationMs',
      width: 80,
      cell: ({ row }: any) => `${row.durationMs}ms`,
    },
    {
      title: '状态',
      colKey: 'success',
      width: 80,
      cell: ({ row }: any) => (
        <Tag size="small" theme={row.success ? 'success' : 'error'}>
          {row.success ? '成功' : '失败'}
        </Tag>
      ),
    },
  ];

  // 格式化位置信息
  const formatPosition = (pos: SyncPosition) => {
    if (pos.gtid) {
      return `GTID: ${pos.gtid}`;
    }
    return `${pos.binlogFile}:${pos.binlogPos}`;
  };

  return (
    <div className="monitor-history">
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
            <span className="label">类型：</span>
            <Select
              value={eventType}
              onChange={(val: SelectValue) => setEventType(val as string)}
              placeholder="全部"
              clearable
              style={{ width: 120 }}
              options={[
                { label: '插入', value: 'INSERT' },
                { label: '更新', value: 'UPDATE' },
                { label: '删除', value: 'DELETE' },
              ]}
            />
          </div>
          <div className="filter-item">
            <span className="label">表：</span>
            <Input
              value={tableName}
              onChange={setTableName}
              placeholder="表名"
              style={{ width: 150 }}
            />
          </div>
          <div className="filter-actions">
            <Button theme="primary" onClick={handleSearch}>
              <SearchIcon /> 查询
            </Button>
            <Button variant="outline" onClick={handleReset}>
              重置
            </Button>
          </div>
        </div>
      </Card>

      <Row gutter={16}>
        {/* 同步位置 */}
        <Col span={3}>
          <Card title="同步位置" className="position-card">
            <div className="position-list">
              {positions.map((pos) => (
                <div key={pos.targetName} className="position-item">
                  <div className="target-name">{pos.targetName}</div>
                  <div className="position-value">{formatPosition(pos)}</div>
                  <div className="position-time">
                    延迟: {pos.delaySeconds}秒
                  </div>
                </div>
              ))}
              {positions.length === 0 && (
                <div className="no-data">暂无位置信息</div>
              )}
            </div>
          </Card>
        </Col>

        {/* 事件时间轴 */}
        <Col span={9}>
          <Card
            title="事件轨迹"
            className="timeline-card"
            extra={
              <Button variant="text" size="small" onClick={handleRefresh}>
                <RefreshIcon /> 刷新
              </Button>
            }
          >
            <Table
              data={events}
              columns={columns}
              rowKey={(row: SyncEvent, index: number) => `${row.timestamp}-${index}`}
              loading={loading}
              size="small"
              pagination={{
                current,
                pageSize,
                total,
                onChange: (pageInfo: PageInfo) => {
                  setCurrent(pageInfo.current);
                  setPageSize(pageInfo.pageSize);
                  // 分页变化后触发查询
                  setTimeout(() => fetchData(), 0);
                },
              }}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default History;

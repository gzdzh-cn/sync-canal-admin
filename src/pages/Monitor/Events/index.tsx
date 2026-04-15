/**
 * 事件监控页面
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
  Drawer,
  Descriptions,
} from 'tdesign-react';
import type { DateRangeValue } from 'tdesign-react/es/date-picker/type';
import type { SelectValue } from 'tdesign-react/es/select';
import type { PageInfo } from 'tdesign-react/es/pagination';
import { SearchIcon, RefreshIcon } from 'tdesign-icons-react';
import dayjs from 'dayjs';
import * as monitorApi from '../../../services/monitor';
import type { SyncEvent, EventQuery, EventStats } from '../../../types/monitor';
import './index.less';

const DescriptionsItem = Descriptions.DescriptionsItem;

const Events: React.FC = () => {
  const [events, setEvents] = useState<SyncEvent[]>([]);
  const [stats, setStats] = useState<EventStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [current, setCurrent] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [detailVisible, setDetailVisible] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<SyncEvent | null>(null);

  // 筛选条件 - 默认当天到明天
  const [dateRange, setDateRange] = useState<DateRangeValue>(() => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 23, 59, 59);
    return [start, end];
  });
  const [targetName, setTargetName] = useState<string>('');
  const [tableName, setTableName] = useState<string>('');
  const [eventType, setEventType] = useState<string>('');

  // 使用 ref 保存筛选条件，用于查询时获取最新值
  const filtersRef = useRef({ dateRange: [] as DateRangeValue, targetName: '', tableName: '', eventType: '' });

  // 初始化 ref 的默认日期
  useEffect(() => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 23, 59, 59);
    filtersRef.current = { dateRange: [start, end], targetName: '', tableName: '', eventType: '' };
  }, []);

  // 更新 ref
  useEffect(() => {
    filtersRef.current = { dateRange, targetName, tableName, eventType };
  }, [dateRange, targetName, tableName, eventType]);

  // 加载事件列表
  const fetchEvents = async (resetPage = false) => {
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
      if (filters.targetName) query.targetName = filters.targetName;
      if (filters.tableName) query.tableName = filters.tableName;
      if (filters.eventType) query.eventType = filters.eventType;

      const [eventsRes, statsRes] = await Promise.allSettled([
        monitorApi.getEvents(query),
        monitorApi.getEventStats({
          startTime: query.startTime,
          endTime: query.endTime,
        }),
      ]);

      if (eventsRes.status === 'fulfilled' && eventsRes.value?.data) {
        const data = eventsRes.value.data;
        setEvents(data.list || []);
        setTotal(data.total || 0);
      }
      if (statsRes.status === 'fulfilled' && statsRes.value?.data) {
        setStats(statsRes.value.data);
      }
    } catch (error) {
      MessagePlugin.error('加载事件数据失败');
      console.error('Failed to fetch events:', error);
    } finally {
      setLoading(false);
    }
  };

  // 页面加载时获取数据
  useEffect(() => {
    fetchEvents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 查看详情
  const handleViewDetail = (event: SyncEvent) => {
    setSelectedEvent(event);
    setDetailVisible(true);
  };

  // 刷新/查询
  const handleRefresh = () => {
    fetchEvents(true);
  };

  // 重置筛选
  const handleReset = () => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 23, 59, 59);
    setDateRange([start, end]);
    setTargetName('');
    setTableName('');
    setEventType('');
    setCurrent(1);
    // 重置后更新 ref，并在下一个 tick 查询
    filtersRef.current = { dateRange: [start, end], targetName: '', tableName: '', eventType: '' };
    setTimeout(() => fetchEvents(true), 0);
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
      width: 100,
      cell: ({ row }: any) => {
        const typeMap: Record<string, { color: string; text: string }> = {
          INSERT: { color: 'success', text: '插入' },
          UPDATE: { color: 'warning', text: '更新' },
          DELETE: { color: 'danger', text: '删除' },
        };
        const t = typeMap[row.eventType] || { color: 'default', text: row.eventType };
        return <Tag theme={t.color as any}>{t.text}</Tag>;
      },
    },
    {
      title: '目标',
      colKey: 'targetName',
      width: 150,
    },
    {
      title: '表',
      colKey: 'tableName',
      width: 150,
    },
    {
      title: '影响行数',
      colKey: 'rowsCount',
      width: 100,
    },
    {
      title: '耗时',
      colKey: 'durationMs',
      width: 100,
      cell: ({ row }: any) => `${row.durationMs}ms`,
    },
    {
      title: '状态',
      colKey: 'success',
      width: 100,
      cell: ({ row }: any) => (
        <Tag theme={row.success ? 'success' : 'danger'}>
          {row.success ? '成功' : '失败'}
        </Tag>
      ),
    },
    {
      title: '操作',
      colKey: 'actions',
      width: 100,
      cell: ({ row }: any) => (
        <Button
          variant="text"
          theme="primary"
          size="small"
          onClick={() => handleViewDetail(row)}
        >
          详情
        </Button>
      ),
    },
  ];

  return (
    <div className="monitor-events">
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
            <Input
              value={targetName}
              onChange={setTargetName}
              placeholder="目标名称"
              style={{ width: 150 }}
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
        <div className="stats-row">
          <div className="stat-item">
            <span className="label">INSERT</span>
            <span className="value">{stats?.totalInsert || 0}</span>
          </div>
          <div className="stat-item">
            <span className="label">UPDATE</span>
            <span className="value">{stats?.totalUpdate || 0}</span>
          </div>
          <div className="stat-item">
            <span className="label">DELETE</span>
            <span className="value">{stats?.totalDelete || 0}</span>
          </div>
          <div className="stat-item">
            <span className="label">总行数</span>
            <span className="value">{stats?.totalRows || 0}</span>
          </div>
          <div className="stat-item">
            <span className="label">平均耗时</span>
            <span className="value">{stats?.avgDuration || 0}ms</span>
          </div>
        </div>
      </Card>

      {/* 事件列表 */}
      <Card className="table-card">
        <div className="table-header">
          <span className="title">事件列表</span>
          <Button variant="text" onClick={handleRefresh}>
            <RefreshIcon /> 刷新
          </Button>
        </div>
        <Table
          data={events}
          columns={columns}
          rowKey={((row: SyncEvent, index: number) => `${row.timestamp}-${row.tableName}-${row.eventType}-${index}`) as unknown as string}
          loading={loading}
          pagination={{
            current,
            pageSize,
            total,
            onChange: (pageInfo: PageInfo) => {
              setCurrent(pageInfo.current);
              setPageSize(pageInfo.pageSize);
              // 分页变化后触发查询
              setTimeout(() => fetchEvents(), 0);
            },
          }}
        />
      </Card>

      {/* 详情抽屉 */}
      <Drawer
        visible={detailVisible}
        onClose={() => setDetailVisible(false)}
        header="事件详情"
        size="large"
      >
        {selectedEvent && (
          <Descriptions>
            <DescriptionsItem label="时间">
              {dayjs(selectedEvent.timestamp).format('YYYY-MM-DD HH:mm:ss')}
            </DescriptionsItem>
            <DescriptionsItem label="类型">{selectedEvent.eventType}</DescriptionsItem>
            <DescriptionsItem label="目标">{selectedEvent.targetName}</DescriptionsItem>
            <DescriptionsItem label="表">{selectedEvent.tableName}</DescriptionsItem>
            <DescriptionsItem label="影响行数">{selectedEvent.rowsCount}</DescriptionsItem>
            <DescriptionsItem label="Binlog">{selectedEvent.binlogFile}:{selectedEvent.binlogPos}</DescriptionsItem>
            <DescriptionsItem label="耗时">{selectedEvent.durationMs}ms</DescriptionsItem>
            <DescriptionsItem label="状态">
              {selectedEvent.success ? '成功' : '失败'}
            </DescriptionsItem>
          </Descriptions>
        )}
      </Drawer>
    </div>
  );
};

export default Events;

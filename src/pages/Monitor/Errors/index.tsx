/**
 * 错误排查页面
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
import type { SyncError, ErrorQuery, ErrorStats } from '../../../types/monitor';
import './index.less';

const DescriptionsItem = Descriptions.DescriptionsItem;

const Errors: React.FC = () => {
  const [errors, setErrors] = useState<SyncError[]>([]);
  const [stats, setStats] = useState<ErrorStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [current, setCurrent] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [detailVisible, setDetailVisible] = useState(false);
  const [selectedError, setSelectedError] = useState<SyncError | null>(null);

  // 筛选条件 - 默认当天凌晨到第二天凌晨
  const [dateRange, setDateRange] = useState<DateRangeValue>(() => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 23, 59, 59);
    return [start, end];
  });
  const [level, setLevel] = useState<string>('');
  const [targetName, setTargetName] = useState<string>('');
  const [tableName, setTableName] = useState<string>('');

  // 使用 ref 保存筛选条件，用于查询时获取最新值
  const filtersRef = useRef({ dateRange: [] as DateRangeValue, level: '', targetName: '', tableName: '' });

  // 初始化 ref 的默认日期
  useEffect(() => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 23, 59, 59);
    filtersRef.current = { dateRange: [start, end], level: '', targetName: '', tableName: '' };
  }, []);

  // 更新 ref
  useEffect(() => {
    filtersRef.current = { dateRange, level, targetName, tableName };
  }, [dateRange, level, targetName, tableName]);

  // 加载错误列表
  const fetchErrors = async (resetPage = false) => {
    try {
      setLoading(true);
      const page = resetPage ? 1 : current;
      if (resetPage) setCurrent(1);

      const query: ErrorQuery = {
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
      if (filters.level) query.level = filters.level;
      if (filters.targetName) query.targetName = filters.targetName;
      if (filters.tableName) query.tableName = filters.tableName;

      const [errorsRes, statsRes] = await Promise.allSettled([
        monitorApi.getErrors(query),
        monitorApi.getErrorStats({
          startTime: query.startTime,
          endTime: query.endTime,
        }),
      ]);

      if (errorsRes.status === 'fulfilled' && errorsRes.value?.data) {
        const data = errorsRes.value.data;
        setErrors(data.list || []);
        setTotal(data.total || 0);
      }
      if (statsRes.status === 'fulfilled' && statsRes.value?.data) {
        setStats(statsRes.value.data);
      }
    } catch (error) {
      MessagePlugin.error('加载错误数据失败');
      console.error('Failed to fetch errors:', error);
    } finally {
      setLoading(false);
    }
  };

  // 页面加载时获取数据
  useEffect(() => {
    fetchErrors();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 查看详情
  const handleViewDetail = (error: SyncError) => {
    setSelectedError(error);
    setDetailVisible(true);
  };

  // 查询
  const handleSearch = () => {
    fetchErrors(true);
  };

  // 刷新
  const handleRefresh = () => {
    fetchErrors();
  };

  // 重置筛选
  const handleReset = () => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 23, 59, 59);
    setDateRange([start, end]);
    setLevel('');
    setTargetName('');
    setTableName('');
    setCurrent(1);
    // 重置后更新 ref，并在下一个 tick 查询
    filtersRef.current = { dateRange: [start, end], level: '', targetName: '', tableName: '' };
    setTimeout(() => fetchErrors(true), 0);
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
      title: '级别',
      colKey: 'level',
      width: 100,
      cell: ({ row }: any) => (
        <Tag theme={row.level === 'ERROR' ? 'danger' : 'warning'}>
          {row.level}
        </Tag>
      ),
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
      title: '错误信息',
      colKey: 'message',
      width: 300,
      cell: ({ row }: any) => (
        <div className="error-message" title={row.message}>
          {row.message.length > 50 ? `${row.message.slice(0, 50)}...` : row.message}
        </div>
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
    <div className="monitor-errors">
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
            <span className="label">级别：</span>
            <Select
              value={level}
              onChange={(val: SelectValue) => setLevel(val as string)}
              placeholder="全部"
              clearable
              style={{ width: 120 }}
              options={[
                { label: 'ERROR', value: 'ERROR' },
                { label: 'WARNING', value: 'WARNING' },
              ]}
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

      {/* 统计概览 */}
      <Card className="stats-card">
        <div className="stats-row">
          <div className="stat-item">
            <span className="label">总错误</span>
            <span className="value">{stats?.totalErrors || 0}</span>
          </div>
          <div className="stat-item warning">
            <span className="label">总警告</span>
            <span className="value">{stats?.totalWarnings || 0}</span>
          </div>
        </div>
      </Card>

      {/* 错误列表 */}
      <Card className="table-card">
        <div className="table-header">
          <span className="title">错误列表</span>
          <Button variant="text" onClick={handleRefresh}>
            <RefreshIcon /> 刷新
          </Button>
        </div>
        <Table
          data={errors}
          columns={columns}
          rowKey={(row: SyncError, index: number) => `${row.timestamp}-${row.targetName}-${index}`}
          loading={loading}
          pagination={{
            current,
            pageSize,
            total,
            onChange: (pageInfo: PageInfo) => {
              setCurrent(pageInfo.current);
              setPageSize(pageInfo.pageSize);
              // 分页变化后触发查询
              setTimeout(() => fetchErrors(), 0);
            },
          }}
        />
      </Card>

      {/* 详情抽屉 */}
      <Drawer
        visible={detailVisible}
        onClose={() => setDetailVisible(false)}
        header="错误详情"
        size="large"
      >
        {selectedError && (
          <div className="error-detail">
            <Descriptions>
              <DescriptionsItem label="时间">
                {dayjs(selectedError.timestamp).format('YYYY-MM-DD HH:mm:ss')}
              </DescriptionsItem>
              <DescriptionsItem label="级别">
                <Tag theme={selectedError.level === 'ERROR' ? 'danger' : 'warning'}>
                  {selectedError.level}
                </Tag>
              </DescriptionsItem>
              <DescriptionsItem label="目标">{selectedError.targetName}</DescriptionsItem>
              <DescriptionsItem label="表">{selectedError.tableName}</DescriptionsItem>
            </Descriptions>

            <div className="error-section">
              <h4>错误信息</h4>
              <pre className="error-message">{selectedError.message}</pre>
            </div>

            {selectedError.stackTrace && (
              <div className="error-section">
                <h4>堆栈信息</h4>
                <pre className="stack-trace">{selectedError.stackTrace}</pre>
              </div>
            )}
          </div>
        )}
      </Drawer>
    </div>
  );
};

export default Errors;

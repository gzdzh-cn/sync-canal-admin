/**
 * 监控系统类型定义 - 与后端 entity 对应
 */

// 服务状态
export interface ServiceStatus {
  status: string;        // running, stopped, error
  version: string;       // 服务版本
  startTime: string;     // 启动时间 (ISO 8601)
  uptime: number;        // 运行时长(秒)
  binlogFile: string;    // 当前binlog文件
  binlogPos: number;     // 当前binlog位置
  gtid: string;          // GTID
  delaySeconds: number;  // 同步延迟(秒)
  qps: number;           // 每秒查询数
  tps: number;           // 每秒事务数
  targets?: TargetStatus[]; // SSE 返回时可能包含
}

// 目标状态
export interface TargetStatus {
  name: string;          // 目标名称
  type: string;          // clickhouse, elasticsearch, mysql
  status: string;        // connected, disconnected, error
  lastSyncTime: string;  // 最后同步时间 (ISO 8601)
  totalEvents: number;   // 总事件数
  totalErrors: number;   // 总错误数
  lastError: string;     // 最后错误信息
  isEnabled: boolean;    // 是否启用
}

// 同步事件
export interface SyncEvent {
  timestamp: string;     // 事件时间 (ISO 8601)
  eventType: string;     // INSERT, UPDATE, DELETE
  targetName: string;    // 目标名称
  tableName: string;     // 表名
  rowsCount: number;     // 影响行数
  binlogFile: string;    // binlog文件
  binlogPos: number;     // binlog位置
  durationMs: number;    // 处理耗时(ms)
  success: boolean;      // 是否成功
  errorMsg: string;      // 错误信息
}

// 同步错误
export interface SyncError {
  timestamp: string;     // 错误时间 (ISO 8601)
  level: string;         // ERROR, WARNING
  targetName: string;    // 目标名称
  tableName: string;     // 表名
  message: string;       // 错误消息
  stackTrace: string;    // 堆栈信息
  rawData: string;       // 原始数据JSON
  retryCount: number;    // 重试次数
}

// 同步位置
export interface SyncPosition {
  timestamp: string;     // 记录时间 (ISO 8601)
  targetName: string;    // 目标名称
  binlogFile: string;    // binlog文件
  binlogPos: number;     // binlog位置
  gtid: string;          // GTID
  delaySeconds: number;  // 延迟秒数
}

// 同步指标
export interface SyncMetric {
  timestamp: string;     // 指标时间 (ISO 8601)
  metricName: string;    // 指标名称
  metricValue: number;   // 指标值
  targetName: string;    // 目标名称
  tableName: string;     // 表名
  tags: Record<string, string>; // 额外标签
}

// 事件统计
export interface EventStats {
  totalInsert: number;   // 总INSERT数
  totalUpdate: number;   // 总UPDATE数
  totalDelete: number;   // 总DELETE数
  totalRows: number;     // 总行数
  totalErrors: number;   // 总错误数
  avgDuration: number;   // 平均耗时(ms)
  maxDuration: number;   // 最大耗时(ms)
  minDuration: number;   // 最小耗时(ms)
}

// 延迟统计
export interface LatencyStats {
  currentDelay: number;  // 当前延迟(秒)
  maxDelay: number;      // 最大延迟(秒)
  minDelay: number;      // 最小延迟(秒)
  avgDelay: number;      // 平均延迟(秒)
  p95Delay: number;      // P95延迟(秒)
  p99Delay: number;      // P99延迟(秒)
}

// 错误统计
export interface ErrorStats {
  totalErrors: number;           // 总错误数
  totalWarnings: number;         // 总警告数
  byLevel: Record<string, number>;  // 按级别统计
  byTarget: Record<string, number>; // 按目标统计
  byTable: Record<string, number>;  // 按表统计
}

// 位置历史
export interface PositionHistory {
  timestamp: string;     // 时间点 (ISO 8601)
  binlogFile: string;    // binlog文件
  binlogPos: number;     // binlog位置
  delaySeconds: number;  // 延迟秒数
}

// 指标历史
export interface MetricHistory {
  timestamp: string;     // 时间点 (ISO 8601)
  metricName: string;    // 指标名称
  metricValue: number;   // 指标值
}

// 健康检查
export interface HealthCheck {
  status: string;        // healthy, unhealthy, degraded
  checks: Record<string, Check>; // 各项检查结果
  lastChecked: string;   // 最后检查时间 (ISO 8601)
}

// 单项检查结果
export interface Check {
  status: string;   // ok, error, warning
  message: string;  // 检查消息
  latency: number;  // 响应延迟(ms)
}

// 监控配置
export interface MonitorConfig {
  enabled: boolean;
  historyDays: number;
  collectPeriod: number;
  maxEvents: number;
  maxErrors: number;
  clickhouse?: ClickHouseConfig;
}

// ClickHouse 配置
export interface ClickHouseConfig {
  host: string;
  port: number;
  database: string;
}

// 查询参数
export interface EventQuery {
  startTime?: number;    // Unix 时间戳
  endTime?: number;      // Unix 时间戳
  targetName?: string;
  tableName?: string;
  eventType?: string;
  page?: number;
  pageSize?: number;
}

export interface ErrorQuery {
  startTime?: number;    // Unix 时间戳
  endTime?: number;      // Unix 时间戳
  level?: string;
  targetName?: string;
  tableName?: string;
  keyword?: string;
  page?: number;
  pageSize?: number;
}

// API 响应
export interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
}

// 分页响应
export interface PageResponse<T> {
  list: T[];
  total: number;
}

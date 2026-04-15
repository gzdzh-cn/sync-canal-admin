/**
 * 监控 API 服务
 */
import request from '../utils/request';
import type {
  ServiceStatus,
  TargetStatus,
  SyncEvent,
  SyncError,
  SyncPosition,
  SyncMetric,
  LatencyStats,
  EventStats,
  ErrorStats,
  HealthCheck,
  MonitorConfig,
  EventQuery,
  ErrorQuery,
  ApiResponse,
  PageResponse,
  PositionHistory,
} from '../types/monitor';

const BASE_URL = '/monitor';

// 获取服务状态
export async function getStatus(): Promise<ApiResponse<ServiceStatus>> {
  return request.get(`${BASE_URL}/status`);
}

// 健康检查
export async function getHealth(): Promise<ApiResponse<HealthCheck>> {
  return request.get(`${BASE_URL}/health`);
}

// 获取实时指标
export async function getMetrics(params?: {
  startTime?: number;
  endTime?: number;
}): Promise<ApiResponse<SyncMetric[]>> {
  return request.get(`${BASE_URL}/metrics`, { params });
}

// 获取同步事件列表
export async function getEvents(
  query: EventQuery,
): Promise<ApiResponse<PageResponse<SyncEvent>>> {
  return request.get(`${BASE_URL}/events`, { params: query });
}

// 获取事件统计
export async function getEventStats(params?: {
  startTime?: number;
  endTime?: number;
}): Promise<ApiResponse<EventStats>> {
  // 转换参数名：前端 startTime/endTime -> 后端 start/end
  const queryParams: Record<string, number> = {};
  if (params?.startTime) queryParams.start = params.startTime;
  if (params?.endTime) queryParams.end = params.endTime;
  return request.get(`${BASE_URL}/events/stats`, { params: queryParams });
}

// 获取错误列表
export async function getErrors(
  query: ErrorQuery,
): Promise<ApiResponse<PageResponse<SyncError>>> {
  return request.get(`${BASE_URL}/errors`, { params: query });
}

// 获取错误统计
export async function getErrorStats(params?: {
  startTime?: number;
  endTime?: number;
}): Promise<ApiResponse<ErrorStats>> {
  return request.get(`${BASE_URL}/errors/stats`, { params });
}

// 标记错误已解决
export async function resolveError(id: number): Promise<ApiResponse<void>> {
  return request.post(`${BASE_URL}/errors/${id}/resolve`);
}

// 获取同步位置
export async function getPosition(): Promise<ApiResponse<SyncPosition[]>> {
  return request.get(`${BASE_URL}/position`);
}

// 获取位置历史
export async function getPositionHistory(params?: {
  start?: number;
  end?: number;
}): Promise<ApiResponse<{ list: PositionHistory[] }>> {
  return request.get(`${BASE_URL}/position/history`, { params });
}

// 获取延迟统计
export async function getLatency(params?: {
  startTime?: number;
  endTime?: number;
  targetName?: string;
}): Promise<ApiResponse<LatencyStats>> {
  const queryParams: Record<string, number | string> = {};
  if (params?.startTime) queryParams.startTime = params.startTime;
  if (params?.endTime) queryParams.endTime = params.endTime;
  if (params?.targetName) queryParams.targetName = params.targetName;
  return request.get(`${BASE_URL}/latency`, { params: queryParams });
}

// 获取延迟历史
export async function getLatencyHistory(params?: {
  startTime?: number;
  endTime?: number;
}): Promise<ApiResponse<{ list: { timestamp: string; metricValue: number }[] }>> {
  const queryParams: Record<string, number> = {};
  if (params?.startTime) queryParams.start = params.startTime;
  if (params?.endTime) queryParams.end = params.endTime;
  return request.get(`${BASE_URL}/latency/history`, { params: queryParams });
}

// 获取目标状态列表
export async function getTargets(): Promise<ApiResponse<TargetStatus[]>> {
  return request.get(`${BASE_URL}/targets`);
}

// 获取监控配置
export async function getConfig(): Promise<ApiResponse<MonitorConfig>> {
  return request.get(`${BASE_URL}/config`);
}

// 更新监控配置
export async function updateConfig(
  config: Partial<MonitorConfig>,
): Promise<ApiResponse<{ success: boolean }>> {
  return request.post(`${BASE_URL}/config`, config);
}

// 创建 SSE 连接
export function createMonitorStream(
  onMessage: (data: ServiceStatus) => void,
  onError?: (error: Event) => void,
): EventSource {
  // SSE 需要使用完整路径，通过 Vite 代理转发
  const url = `/api${BASE_URL}/stream`;
  const eventSource = new EventSource(url);

  eventSource.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      onMessage(data);
    } catch (e) {
      console.error('Failed to parse SSE data:', e);
    }
  };

  eventSource.onerror = (error) => {
    console.error('SSE connection error:', error);
    onError?.(error);
  };

  return eventSource;
}

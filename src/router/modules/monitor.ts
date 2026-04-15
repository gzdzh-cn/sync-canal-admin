import { lazy } from 'react';
import {
  DashboardIcon,
  FileIcon,
  TimeIcon,
  ErrorCircleIcon,
  HistoryIcon,
  SettingIcon,
  ChartIcon,
} from 'tdesign-icons-react';
import { IRouter } from '../index';

const monitor: IRouter[] = [
  {
    path: '/monitor',
    meta: {
      title: '监控中心',
      Icon: ChartIcon,
    },
    children: [
      {
        path: 'dashboard',
        Component: lazy(() => import('pages/Monitor/Dashboard')),
        meta: {
          title: '概览',
        },
      },
      {
        path: 'events',
        Component: lazy(() => import('pages/Monitor/Events')),
        meta: {
          title: '事件监控',
        },
      },
      {
        path: 'latency',
        Component: lazy(() => import('pages/Monitor/Latency')),
        meta: {
          title: '延迟分析',
        },
      },
      {
        path: 'errors',
        Component: lazy(() => import('pages/Monitor/Errors')),
        meta: {
          title: '错误排查',
        },
      },
      {
        path: 'history',
        Component: lazy(() => import('pages/Monitor/History')),
        meta: {
          title: '历史轨迹',
        },
      },
      {
        path: 'config',
        Component: lazy(() => import('pages/Monitor/Config')),
        meta: {
          title: '配置管理',
        },
      },
    ],
  },
];

export default monitor;

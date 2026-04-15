import React, { memo, useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Menu, MenuValue } from 'tdesign-react';
import router, { IRouter } from 'router';
import { resolve } from 'utils/path';
import { useAppSelector, useAppDispatch } from 'modules/store';
import { selectGlobal, toggleMenu } from 'modules/global';
import MenuLogo from './MenuLogo';
import Style from './Menu.module.less';

const { SubMenu, MenuItem, HeadMenu } = Menu;

// localStorage key for expanded submenus
const EXPANDED_MENU_KEY = 'menu_expanded';

// 获取当前路径所属的父菜单路径
const getParentPath = (pathname: string, menu: IRouter[], parentPath = ''): string | null => {
  for (const item of menu) {
    const { children, path } = item;
    const routerPath = resolve(parentPath, path);

    if (pathname.startsWith(routerPath)) {
      if (children && children.length > 0) {
        // 检查是否是子路由
        const childMatch = getParentPath(pathname, children, routerPath);
        if (childMatch) {
          return childMatch;
        }
        // 如果当前路径匹配这个父菜单，返回父菜单路径
        if (pathname !== routerPath) {
          return routerPath;
        }
      }
    }
  }
  return null;
};

interface IMenuProps {
  showLogo?: boolean;
  showOperation?: boolean;
}

const renderMenuItems = (menu: IRouter[], parentPath = '') => {
  const navigate = useNavigate();
  return menu.map((item) => {
    const { children, meta, path } = item;

    if (!meta || meta?.hidden === true) {
      // 无meta信息 或 hidden == true，路由不显示为菜单
      return null;
    }

    const { Icon, title, single } = meta;
    const routerPath = resolve(parentPath, path);

    if (!children || children.length === 0) {
      return (
        <MenuItem
          key={routerPath}
          value={routerPath}
          icon={Icon ? <Icon /> : undefined}
          onClick={() => navigate(routerPath)}
        >
          {title}
        </MenuItem>
      );
    }

    if (single && children?.length > 0) {
      const firstChild = children[0];
      if (firstChild?.meta && !firstChild?.meta?.hidden) {
        const { Icon, title } = meta;
        const singlePath = resolve(resolve(parentPath, path), firstChild.path);
        return (
          <MenuItem
            key={singlePath}
            value={singlePath}
            icon={Icon ? <Icon /> : undefined}
            onClick={() => navigate(singlePath)}
          >
            {title}
          </MenuItem>
        );
      }
    }

    return (
      <SubMenu key={routerPath} value={routerPath} title={title} icon={Icon ? <Icon /> : undefined}>
        {renderMenuItems(children, routerPath)}
      </SubMenu>
    );
  });
};

/**
 * 顶部菜单
 */
export const HeaderMenu = memo(() => {
  const globalState = useAppSelector(selectGlobal);
  const location = useLocation();
  const [active, setActive] = useState<MenuValue>(location.pathname); // todo

  return (
    <HeadMenu
      expandType='popup'
      style={{ marginBottom: 20 }}
      value={active}
      theme={globalState.theme}
      onChange={(v) => setActive(v)}
    >
      {renderMenuItems(router)}
    </HeadMenu>
  );
});

/**
 * 左侧菜单
 */
export default memo((props: IMenuProps) => {
  const location = useLocation();
  const globalState = useAppSelector(selectGlobal);
  const dispatch = useAppDispatch();

  const { version } = globalState;
  const bottomText = globalState.collapsed ? version : `sync-canal-go ${version}`;

  // 从 localStorage 恢复展开的子菜单
  const getExpandedFromStorage = (): string[] => {
    try {
      const stored = localStorage.getItem(EXPANDED_MENU_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (e) {
      // ignore
    }
    return [];
  };

  const [expanded, setExpanded] = useState<string[]>(() => {
    const stored = getExpandedFromStorage();
    // 如果有存储的展开状态，使用它
    if (stored.length > 0) {
      return stored;
    }
    // 否则根据当前路径自动展开父菜单
    const parentPath = getParentPath(location.pathname, router);
    return parentPath ? [parentPath] : [];
  });

  // 当展开状态变化时，保存到 localStorage
  const handleExpand = (value: MenuValue[]) => {
    setExpanded(value as string[]);
    try {
      localStorage.setItem(EXPANDED_MENU_KEY, JSON.stringify(value));
    } catch (e) {
      // ignore
    }
  };

  // 当路由变化时，自动展开对应的父菜单
  useEffect(() => {
    const parentPath = getParentPath(location.pathname, router);
    if (parentPath && !expanded.includes(parentPath)) {
      const newExpanded = [...expanded, parentPath];
      setExpanded(newExpanded);
      try {
        localStorage.setItem(EXPANDED_MENU_KEY, JSON.stringify(newExpanded));
      } catch (e) {
        // ignore
      }
    }
  }, [location.pathname]);

  return (
    <Menu
      width='232px'
      style={{ flexShrink: 0, height: '100%' }}
      className={Style.menuPanel2}
      value={location.pathname}
      theme={globalState.theme}
      collapsed={globalState.collapsed}
      expanded={expanded}
      onExpand={handleExpand}
      operations={props.showOperation ? <div className={Style.menuTip}>{bottomText}</div> : undefined}
      logo={props.showLogo ? <MenuLogo collapsed={globalState.collapsed} /> : undefined}
    >
      {renderMenuItems(router)}
    </Menu>
  );
});

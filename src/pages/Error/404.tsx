import React from 'react';
import { Button } from 'tdesign-react';
import { useNavigate } from 'react-router-dom';
import Style from './404.module.less';

const NotFound: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className={Style.container}>
      <div className={Style.content}>
        <h1 className={Style.title}>404</h1>
        <p className={Style.desc}>抱歉，您访问的页面不存在</p>
        <Button theme="primary" onClick={() => navigate('/monitor/dashboard')}>
          返回首页
        </Button>
      </div>
    </div>
  );
};

export default React.memo(NotFound);

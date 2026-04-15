import { memo } from 'react';
import Style from './Menu.module.less';
import { useNavigate } from 'react-router-dom';

interface IProps {
  collapsed?: boolean;
}

export default memo((props: IProps) => {
  const navigate = useNavigate();

  const handleClick = () => {
    navigate('/');
  };

  return (
    <div className={Style.menuLogo} onClick={handleClick}>
      {props.collapsed ? <span className={Style.miniText}>S</span> : <span className={Style.fullText}>sync-canal-go</span>}
    </div>
  );
});

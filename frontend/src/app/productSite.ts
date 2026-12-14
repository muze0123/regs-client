/** 产品官网对外入口：所有业务页面的左上角 Logo 均以新标签页打开此地址。 */
export const PRODUCT_HOME_PATH = '/client/home';

/** 带部署 base 的官网首页绝对地址，供 <a target="_blank"> 直接使用。 */
export function productHomeHref() {
  const base = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`;
  return `${base}client/home`;
}

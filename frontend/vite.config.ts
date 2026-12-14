import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { vitePluginForArco } from '@arco-plugins/vite-vue';

export default defineConfig({
  plugins: [
    vue(),
    vitePluginForArco({ style: 'css' }),
  ],
  /* Vite 6.4.4 预构建会把 @vue/shared 内联为 __esm 懒初始化块；Arco 图标 chunk 在模块顶层
     调用 defineComponent 时该块尚未初始化，导致 "isFunction is not a function" 页面空白。
     排除 Arco 预构建使其以源码加载；其依赖的 dayjs CJS 插件需显式纳入预构建以完成 ESM 转换。 */
  optimizeDeps: {
    exclude: ['@arco-design/web-vue'],
    include: [
      'dayjs',
      'dayjs/plugin/customParseFormat',
      'dayjs/plugin/isBetween',
      'dayjs/plugin/weekOfYear',
      'dayjs/plugin/advancedFormat',
      'dayjs/plugin/weekYear',
      'dayjs/plugin/quarterOfYear',
      'dayjs/locale/zh-cn',
    ],
  },
  /* 部署（2026-11-02）：发布沙箱经反向代理访问，dev/preview 需绑定 0.0.0.0
     并放行任意 Host，否则 Vite 以 "Blocked request. This host is not allowed." 拒绝 */
  server: { host: '0.0.0.0', allowedHosts: true },
  preview: { host: '0.0.0.0', allowedHosts: true },
});

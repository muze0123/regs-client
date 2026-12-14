<script setup lang="ts">
/**
 * 统一空状态占位（DESIGN.md · Empty，2026-12-11 用户裁决）。
 * 所有「无数据」场景一律使用 src/assets/无数据.png（480×480）作占位图，
 * 图下方显示场景文案（暂无答疑 / 暂无回复 / 暂无数据 / 搜索不到相关内容 …），
 * 文案字号 14px（同日二次裁决：由 20px 收敛）。
 * 基于 Arco a-empty 的 imgSrc 通道渲染，保留 .arco-empty 结构。
 */
import emptyImage from '../../assets/无数据.png';

withDefaults(defineProps<{ description?: string }>(), { description: '暂无数据' });
</script>

<template>
  <a-empty class="app-empty" :img-src="emptyImage" :description="description" />
</template>

<style scoped>
/* 占位图统一 120×120（图源 480×480），两侧留白由 a-empty 的 10px 上下内边距承担。 */
.app-empty :deep(img) {
  width: 120px;
  height: 120px;
  object-fit: contain;
}
/* caption 14px/400/22（2026-12-11 用户裁决：提示语字号由 20px 收敛为 14px）；
   与正文 3 号字一致，全局生效（覆盖 .tc-drawer 内的同名 20px 规则）。 */
.app-empty :deep(.arco-empty-description) {
  font-size: 14px;
  font-weight: 400;
  line-height: 22px;
}
</style>

<script setup lang="ts">
import { computed } from 'vue';
import archive from '../../assets/file-types/archive.svg';
import document from '../../assets/file-types/document.svg';
import generic from '../../assets/file-types/generic.svg';
import image from '../../assets/file-types/image.svg';
import pdf from '../../assets/file-types/pdf.svg';
import presentation from '../../assets/file-types/presentation.svg';
import spreadsheet from '../../assets/file-types/spreadsheet.svg';
import text from '../../assets/file-types/text.svg';

const props = defineProps<{ name: string }>();
const iconGroups = [
  { icon: spreadsheet, extensions: ['xls', 'xlsx', 'xlsm', 'csv', 'ods'] },
  { icon: document, extensions: ['doc', 'docx', 'odt', 'rtf'] },
  { icon: presentation, extensions: ['ppt', 'pptx', 'odp'] },
  { icon: pdf, extensions: ['pdf'] },
  { icon: image, extensions: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'tif', 'tiff', 'svg', 'heic'] },
  { icon: archive, extensions: ['zip', 'rar', '7z', 'tar', 'gz'] },
  { icon: text, extensions: ['txt', 'md', 'log', 'json', 'xml', 'yaml', 'yml'] },
];
const source = computed(() => {
  const extension = /\.([^.]+)$/.exec(props.name)?.[1]?.toLowerCase();
  return iconGroups.find(({ extensions }) => extension && extensions.includes(extension))?.icon ?? generic;
});
</script>

<template>
  <img :src="source" width="22" height="22" alt="" aria-hidden="true" />
</template>

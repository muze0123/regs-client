<script setup lang="ts">
import { computed, ref } from 'vue';
import FilterOptionsRow from './FilterOptionsRow.vue';

const props = defineProps<{ countries: string[]; options: string[] }>();
const emit = defineEmits<{ change: [string[]] }>();
function toggleCountry(value: string) {
  const selected = props.countries;
  emit('change', selected.includes(value) ? selected.filter(name => name !== value) : [...selected, value]);
}
const preferredJurisdictions = ['中国', 'EU', 'UNR', '美国', '日本', '韩国', 'SAE'];
const countryOptions = computed(() => {
  const visible = [...new Set([...preferredJurisdictions, ...props.countries])];
  const all = new Set([...props.options]);
  const remaining = [...all].filter((entry) => entry && !visible.includes(entry)).sort((a, b) => a.localeCompare(b, 'zh-CN'));
  return [...visible, ...remaining];
});
const row = ref<InstanceType<typeof FilterOptionsRow>>();
defineExpose({ reset() { row.value?.reset(); } });
</script>
<template>
  <FilterOptionsRow ref="row" label="国家/组织" :options="countryOptions" :selected="countries" searchable
    @choose="value => value ? toggleCountry(value) : emit('change', [])" />
</template>

import { nextTick, onMounted, onUnmounted, ref, shallowRef, watch } from 'vue';

export function useFloatingHeader(getNavigation: () => HTMLElement | undefined) {
  const table = ref<HTMLTableElement>();
  const tableWrap = ref<HTMLElement>();
  const stickyTable = ref<HTMLTableElement>();
  const floatingHeader = shallowRef<{
    top: number;
    left: number;
    width: number;
    inset: number;
    viewportWidth: number;
    tableWidth: number;
    scrollLeft: number;
    columns: number[];
  }>();
  let measureFrame = 0;

  function scheduleHeaderMeasure() {
    if (measureFrame) return;
    measureFrame = requestAnimationFrame(() => {
      measureFrame = 0;
      const head = table.value?.tHead;
      const wrap = tableWrap.value;
      const navigation = getNavigation();
      if (!head || !wrap || !navigation) {
        floatingHeader.value = undefined;
        return;
      }
      const navRect = navigation.getBoundingClientRect();
      const headRect = head.getBoundingClientRect();
      const wrapRect = wrap.getBoundingClientRect();
      if (headRect.top > navRect.bottom || wrapRect.bottom <= navRect.bottom) {
        floatingHeader.value = undefined;
        return;
      }

      floatingHeader.value = {
        top: Math.min(navRect.bottom, wrapRect.bottom - headRect.height),
        left: navRect.left,
        width: navRect.width,
        inset: wrapRect.left - navRect.left,
        viewportWidth: wrap.clientWidth,
        tableWidth: headRect.width,
        scrollLeft: wrap.scrollLeft,
        columns: Array.from(head.rows[0].cells, (cell) => cell.getBoundingClientRect().width),
      };
    });
  }

  watch([table, tableWrap, () => getNavigation()], ([currentTable, wrap, navigation], _, cleanup) => {
    const resize = new ResizeObserver(scheduleHeaderMeasure);
    for (const element of [currentTable, currentTable?.tHead, wrap, navigation]) {
      if (element) resize.observe(element);
    }
    cleanup(() => resize.disconnect());
    scheduleHeaderMeasure();
  }, { flush: 'post' });

  watch(() => Boolean(floatingHeader.value), async (visible) => {
    const focus = document.activeElement as HTMLElement | null;
    const field = focus?.dataset.sortField;
    const outgoing = visible ? table.value : stickyTable.value;
    if (!field || !outgoing?.contains(focus)) return;
    await nextTick();
    const incoming = visible ? stickyTable.value : table.value;
    incoming?.querySelector<HTMLElement>('[data-sort-field="' + field + '"]')?.focus({ preventScroll: true });
  });
  onMounted(() => {
    window.addEventListener('scroll', scheduleHeaderMeasure, { passive: true });
    window.addEventListener('resize', scheduleHeaderMeasure, { passive: true });
  });
  onUnmounted(() => {
    window.removeEventListener('scroll', scheduleHeaderMeasure);
    window.removeEventListener('resize', scheduleHeaderMeasure);
    cancelAnimationFrame(measureFrame);
  });
  return { table, tableWrap, stickyTable, floatingHeader, scheduleHeaderMeasure };
}

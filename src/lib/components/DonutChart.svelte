<script lang="ts">
  import * as echarts from "echarts/core";
  import { PieChart } from "echarts/charts";
  import { TooltipComponent, LegendComponent } from "echarts/components";
  import { CanvasRenderer } from "echarts/renderers";

  echarts.use([PieChart, TooltipComponent, LegendComponent, CanvasRenderer]);

  let {
    data,
    format,
    empty = "Brak danych"
  }: {
    data?: { name: string; value: number }[];
    format: (value: number) => string;
    empty?: string;
  } = $props();

  // always a plain array, never a reactive proxy or undefined
  const safeData = $derived(
    Array.isArray(data) ? $state.snapshot(data).filter((d) => d.value > 0) : []
  );
  const isEmpty = $derived(safeData.length === 0);

  let el: HTMLDivElement;
  let chart: echarts.ECharts | undefined;

  $effect(() => {
    chart = echarts.init(el);
    const ro = new ResizeObserver(() => chart?.resize());
    ro.observe(el);

    return () => {
      ro.disconnect();
      chart?.dispose();
      chart = undefined;
    };
  });

  $effect(() => {
    if (!chart) return;

    if (isEmpty) {
      chart.clear();
      return;
    }

    chart.setOption(
      {
        tooltip: {
          trigger: "item",
          formatter: (p: any) => `${p.name}<br/>${format(p.value)} (${p.percent}%)`
        },
        legend: { bottom: 0, type: "scroll" },
        series: [
          {
            type: "pie",
            radius: ["50%", "75%"],
            center: ["50%", "45%"],
            avoidLabelOverlap: true,
            itemStyle: { borderRadius: 6, borderColor: "#fff", borderWidth: 2 },
            label: { show: false },
            emphasis: { label: { show: true, fontWeight: "bold" } },
            data: safeData
          }
        ]
      },
      true // replace the previous options instead of merging
    );
  });
</script>

<div class="relative h-80 w-full">
  <div bind:this={el} class="h-full w-full"></div>
  {#if isEmpty}
    <div class="absolute inset-0 flex items-center justify-center text-sm text-gray-500">
      {empty}
    </div>
  {/if}
</div>

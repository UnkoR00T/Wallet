<script lang="ts">
  import { formatValue } from "#lib/formats.js";
  import DonutChart from "#lib/components/DonutChart.svelte";

  let { data } = $props();

  const TOP = 8;

  const slices = $derived.by(() => {
    const top = data.assets
      .slice(0, TOP)
      .map((r) => ({ name: r.asset.symbol, value: r.valueBase }));
    const rest = data.totalHoldings - top.reduce((sum, s) => sum + s.value, 0);
    return rest > 1 ? [...top, { name: "Other", value: rest }] : top;
  });
</script>

<main class="space-y-6 p-6">
  <h1 class="text-2xl font-bold">
    Pełna wartość: {formatValue(data.totalHoldings, "PLN")}
  </h1>

  <div class="grid gap-6 lg:grid-cols-[1fr_24rem]">
    <div class="overflow-x-auto rounded-xl bg-white p-4 shadow-sm">
      <table class="w-full text-left text-sm">
        <thead>
          <tr class="border-b text-gray-600">
            <th class="py-2">Symbol</th>
            <th>Nazwa</th>
            <th class="text-right">Ilość</th>
            <th class="text-right">Wartość (PLN)</th>
          </tr>
        </thead>
        <tbody>
          {#each data.assets as row (row.asset.id)}
            <tr class="border-b last:border-0">
              <td class="py-2 font-medium">{row.asset.symbol}</td>
              <td>{row.asset.name}</td>
              <td class="text-right">{row.amount}</td>
              <td class="text-right">{formatValue(row.valueBase, "PLN")}</td>
            </tr>
          {:else}
            <tr>
              <td colspan="4" class="py-4 text-center text-gray-500">Brak aktywów</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>

    <div class="rounded-xl bg-white p-4 shadow-sm">
      <DonutChart
        data={slices}
        format={(v) => formatValue(v, "PLN")}
        empty="Brak aktywów"
      />
    </div>
  </div>
</main>

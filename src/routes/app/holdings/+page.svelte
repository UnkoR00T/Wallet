<script lang="ts">
  import { invalidateAll } from "$app/navigation";
  import { page } from "$app/state";
  import { formatValue } from "#lib/formats.js";
  import { ASSET_TYPES, CURRENCIES } from "#lib/domain/assets.js";
  import type { HoldingSort } from "#lib/domain/holdings.js";
  import { removeHolding, saveHolding } from "./data.remote.js";
  import type { PageData } from "./$types";

  let { data } = $props();

  type Row = PageData["holdings"]["entries"][number];

  let dialog: HTMLDialogElement;
  let deleteDialog: HTMLDialogElement;
  let timer: ReturnType<typeof setTimeout>;

  let editingRow = $state<Row | null>(null);
  let deleting = $state<Row | null>(null);
  let deleteError = $state("");

  const badge: Record<string, string> = {
    STOCK: "bg-blue-50 text-blue-700",
    ETF: "bg-emerald-50 text-emerald-700",
    CFD: "bg-amber-50 text-amber-700",
    CASH: "bg-gray-100 text-gray-700",
    BOUND: "bg-purple-50 text-purple-700"
  };

  const inputClass =
    "mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30";
  const filterClass =
    "rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30";

  const columns: { key: HoldingSort; label: string; right?: boolean }[] = [
    { key: "symbol", label: "Symbol" },
    { key: "name", label: "Name" },
    { key: "type", label: "Type" },
    { key: "amount", label: "Amount", right: true },
    { key: "base_price", label: "Avg. buy", right: true },
    { key: "price", label: "Price", right: true },
    { key: "value", label: "Value (PLN)", right: true },
    { key: "pnl", label: "P/L", right: true }
  ];

  const hasFilters = $derived(
    !!(data.query.search || data.query.type || data.query.currency)
  );

  function href(changes: Record<string, string | null>) {
    const p = new URLSearchParams(page.url.searchParams);
    for (const [key, value] of Object.entries(changes)) {
      if (value === null) p.delete(key);
      else p.set(key, value);
    }
    const s = p.toString();
    return s ? `?${s}` : "?";
  }

  const sortHref = (key: HoldingSort) =>
    href({
      sort: key,
      dir: data.query.sort === key && data.query.dir === "asc" ? "desc" : "asc",
      page: null
    });

  function submit(form: HTMLFormElement | null, delay = 0) {
    clearTimeout(timer);
    timer = setTimeout(() => form?.requestSubmit(), delay);
  }

  function openCreate() {
    editingRow = null;
    saveHolding.fields.set({ editing: "", asset_id: "", amount: 1, base_price: 0 });
    dialog.showModal();
  }

  function openEdit(row: Row) {
    editingRow = row;
    saveHolding.fields.set({
      editing: "1",
      asset_id: row.asset.id,
      amount: row.amount,
      base_price: (row.base_price ?? 0) / 100
    });
    dialog.showModal();
  }

  function openDelete(row: Row) {
    deleting = row;
    deleteError = "";
    deleteDialog.showModal();
  }

  async function confirmDelete() {
    if (!deleting) return;
    try {
      await removeHolding(deleting.asset.id);
      deleteDialog.close();
      deleting = null;
      await invalidateAll();
    } catch (e) {
      deleteError = (e as any)?.body?.message ?? "Delete failed";
    }
  }
</script>

<main class="space-y-6 p-6">
  <div class="flex items-center justify-between">
    <h1 class="text-2xl font-bold text-gray-900">Holdings</h1>
    <button
      type="button"
      onclick={openCreate}
      class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
    >
      + Add holding
    </button>
  </div>

  <form method="get" data-sveltekit-keepfocus class="flex flex-wrap items-center gap-3">
    <input type="hidden" name="sort" value={data.query.sort} />
    <input type="hidden" name="dir" value={data.query.dir} />

    <input
      type="search"
      name="q"
      value={data.query.search ?? ""}
      placeholder="Search symbol or name…"
      oninput={(e) => submit(e.currentTarget.form, 300)}
      class="{filterClass} w-64"
    />

    <select
      name="type"
      value={data.query.type ?? ""}
      onchange={(e) => submit(e.currentTarget.form)}
      class={filterClass}
    >
      <option value="">All types</option>
      {#each ASSET_TYPES as t}
        <option value={t}>{t}</option>
      {/each}
    </select>

    <select
      name="currency"
      value={data.query.currency ?? ""}
      onchange={(e) => submit(e.currentTarget.form)}
      class={filterClass}
    >
      <option value="">All currencies</option>
      {#each CURRENCIES as c}
        <option value={c}>{c}</option>
      {/each}
    </select>

    {#if hasFilters}
      <a
        href={href({ q: null, type: null, currency: null, page: null })}
        class="text-sm font-medium text-indigo-600 hover:underline"
      >
        Clear filters
      </a>
    {/if}
  </form>

  <div class="overflow-x-auto rounded-xl bg-white shadow-sm">
    <table class="w-full text-left text-sm">
      <thead class="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
        <tr>
          {#each columns as col (col.key)}
            <th class="px-4 py-3 {col.right ? 'text-right' : ''}">
              <a href={sortHref(col.key)} class="inline-flex items-center gap-1 hover:text-gray-900">
                {col.label}
                {#if data.query.sort === col.key}
                  <span aria-hidden="true">{data.query.dir === "asc" ? "↑" : "↓"}</span>
                {/if}
              </a>
            </th>
          {/each}
          <th class="px-4 py-3"></th>
        </tr>
      </thead>
      <tbody class="divide-y divide-gray-100">
        {#each data.holdings.entries as h (h.asset.id)}
          <tr class="transition hover:bg-gray-50">
            <td class="px-4 py-3 font-semibold text-gray-900">{h.asset.symbol}</td>
            <td class="px-4 py-3 text-gray-700">{h.asset.name}</td>
            <td class="px-4 py-3">
              <span class="rounded-full px-2 py-0.5 text-xs font-medium {badge[h.asset.type]}">
                {h.asset.type}
              </span>
            </td>
            <td class="px-4 py-3 text-right tabular-nums">{h.amount}</td>
            <td class="px-4 py-3 text-right tabular-nums">
              {h.base_price ? formatValue(h.base_price, h.asset.currency) : "—"}
            </td>
            <td class="px-4 py-3 text-right tabular-nums">
              {formatValue(h.asset.price, h.asset.currency)}
            </td>
            <td class="px-4 py-3 text-right font-medium tabular-nums">
              {formatValue(h.valueBase, "PLN")}
            </td>
            <td class="px-4 py-3 text-right tabular-nums">
              {#if h.pnl === null}
                <span class="text-gray-400">—</span>
              {:else}
                <span class={h.pnl >= 0 ? "text-emerald-600" : "text-red-600"}>
                  {h.pnl >= 0 ? "+" : "−"}{formatValue(Math.abs(h.pnl), h.asset.currency)}
                </span>
              {/if}
            </td>
            <td class="px-4 py-3 text-right whitespace-nowrap">
              <button
                type="button"
                onclick={() => openEdit(h)}
                class="rounded-md px-2 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50"
              >
                Edit
              </button>
              <button
                type="button"
                onclick={() => openDelete(h)}
                class="rounded-md px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
              >
                Delete
              </button>
            </td>
          </tr>
        {:else}
          <tr>
            <td colspan="9" class="px-4 py-10 text-center text-gray-500">
              {hasFilters ? "No holdings match your filters." : "No holdings yet. Add the first one."}
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>

  <div class="flex items-center justify-between text-sm text-gray-600">
    <span>{data.holdings.total} {hasFilters ? "matching" : ""} holdings</span>

    {#if data.holdings.pages > 1}
      <div class="flex items-center gap-2">
        {#if data.page > 0}
          <a href={href({ page: String(data.page) })} class="rounded-lg px-3 py-1.5 hover:bg-gray-100">
            ← Previous
          </a>
        {/if}
        <span>Page {data.page + 1} of {data.holdings.pages}</span>
        {#if data.page + 1 < data.holdings.pages}
          <a href={href({ page: String(data.page + 2) })} class="rounded-lg px-3 py-1.5 hover:bg-gray-100">
            Next →
          </a>
        {/if}
      </div>
    {/if}
  </div>
</main>

<dialog
  bind:this={dialog}
  class="m-auto w-full max-w-md rounded-xl bg-white p-0 text-gray-900 shadow-xl backdrop:bg-black/40"
  onclick={(e) => e.target === dialog && dialog.close()}
>
  <form
    {...saveHolding.enhance(async ({ submit }) => {
      await submit();
      if (saveHolding.result?.saved) {
        dialog.close();
        await invalidateAll();
      }
    })}
    class="space-y-4 p-6"
  >
    <h2 class="text-lg font-bold text-gray-900">
      {editingRow ? "Edit holding" : "New holding"}
    </h2>

    <input {...saveHolding.fields.editing.as("hidden", editingRow ? "1" : "")} />

    {#if editingRow}
      <input {...saveHolding.fields.asset_id.as("hidden", editingRow.asset.id)} />
      <div class="rounded-lg bg-gray-50 px-3 py-2 text-sm">
        <span class="font-semibold text-gray-900">{editingRow.asset.symbol}</span>
        <span class="text-gray-600"> · {editingRow.asset.name}</span>
      </div>
    {:else if data.available.length === 0}
      <p class="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
        Every asset is already in your holdings. Create new ones on the Assets page.
      </p>
    {:else}
      <label class="block text-sm font-medium text-gray-700">
        Asset
        <select {...saveHolding.fields.asset_id.as("select")} class={inputClass}>
          <option value="">Choose an asset…</option>
          {#each data.available as a (a.id)}
            <option value={a.id}>{a.symbol} — {a.name} ({a.currency})</option>
          {/each}
        </select>
        {#each saveHolding.fields.asset_id.issues() ?? [] as issue}
          <span class="text-xs text-red-600">{issue.message}</span>
        {/each}
      </label>
    {/if}

    <label class="block text-sm font-medium text-gray-700">
      Amount
      <input
        {...saveHolding.fields.amount.as("number")}
        step="0.0001"
        min="0.0001"
        placeholder="1"
        class={inputClass}
      />
      {#each saveHolding.fields.amount.issues() ?? [] as issue}
        <span class="text-xs text-red-600">{issue.message}</span>
      {/each}
    </label>

    <label class="block text-sm font-medium text-gray-700">
      Average buy price
      <input
        {...saveHolding.fields.base_price.as("number")}
        step="0.01"
        min="0"
        placeholder="0.00"
        class={inputClass}
      />
      <span class="text-xs font-normal text-gray-500">
        In the asset's currency. Leave 0 if unknown, P/L is then hidden.
      </span>
      {#each saveHolding.fields.base_price.issues() ?? [] as issue}
        <span class="block text-xs text-red-600">{issue.message}</span>
      {/each}
    </label>

    <div class="flex justify-end gap-2 pt-2">
      <button
        type="button"
        onclick={() => dialog.close()}
        class="rounded-lg px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-100"
      >
        Cancel
      </button>
      <button
        type="submit"
        disabled={!editingRow && data.available.length === 0}
        class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {editingRow ? "Save" : "Create"}
      </button>
    </div>
  </form>
</dialog>

<dialog
  bind:this={deleteDialog}
  class="m-auto w-full max-w-sm rounded-xl bg-white p-0 text-gray-900 shadow-xl backdrop:bg-black/40"
  onclick={(e) => e.target === deleteDialog && deleteDialog.close()}
>
  <div class="space-y-4 p-6">
    <h2 class="text-lg font-bold text-gray-900">Delete holding</h2>
    <p class="text-sm text-gray-700">
      Remove your <strong>{deleting?.asset.symbol}</strong> position
      ({deleting?.amount} units) from your holdings? The asset itself stays.
    </p>
    {#if deleteError}
      <p class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{deleteError}</p>
    {/if}
    <div class="flex justify-end gap-2">
      <button
        type="button"
        onclick={() => deleteDialog.close()}
        class="rounded-lg px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-100"
      >
        Cancel
      </button>
      <button
        type="button"
        onclick={confirmDelete}
        class="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700"
      >
        Delete
      </button>
    </div>
  </div>
</dialog>

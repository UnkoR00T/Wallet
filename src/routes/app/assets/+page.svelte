<script lang="ts">
    import { invalidateAll } from "$app/navigation";
    import { page } from "$app/state";
    import { formatValue } from "#lib/formats.js";
    import {
        ASSET_TYPES,
        CURRENCIES,
        type AssetSort,
    } from "#lib/domain/assets.js";
    import { addAsset, lookupSymbol, removeAsset, saveAsset } from "./data.remote.js";
    import type { PageData } from "./$types";

    let { data } = $props();

    let dialog: HTMLDialogElement;
    let timer: ReturnType<typeof setTimeout>;

    const isStock = $derived((saveAsset.fields.type.value() ?? "STOCK") === "STOCK");

    const badge: Record<string, string> = {
        STOCK: "bg-blue-50 text-blue-700",
        ETF: "bg-emerald-50 text-emerald-700",
        CFD: "bg-amber-50 text-amber-700",
        CASH: "bg-gray-100 text-gray-700",
        BOUND: "bg-purple-50 text-purple-700",
    };

    const inputClass =
        "mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30";
    const filterClass =
        "rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30";

    const columns: { key: AssetSort; label: string; right?: boolean }[] = [
        { key: "symbol", label: "Symbol" },
        { key: "name", label: "Name" },
        { key: "type", label: "Type" },
        { key: "currency", label: "Currency" },
        { key: "price", label: "Price", right: true },
        { key: "created_at", label: "Created", right: true },
    ];

    const hasFilters = $derived(
        !!(data.query.search || data.query.type || data.query.currency),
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

    const sortHref = (key: AssetSort) =>
        href({
            sort: key,
            dir:
                data.query.sort === key && data.query.dir === "asc"
                    ? "desc"
                    : "asc",
            page: null,
        });

    function submit(form: HTMLFormElement | null, delay = 0) {
        clearTimeout(timer);
        timer = setTimeout(() => form?.requestSubmit(), delay);
    }
    type Asset = PageData["assets"]["entries"][number];

    let editingId = $state<string | null>(null);
    let deleting = $state<Asset | null>(null);
    let deleteError = $state("");
    let deleteDialog: HTMLDialogElement;

    function openCreate() {
        editingId = null;
        saveAsset.fields.set({
            symbol: "",
            name: "",
            price: 0,
            currency: "PLN",
            type: "STOCK",
        });
        dialog.showModal();
    }

    function openEdit(a: Asset) {
        editingId = a.id;
        saveAsset.fields.set({
            symbol: a.symbol,
            name: a.name,
            price: a.price / 100,
            currency: a.currency,
            type: a.type,
        });
        dialog.showModal();
    }

    function openDelete(a: Asset) {
        deleting = a;
        deleteError = "";
        deleteDialog.showModal();
    }

    async function confirmDelete() {
        if (!deleting) return;
        try {
            await removeAsset(deleting.id);
            deleteDialog.close();
            deleting = null;
            await invalidateAll();
        } catch (e) {
            deleteError = (e as any)?.body?.message ?? "Delete failed";
        }
    }

    let looking = $state(false);
    let lookupError = $state("");

    async function fillFromTicker() {
      const symbol = String(saveAsset.fields.symbol.value() ?? "").trim();
      if (!symbol) return;

      looking = true;
      lookupError = "";
      try {
        const q = await lookupSymbol(symbol);
        saveAsset.fields.symbol.set(q.symbol);
        saveAsset.fields.name.set(q.name);
        saveAsset.fields.price.set(q.price);
        saveAsset.fields.currency.set(q.currency);
      } catch (e) {
        lookupError = (e as any)?.body?.message ?? "Lookup failed";
      } finally {
        looking = false;
      }
    }
</script>

<main class="space-y-6 p-6">
    <div class="flex items-center justify-between">
        <h1 class="text-2xl font-bold text-gray-900">Assets</h1>
        <button
            type="button"
            onclick={() => dialog.showModal()}
            class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
        >
            + Add asset
        </button>
    </div>

    <form
        method="get"
        data-sveltekit-keepfocus
        class="flex flex-wrap items-center gap-3"
    >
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
            <thead
                class="bg-gray-50 text-xs uppercase tracking-wide text-gray-500"
            >
                <tr>
                    {#each columns as col (col.key)}
                        <th class="px-4 py-3 {col.right ? 'text-right' : ''}">
                            <a
                                href={sortHref(col.key)}
                                class="inline-flex items-center gap-1 hover:text-gray-900"
                            >
                                {col.label}
                                {#if data.query.sort === col.key}
                                    <span aria-hidden="true">
                                        {data.query.dir === "asc" ? "↑" : "↓"}
                                    </span>
                                {/if}
                            </a>
                        </th>

                    {/each}
                </tr>
            </thead>
            <tbody class="divide-y divide-gray-100">
                {#each data.assets.entries as a (a.id)}
                    <tr class="transition hover:bg-gray-50">
                        <td class="px-4 py-3 font-semibold text-gray-900">
                            {a.symbol}
                        </td>
                        <td class="px-4 py-3 text-gray-700">{a.name}</td>
                        <td class="px-4 py-3">
                            <span
                                class="rounded-full px-2 py-0.5 text-xs font-medium {badge[
                                    a.type
                                ]}"
                            >
                                {a.type}
                            </span>
                        </td>
                        <td class="px-4 py-3 text-gray-700">{a.currency}</td>
                        <td class="px-4 py-3 text-right tabular-nums">
                            {formatValue(a.price, a.currency)}
                        </td>
                        <td class="px-4 py-3 text-right text-gray-500">
                            {new Date(a.created_at).toLocaleDateString("pl-PL")}
                        </td>
                        <td class="px-4 py-3 text-right whitespace-nowrap">
                          <button type="button" onclick={() => openEdit(a)}
                            class="rounded-md px-2 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50">
                            Edit
                          </button>
                          <button type="button" onclick={() => openDelete(a)}
                            class="rounded-md px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50">
                            Delete
                          </button>
                        </td>
                    </tr>
                {:else}
                    <tr>
                        <td
                            colspan="6"
                            class="px-4 py-10 text-center text-gray-500"
                        >
                            {hasFilters
                                ? "No assets match your filters."
                                : "No assets yet. Add the first one."}
                        </td>
                    </tr>
                {/each}
            </tbody>
        </table>
    </div>

    <div class="flex items-center justify-between text-sm text-gray-600">
        <span>{data.assets.total} {hasFilters ? "matching" : ""} assets</span>

        {#if data.assets.pages > 1}
            <div class="flex items-center gap-2">
                {#if data.page > 0}
                    <a
                        href={href({ page: String(data.page) })}
                        class="rounded-lg px-3 py-1.5 hover:bg-gray-100"
                    >
                        ← Previous
                    </a>
                {/if}
                <span>Page {data.page + 1} of {data.assets.pages}</span>
                {#if data.page + 1 < data.assets.pages}
                    <a
                        href={href({ page: String(data.page + 2) })}
                        class="rounded-lg px-3 py-1.5 hover:bg-gray-100"
                    >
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
    {...saveAsset.enhance(async ({ submit }) => {
      await submit();
      if (saveAsset.result?.saved) {
        dialog.close();
        await invalidateAll();
      }
    })}
    class="space-y-4 p-6"
  >
    <h2 class="text-lg font-bold text-gray-900">
      {editingId ? "Edit asset" : "New asset"}
    </h2>

    <input {...saveAsset.fields.id.as("hidden", editingId ?? "")} />

    <label class="block text-sm font-medium text-gray-700">
      Symbol
      <div class="mt-1 flex gap-2">
        <input
          {...saveAsset.fields.symbol.as("text")}
          placeholder="AAPL"
          class="block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
        />
        {#if isStock}
        <button
          type="button"
          onclick={fillFromTicker}
          disabled={looking}
          class="shrink-0 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
        >
          {looking ? "…" : "Fetch"}
        </button>
        {/if}
      </div>
      {#if lookupError}
        <span class="text-xs text-red-600">{lookupError}</span>
      {/if}
      {#each saveAsset.fields.symbol.issues() ?? [] as issue}
        <span class="text-xs text-red-600">{issue.message}</span>
      {/each}
    </label>

    <label class="block text-sm font-medium text-gray-700">
      Name
      <input {...saveAsset.fields.name.as("text")} placeholder="Apple Inc." class={inputClass} />
      {#each saveAsset.fields.name.issues() ?? [] as issue}
        <span class="text-xs text-red-600">{issue.message}</span>
      {/each}
    </label>

    <div class="grid grid-cols-2 gap-4">
      <label class="block text-sm font-medium text-gray-700">
        Type
        <select {...saveAsset.fields.type.as("select")} class={inputClass}>
          <option value="STOCK">Stock</option>
          <option value="ETF">ETF</option>
          <option value="CFD">CFD</option>
          <option value="CASH">Cash</option>
          <option value="BOUND">Bond</option>
        </select>
      </label>

      <label class="block text-sm font-medium text-gray-700">
        Currency
        <select {...saveAsset.fields.currency.as("select")} class={inputClass}>
          <option value="PLN">PLN</option>
          <option value="USD">USD</option>
          <option value="EUR">EUR</option>
        </select>
      </label>
    </div>

    <label class="block text-sm font-medium text-gray-700">
      Price
      <input
        {...saveAsset.fields.price.as("number")}
        step="0.01"
        min="0"
        placeholder="0.00"
        class={inputClass}
      />
      {#each saveAsset.fields.price.issues() ?? [] as issue}
        <span class="text-xs text-red-600">{issue.message}</span>
      {/each}
    </label>

    <div class="flex justify-end gap-2 pt-2">
      <button type="button" onclick={() => dialog.close()}
        class="rounded-lg px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-100">
        Cancel
      </button>
      <button type="submit"
        class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700">
        {editingId ? "Save" : "Create"}
      </button>
    </div>
  </form>
</dialog>

<dialog
  bind:this={deleteDialog}
  class="m-auto w-full max-w-md rounded-xl bg-white p-0 text-gray-900 shadow-xl backdrop:bg-black/40"
  onclick={(e) => e.target === deleteDialog && deleteDialog.close()}
>
  <div class="space-y-4 p-6">
    <h2 class="text-lg font-bold text-gray-900">Delete asset</h2>
    <p class="text-sm text-gray-700">
      Delete <strong>{deleting?.symbol}</strong> ({deleting?.name})? This can't be undone from the UI.
    </p>
    {#if deleteError}
      <p class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{deleteError}</p>
    {/if}
    <div class="flex justify-end gap-2">
      <button type="button" onclick={() => deleteDialog.close()}
        class="rounded-lg px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-100">
        Cancel
      </button>
      <button type="button" onclick={confirmDelete}
        class="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700">
        Delete
      </button>
    </div>
  </div>
</dialog>

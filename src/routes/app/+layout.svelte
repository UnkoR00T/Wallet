<script lang="ts">
  import { page } from "$app/state";
  import { logout } from "./logout.remote";

  let { data, children } = $props();

  const links = [
    { href: "/app", label: "Home" },
    { href: "/app/assets", label: "Assets" },
    { href: "/app/holdings", label: "Holdings" }
  ];

  const isActive = (href: string) =>
    href === "/" ? page.url.pathname === "/" : page.url.pathname.startsWith(href);
</script>

{#if data.user}
  <div class="flex min-h-screen bg-gray-100">
    <aside class="sticky top-0 flex h-screen w-56 shrink-0 flex-col border-r border-gray-200 bg-white p-4">
      <div class="mb-6 px-3 text-lg font-bold text-gray-900">Portfel</div>

      <nav class="flex flex-1 flex-col gap-1">
        {#each links as link}
          <a
            href={link.href}
            class="rounded-lg px-3 py-2 text-sm font-medium transition
              {isActive(link.href)
                ? 'bg-indigo-50 text-indigo-700'
                : 'text-gray-700 hover:bg-gray-100'}"
          >
            {link.label}
          </a>
        {/each}
      </nav>

      <form {...logout}>
        <button
          type="submit"
          class="w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-red-600 transition hover:bg-red-50"
        >
          Logout
        </button>
      </form>
    </aside>

    <div class="min-w-0 flex-1">
      {@render children()}
    </div>
  </div>
{:else}
  {@render children()}
{/if}

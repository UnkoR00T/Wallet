<script lang="ts">
    import { login } from "./login.remote";
</script>

<main class="flex min-h-screen items-center justify-center bg-gray-100 px-4">
  <form
    {...login}
    class="w-full max-w-sm space-y-5 rounded-xl bg-white p-8 shadow-md"
  >
    <h1 class="text-2xl font-bold text-gray-900">Login</h1>

    <label class="block text-sm font-medium text-gray-700">
      Email
      <input
          {...login.fields.email.as("email")}
        type="email"
        required
        class="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
      />
      {#each login.fields.email.issues() ?? [] as issue}
        <span class="text-xs text-red-600">{issue.message}</span>
      {/each}
    </label>

    <label class="block text-sm font-medium text-gray-700">
      Password
      <input
          {...login.fields.password.as("password")}
        type="password"
        required
        class="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
      />
      {#each login.fields.password.issues() ?? [] as issue}
        <span class="text-xs text-red-600">{issue.message}</span>
      {/each}
    </label>

    <button
      type="submit"
      class="w-full rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
    >
      Log in
    </button>

    <p class="text-center text-sm text-gray-600">
      No account?
      <a href="/auth/register" class="font-medium text-indigo-600 hover:underline">Create one</a>
    </p>
  </form>
</main>

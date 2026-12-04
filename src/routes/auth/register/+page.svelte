<script lang="ts">
  import { register } from "./register.remote";
</script>

<main class="flex min-h-screen items-center justify-center bg-gray-100 px-4">
  <form
    {...register}
    class="w-full max-w-sm space-y-5 rounded-xl bg-white p-8 shadow-md"
  >
    <h1 class="text-2xl font-bold text-gray-900">Register</h1>

    <label class="block text-sm font-medium text-gray-700">
      Email
      <input
        {...register.fields.email.as("email")}
        class="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
      />
      {#each register.fields.email.issues() ?? [] as issue}
        <span class="text-xs text-red-600">{issue.message}</span>
      {/each}
    </label>

    <label class="block text-sm font-medium text-gray-700">
      Password
      <input
        {...register.fields.password.as("password")}
        class="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
      />
      {#each register.fields.password.issues() ?? [] as issue}
        <span class="text-xs text-red-600">{issue.message}</span>
      {/each}
    </label>

    <label class="block text-sm font-medium text-gray-700">
      Confirm password
      <input
        {...register.fields._confirmPassword.as("password")}
        class="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
      />
      {#each register.fields._confirmPassword.issues() ?? [] as issue}
        <span class="text-xs text-red-600">{issue.message}</span>
      {/each}
    </label>

    <button
      type="submit"
      class="w-full rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
    >
      Register
    </button>

    <p class="text-center text-sm text-gray-600">
      Already have an account?
      <a href="/auth/login" class="font-medium text-indigo-600 hover:underline">Log in</a>
    </p>
  </form>
</main>

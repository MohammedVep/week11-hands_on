<script lang="ts">
	import 'bootstrap/dist/css/bootstrap.min.css';
	import favicon from '$lib/assets/favicon.svg';
	import { afterNavigate, invalidateAll } from '$app/navigation';

	let { children, data } = $props();

	afterNavigate(({ to }) => {
		if (to?.url.pathname === '/login') invalidateAll();
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<nav class="navbar navbar-expand-lg navbar-dark bg-dark">
	<div class="container">
		<a class="navbar-brand fw-bold" href="/">COSC 4806</a>
		<ul class="navbar-nav me-auto">
			<li class="nav-item"><a class="nav-link" href="/">Home</a></li>
			<li class="nav-item"><a class="nav-link" href="/users">Users</a></li>
		</ul>
		<ul class="navbar-nav ms-auto">
			{#if data.user}
				<li class="nav-item d-flex align-items-center">
					<span class="navbar-text me-3">Logged in as <strong>{data.user.username}</strong></span>
				</li>
				<li class="nav-item"><a class="nav-link" href="/logout">Logout</a></li>
			{:else}
				<li class="nav-item"><a class="nav-link" href="/login">Login</a></li>
				<li class="nav-item"><a class="nav-link" href="/register">Register</a></li>
			{/if}
		</ul>
	</div>
</nav>

<div class="container mt-4 mb-5">
	{@render children()}
</div>

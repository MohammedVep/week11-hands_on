<script lang="ts">
	import { Alert, Button, FormGroup, Input, Label } from '@sveltestrap/sveltestrap';
	let { form, data } = $props();
</script>

<div class="row justify-content-center">
	<div class="col-md-5">
		<div class="card shadow-sm">
			<div class="card-body p-4">
				<h1 class="card-title mb-4">Login</h1>

				{#if data.registered}
					<Alert color="success">Account created successfully. Please log in.</Alert>
				{/if}

				{#if form?.error}
					<Alert color="danger">{form.error}</Alert>
				{/if}

				<form method="POST">
					<FormGroup>
						<Label for="email">Email</Label>
						<Input type="email" id="email" name="email" required />
					</FormGroup>
					<FormGroup>
						<Label for="password">Password</Label>
						<Input type="password" id="password" name="password" required />
					</FormGroup>
					<Button color="primary" type="submit" class="w-100">Login</Button>
				</form>

				<p class="mt-3 text-center mb-0">
					Don't have an account? <a href="/register">Register</a>
				</p>
			</div>
		</div>
	</div>
</div>

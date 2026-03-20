<script lang="ts">
	import { Alert, Button, FormGroup, Input, Label } from '@sveltestrap/sveltestrap';
	let { form } = $props();
</script>

<div class="row justify-content-center">
	<div class="col-md-5">
		<div class="card shadow-sm">
			<div class="card-header bg-warning text-dark">
				<strong>&#9888; Password Change Required</strong>
			</div>
			<div class="card-body p-4">
				<p class="text-muted">
					You must set a new password before continuing. It cannot be the same as your temporary password.
				</p>

				{#if form?.error}
					<Alert color="danger">{form.error}</Alert>
				{/if}

				<form method="POST">
					<FormGroup>
						<Label for="password">New Password</Label>
						<Input type="password" id="password" name="password" required />
						<small class="text-muted">Min. 8 characters, including uppercase, lowercase, and a number.</small>
					</FormGroup>
					<FormGroup>
						<Label for="confirm">Confirm Password</Label>
						<Input type="password" id="confirm" name="confirm" required />
					</FormGroup>
					<Button color="primary" type="submit" class="w-100">Update Password</Button>
				</form>
			</div>
		</div>
	</div>
</div>

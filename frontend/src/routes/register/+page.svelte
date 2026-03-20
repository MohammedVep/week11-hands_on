<script lang="ts">
	import { Alert, Button, FormGroup, Input, Label } from '@sveltestrap/sveltestrap';
	let { form } = $props();
</script>

<div class="row justify-content-center">
	<div class="col-md-7">
		<div class="card shadow-sm">
			<div class="card-body p-4">
				<h1 class="card-title mb-4">Register</h1>

				{#if form?.error}
					<Alert color="danger">{form.error}</Alert>
				{/if}

				<form method="POST">
					<div class="row">
						<div class="col-md-6">
							<FormGroup>
								<Label for="firstName">First Name</Label>
								<Input type="text" id="firstName" name="firstName" required />
							</FormGroup>
						</div>
						<div class="col-md-6">
							<FormGroup>
								<Label for="lastName">Last Name</Label>
								<Input type="text" id="lastName" name="lastName" required />
							</FormGroup>
						</div>
					</div>

					<FormGroup>
						<Label for="email">Email</Label>
						<Input type="email" id="email" name="email" required />
					</FormGroup>

					<FormGroup>
						<Label for="username">Username</Label>
						<Input type="text" id="username" name="username" required />
					</FormGroup>

					<FormGroup>
						<Label for="password">Password</Label>
						<Input type="password" id="password" name="password" required />
					</FormGroup>

					<div class="row">
						<div class="col-md-8">
							<FormGroup>
								<Label for="phoneNumber">Phone Number <span class="text-muted fw-normal">(optional)</span></Label>
								<Input type="text" id="phoneNumber" name="phoneNumber" />
							</FormGroup>
						</div>
						<div class="col-md-4">
							<FormGroup>
								<Label for="age">Age <span class="text-muted fw-normal">(optional)</span></Label>
								<Input type="number" id="age" name="age" min="0" />
							</FormGroup>
						</div>
					</div>

					<Button color="primary" type="submit" class="w-100">Create Account</Button>
				</form>

				<p class="mt-3 text-center mb-0">
					Already have an account? <a href="/login">Login</a>
				</p>
			</div>
		</div>
	</div>
</div>

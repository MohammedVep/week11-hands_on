<script lang="ts">
	import { Alert, Button, FormGroup, Input, Label } from '@sveltestrap/sveltestrap';
	let { data, form } = $props();

	const isAdmin = $derived(data.user?.role === 'ADMIN');
	const isOwnProfile = $derived(data.user?.id === data.profile.id);
	const canEdit = $derived(isAdmin || isOwnProfile);
</script>

<div class="d-flex justify-content-between align-items-center mb-4">
	<h1 class="mb-0">{canEdit ? 'Edit User' : 'View User'}</h1>
	<a href="/users" class="btn btn-outline-secondary">&#8592; Back to Users</a>
</div>

{#if !canEdit}
	<Alert color="info">You are viewing this profile in read-only mode. Only admins or the account owner can make changes.</Alert>
{/if}

<div class="card shadow-sm mb-3">
	<div class="card-body">
		{#if form?.error}
			<Alert color="danger">{form.error}</Alert>
		{/if}
		{#if form?.success}
			<Alert color="success">User updated successfully.</Alert>
		{/if}

		<form method="POST" action="?/update">
			<div class="row">
				<div class="col-md-6">
					<FormGroup>
						<Label for="firstName">First Name</Label>
						<Input type="text" id="firstName" name="firstName" value={data.profile.firstName} disabled={!canEdit} required />
					</FormGroup>
				</div>
				<div class="col-md-6">
					<FormGroup>
						<Label for="lastName">Last Name</Label>
						<Input type="text" id="lastName" name="lastName" value={data.profile.lastName} disabled={!canEdit} required />
					</FormGroup>
				</div>
			</div>

			<FormGroup>
				<Label for="email">Email</Label>
				<Input type="email" id="email" name="email" value={data.profile.email} disabled={!canEdit} required />
			</FormGroup>

			<FormGroup>
				<Label for="username">Username</Label>
				<Input type="text" id="username" name="username" value={data.profile.username} disabled={!canEdit} required />
			</FormGroup>

			<div class="row">
				<div class="col-md-6">
					<FormGroup>
						<Label for="phoneNumber">Phone Number</Label>
						<Input type="text" id="phoneNumber" name="phoneNumber" value={data.profile.phoneNumber ?? ''} disabled={!canEdit} />
					</FormGroup>
				</div>
				<div class="col-md-6">
					<FormGroup>
						<Label for="age">Age</Label>
						<Input type="number" id="age" name="age" value={data.profile.age ?? ''} disabled={!canEdit} min="0" />
					</FormGroup>
				</div>
			</div>

			{#if canEdit}
				<Button color="primary" type="submit">Save Changes</Button>
			{/if}
		</form>
	</div>
</div>

{#if canEdit}
	<div class="card shadow-sm mb-3">
		<div class="card-body">
			<h5 class="card-title">Change Password</h5>
			{#if form?.passwordError}
				<Alert color="danger">{form.passwordError}</Alert>
			{/if}
			{#if form?.passwordSuccess}
				<Alert color="success">Password changed successfully.</Alert>
			{/if}
			<form method="POST" action="?/changePassword">
				{#if isOwnProfile}
					<FormGroup>
						<Label for="currentPassword">Current Password</Label>
						<Input type="password" id="currentPassword" name="currentPassword" required />
					</FormGroup>
				{/if}
				<div class="row">
					<div class="col-md-6">
						<FormGroup>
							<Label for="newPassword">New Password</Label>
							<Input type="password" id="newPassword" name="newPassword" required />
							<small class="text-muted">Min. 8 characters, including uppercase, lowercase, and a number.</small>
						</FormGroup>
					</div>
					<div class="col-md-6">
						<FormGroup>
							<Label for="confirmPassword">Confirm New Password</Label>
							<Input type="password" id="confirmPassword" name="confirmPassword" required />
						</FormGroup>
					</div>
				</div>
				<Button color="secondary" type="submit">Change Password</Button>
			</form>
		</div>
	</div>
{/if}

{#if isAdmin}
	<div class="card border-danger shadow-sm">
		<div class="card-body">
			<h5 class="card-title text-danger">Danger Zone</h5>
			<p class="card-text text-muted mb-3">Permanently deletes this user. Deletion will be blocked if the user has associated reviews.</p>
			<form
				method="POST"
				action="?/delete"
				onsubmit={(e) => {
					if (!confirm('Are you sure you want to delete this user?')) e.preventDefault();
				}}
			>
				<Button color="danger" type="submit">Delete User</Button>
			</form>
		</div>
	</div>
{/if}

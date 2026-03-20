<script lang="ts">
	import {
		Alert,
		Badge,
		Button,
		FormGroup,
		Input,
		Label,
		Modal,
		ModalBody,
		ModalFooter,
		ModalHeader,
		Table
	} from '@sveltestrap/sveltestrap';

	let { data, form } = $props();

	let showModal = $state(false);
</script>

<div class="d-flex justify-content-between align-items-center mb-4">
	<h1 class="mb-0">Users</h1>
	{#if data.user?.role === 'ADMIN'}
		<Button color="success" onclick={() => (showModal = true)}>+ Create User</Button>
	{/if}
</div>

<div class="card shadow-sm mb-4">
	<div class="card-body p-0">
		<Table striped hover responsive class="mb-0">
			<thead class="table-dark">
				<tr>
					<th>Name</th>
					<th>Email</th>
					<th>Username</th>
					<th>Role</th>
					<th>Actions</th>
				</tr>
			</thead>
			<tbody>
				{#each data.users as user}
					<tr class={user.id === data.user?.id ? 'table-primary fw-semibold' : ''}>
						<td>{user.firstName} {user.lastName}</td>
						<td>{user.email}</td>
						<td>{user.username}</td>
						<td>
							<Badge color={user.role === 'ADMIN' ? 'danger' : 'secondary'}>{user.role}</Badge>
						</td>
						<td>
							<a href="/users/{user.id}" class="btn btn-sm btn-outline-primary me-1">
							{data.user?.role === 'ADMIN' || user.id === data.user?.id ? 'Edit' : 'View'}
						</a>
							<a href="/users/{user.id}/reviews" class="btn btn-sm btn-outline-secondary">Reviews</a>
						</td>
					</tr>
				{/each}
			</tbody>
		</Table>
	</div>
</div>

{#if data.user?.role === 'ADMIN'}
	<Modal isOpen={showModal} toggle={() => (showModal = false)} size="lg">
		<ModalHeader toggle={() => (showModal = false)}>Create New User</ModalHeader>
		<form method="POST" action="?/create">
			<ModalBody>
				{#if form?.error}
					<Alert color="danger">{form.error}</Alert>
				{/if}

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
				<div class="row">
					<div class="col-md-6">
						<FormGroup>
							<Label for="email">Email</Label>
							<Input type="email" id="email" name="email" required />
						</FormGroup>
					</div>
					<div class="col-md-6">
						<FormGroup>
							<Label for="username">Username</Label>
							<Input type="text" id="username" name="username" required />
						</FormGroup>
					</div>
				</div>
				<div class="row">
					<div class="col-md-6">
						<FormGroup>
							<Label for="phoneNumber">Phone Number <span class="text-muted fw-normal">(optional)</span></Label>
							<Input type="text" id="phoneNumber" name="phoneNumber" />
						</FormGroup>
					</div>
					<div class="col-md-6">
						<FormGroup>
							<Label for="age">Age <span class="text-muted fw-normal">(optional)</span></Label>
							<Input type="number" id="age" name="age" min="0" />
						</FormGroup>
					</div>
				</div>
				<FormGroup>
					<Label for="password">Temporary Password</Label>
					<Input type="password" id="password" name="password" required />
				</FormGroup>
			</ModalBody>
			<ModalFooter>
				<Button color="success" type="submit">Create User</Button>
				<Button color="secondary" type="button" onclick={() => (showModal = false)}>Cancel</Button>
			</ModalFooter>
		</form>
	</Modal>
{/if}

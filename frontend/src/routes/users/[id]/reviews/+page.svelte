<script lang="ts">
	import { Alert, Badge, Table } from '@sveltestrap/sveltestrap';
	let { data, form } = $props();

	const canDeleteAll = $derived(data.user?.role === 'ADMIN');
	const isOwnPage = $derived(data.user?.id === Number(data.id));
</script>

<div class="d-flex justify-content-between align-items-center mb-4">
	<h1 class="mb-0">Reviews <span class="text-muted fs-5">— User #{data.id}</span></h1>
	<a href="/users" class="btn btn-outline-secondary">&#8592; Back to Users</a>
</div>

{#if form?.error}
	<Alert color="danger" class="mb-3">{form.error}</Alert>
{/if}

{#if data.reviews.length === 0}
	<div class="card shadow-sm">
		<div class="card-body text-center text-muted py-5">No reviews found for this user.</div>
	</div>
{:else}
	<div class="card shadow-sm">
		<div class="card-body p-0">
			<Table striped hover responsive class="mb-0">
				<thead class="table-dark">
					<tr>
						<th>Review</th>
						<th style="width: 140px">Date</th>
						<th style="width: 90px">Status</th>
						{#if canDeleteAll || isOwnPage}
							<th style="width: 80px"></th>
						{/if}
					</tr>
				</thead>
				<tbody>
					{#each data.reviews as review}
						<tr>
							<td>{review.reviewText}</td>
							<td><small>{new Date(review.reviewTime).toLocaleDateString()}</small></td>
							<td>
								{#if review.published}
									<Badge color="success">Published</Badge>
								{:else}
									<Badge color="warning" text-color="dark">Draft</Badge>
								{/if}
							</td>
							{#if canDeleteAll || isOwnPage}
								<td>
									<form
										method="POST"
										action="?/delete"
										onsubmit={(e) => {
											if (!confirm('Delete this review?')) e.preventDefault();
										}}
									>
										<input type="hidden" name="reviewId" value={review.id} />
										<button type="submit" class="btn btn-sm btn-outline-danger">Delete</button>
									</form>
								</td>
							{/if}
						</tr>
					{/each}
				</tbody>
			</Table>
		</div>
	</div>
{/if}

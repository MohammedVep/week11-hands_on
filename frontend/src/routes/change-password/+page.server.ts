import type { Actions } from './$types';
import { redirect, fail } from '@sveltejs/kit';
import { BACKEND_URL } from '$lib/server/config';

export const actions: Actions = {
	default: async ({ request, fetch, cookies, locals }) => {
		if (!locals.user) {
			redirect(303, '/login');
		}

		const formData = await request.formData();
		const newPassword = formData.get('password') as string;
		const confirm = formData.get('confirm') as string;

		if (!newPassword || !confirm) {
			return fail(400, { error: 'Both fields are required.' });
		}

		if (newPassword !== confirm) {
			return fail(400, { error: 'Passwords do not match.' });
		}

		const token = cookies.get('token');

		let response: Response;
		try {
			response = await fetch(`${BACKEND_URL}/auth/change-password`, {
				method: 'PATCH',
				headers: {
					'Content-Type': 'application/json',
					...(token ? { Authorization: `Bearer ${token}` } : {})
				},
				body: JSON.stringify({ newPassword })
			});
		} catch (err) {
			console.error(`[change-password] PATCH ${BACKEND_URL}/auth/change-password failed:`, err);
			return fail(503, { error: 'The server is unavailable. Please try again later.' });
		}

		if (!response.ok) {
			const data = await response.json();
			return fail(response.status, { error: data.error ?? 'Failed to change password.' });
		}

		redirect(303, '/');
	}
};

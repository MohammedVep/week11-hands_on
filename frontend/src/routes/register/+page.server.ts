import type { Actions } from './$types';
import { redirect, fail } from '@sveltejs/kit';
import { BACKEND_URL } from '$lib/server/config';

export const actions: Actions = {
	default: async ({ request, fetch }) => {
		const formData = await request.formData();

		const body = {
			email: formData.get('email') as string,
			username: formData.get('username') as string,
			firstName: formData.get('firstName') as string,
			lastName: formData.get('lastName') as string,
			password: formData.get('password') as string,
			phoneNumber: (formData.get('phoneNumber') as string) || undefined,
			age: formData.get('age') ? Number(formData.get('age')) : undefined
		};

		if (!body.email || !body.username || !body.firstName || !body.lastName || !body.password) {
			return fail(400, { error: 'All required fields must be filled in.' });
		}

		let response: Response;
		try {
			response = await fetch(`${BACKEND_URL}/auth/register`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(body)
			});
		} catch (err) {
			console.error(`[register] POST ${BACKEND_URL}/auth/register failed:`, err);
			return fail(503, { error: 'The server is unavailable. Please try again later.' });
		}

		if (!response.ok) {
			const data = await response.json();
			return fail(response.status, { error: data.error ?? 'Registration failed.' });
		}

		redirect(303, '/login?registered=true');
	}
};

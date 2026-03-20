import type { Actions, PageServerLoad } from './$types';
import { redirect, fail, error } from '@sveltejs/kit';
import { BACKEND_URL } from '$lib/server/config';

interface User {
	id: number;
	email: string;
	username: string;
	firstName: string;
	lastName: string;
	role: string;
}

function authHeader(cookies: import('@sveltejs/kit').Cookies): HeadersInit {
	const token = cookies.get('token');
	return token ? { Authorization: `Bearer ${token}` } : {};
}

export const load: PageServerLoad = async ({ fetch, locals, cookies }) => {
	if (!locals.user) {
		redirect(303, '/login');
	}

	try {
		const response = await fetch(`${BACKEND_URL}/users`, {
			headers: authHeader(cookies)
		});
		const users: User[] = await response.json();
		return { users };
	} catch (err) {
		console.error(`[users] GET ${BACKEND_URL}/users failed:`, err);
		error(503, 'The server is unavailable. Please try again later.');
	}
};

export const actions: Actions = {
	create: async ({ request, fetch, cookies }) => {
		const formData = await request.formData();

		const body = {
			email: formData.get('email'),
			username: formData.get('username'),
			firstName: formData.get('firstName'),
			lastName: formData.get('lastName'),
			password: formData.get('password'),
			phoneNumber: formData.get('phoneNumber') || undefined,
			age: formData.get('age') ? Number(formData.get('age')) : undefined
		};

		let response: Response;
		try {
			response = await fetch(`${BACKEND_URL}/users`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					...authHeader(cookies)
				},
				body: JSON.stringify(body)
			});
		} catch (err) {
			console.error(`[users] POST ${BACKEND_URL}/users failed:`, err);
			return fail(503, { error: 'The server is unavailable. Please try again later.' });
		}

		if (!response.ok) {
			const err = await response.json();
			return fail(response.status, { error: err.error });
		}

		redirect(303, '/users');
	}
};

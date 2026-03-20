import type { Actions, PageServerLoad } from './$types';
import { redirect, fail, error } from '@sveltejs/kit';
import { BACKEND_URL } from '$lib/server/config';

interface User {
	id: number;
	email: string;
	username: string;
	firstName: string;
	lastName: string;
	phoneNumber: string | null;
	age: number | null;
}

function authHeader(cookies: import('@sveltejs/kit').Cookies): HeadersInit {
	const token = cookies.get('token');
	return token ? { Authorization: `Bearer ${token}` } : {};
}

export const load: PageServerLoad = async ({ fetch, params, locals, cookies }) => {
	if (!locals.user) {
		redirect(303, '/login');
	}

	try {
		const response = await fetch(`${BACKEND_URL}/users/${params.id}`, {
			headers: authHeader(cookies)
		});
		const profile: User = await response.json();
		return { profile, user: locals.user };
	} catch (err) {
		console.error(`[users/id] GET ${BACKEND_URL}/users/${params.id} failed:`, err);
		error(503, 'The server is unavailable. Please try again later.');
	}
};

export const actions: Actions = {
	update: async ({ request, fetch, params, cookies }) => {
		const formData = await request.formData();

		const body = {
			email: formData.get('email'),
			username: formData.get('username'),
			firstName: formData.get('firstName'),
			lastName: formData.get('lastName'),
			phoneNumber: formData.get('phoneNumber') || null,
			age: formData.get('age') ? Number(formData.get('age')) : null
		};

		let response: Response;
		try {
			response = await fetch(`${BACKEND_URL}/users/${params.id}`, {
				method: 'PATCH',
				headers: {
					'Content-Type': 'application/json',
					...authHeader(cookies)
				},
				body: JSON.stringify(body)
			});
		} catch (err) {
			console.error(`[users/id] PATCH ${BACKEND_URL}/users/${params.id} failed:`, err);
			return fail(503, { error: 'The server is unavailable. Please try again later.' });
		}

		if (!response.ok) {
			const err = await response.json();
			return fail(response.status, { error: err.error });
		}

		return { success: true };
	},

	changePassword: async ({ request, fetch, params, cookies, locals }) => {
		const formData = await request.formData();
		const currentPassword = formData.get('currentPassword');
		const newPassword = formData.get('newPassword');
		const confirmPassword = formData.get('confirmPassword');

		if (newPassword !== confirmPassword) {
			return fail(400, { passwordError: 'New passwords do not match.' });
		}

		const isAdmin = locals.user?.role === 'ADMIN';
		const isOwnProfile = locals.user?.id === Number(params.id);

		let url: string;
		let body: Record<string, unknown>;

		if (isAdmin && !isOwnProfile) {
			url = `${BACKEND_URL}/users/${params.id}/password`;
			body = { newPassword };
		} else {
			url = `${BACKEND_URL}/auth/change-password`;
			body = { currentPassword, newPassword };
		}

		let response: Response;
		try {
			response = await fetch(url, {
				method: 'PATCH',
				headers: {
					'Content-Type': 'application/json',
					...authHeader(cookies)
				},
				body: JSON.stringify(body)
			});
		} catch (err) {
			console.error(`[users/id] PATCH ${url} failed:`, err);
			return fail(503, { passwordError: 'The server is unavailable. Please try again later.' });
		}

		if (!response.ok) {
			const err = await response.json();
			return fail(response.status, { passwordError: err.error });
		}

		return { passwordSuccess: true };
	},

	delete: async ({ fetch, params, cookies }) => {
		let response: Response;
		try {
			response = await fetch(`${BACKEND_URL}/users/${params.id}`, {
				method: 'DELETE',
				headers: authHeader(cookies)
			});
		} catch (err) {
			console.error(`[users/id] DELETE ${BACKEND_URL}/users/${params.id} failed:`, err);
			return fail(503, { error: 'The server is unavailable. Please try again later.' });
		}

		if (!response.ok) {
			const err = await response.json();
			return fail(response.status, { error: err.error });
		}

		redirect(303, '/users');
	}
};
